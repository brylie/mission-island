import { feedIdle, oddJob, oddProgress, oddSite, oddTasks, readOddSubject, signBearing, type OddJobId, type OddTask } from '../src/odd-jobs.ts'
import { atJobBoard } from '../src/jobs.ts'
import type { OddJobAction } from '../src/interactions/odd-jobs.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { boardRules } from '../src/storylines/board-rules.ts'
import { starterFinished } from '../src/storylines/starter.ts'
import type { CrewCommand } from './commands.ts'
import type { CrewBroadcast, CrewMember } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'
import { drawBoard, drawCallout, drawSite, roll } from './odd-job-draw.ts'
import { letGo } from './odd-jobs-save.ts'
import { createOddLedger, islandDay } from './odd-job-ledger.ts'
import { createYardFire, touch } from './yard-fire.ts'

// A callout comes at some point between mid-morning and mid-afternoon, with daylight left to answer it.
const calloutFirstHour = 9
const calloutLastHour = 15
// Residents deal with a callout nobody has touched after this many awake seconds.
const residentsStepInSeconds = 420
// One the crew began and then left gets longer, so it cannot hold back the island for ever.
const abandonedSeconds = 600
const bucketDouse = 0.28

export function createOddJobs(state: Snapshot, notify: CrewBroadcast, checkpoint?: () => void) {
  const odd = state.oddJobs!
  const awake = () => state.players.some((player) => player.connected && !player.sleeping)
  const { start, clear, finish, settle, figures } = createOddLedger(state, notify, checkpoint)
  const fire = createYardFire(state, { finish, settle })

  // Today's board, decided once. Missed days are never posted late.
  function post(day: number) {
    odd.since ??= day
    odd.posted = day
    odd.offers = drawBoard(state, odd, day).filter(({ id }) => id !== odd.active?.id)
    for (const { id, site } of odd.offers) odd.recent[id] = { site, day }
    notify({ type: 'odd-job', event: 'posted', count: odd.offers.length })
    checkpoint?.()
  }

  // Today's callout or quiet, decided once at the day's own hour. The first day is for the board alone.
  function call(day: number) {
    if (odd.callout || odd.called === day || day === odd.since || !awake()) return
    const { hour } = state.weather
    const due = calloutFirstHour + roll(odd.seed, day, 'hour') * (calloutLastHour - calloutFirstHour)
    if (hour < due || hour >= calloutLastHour + 1) return
    // Jo's walk home in the dark keeps the crew's attention.
    if (state.greenLife?.west?.outing?.practice === false) return
    odd.called = day
    const job = drawCallout(state, odd, day)
    if (job) start(job.id, drawSite(odd, job, day))
    else checkpoint?.()
  }

  function tick(seconds: number, slept = false) {
    if (!starterFinished(state)) return
    const day = islandDay(state)
    const { callout } = odd
    if (callout) {
      if (awake()) callout.waited += seconds
      const patience = callout.answered ? abandonedSeconds : residentsStepInSeconds
      if (callout.waited > patience || (slept && !callout.answered)) settle(callout)
    }
    for (const player of state.players) if (player.connected) putDown(player)
    if (odd.posted !== day) post(day)
    call(day)
    for (const task of [odd.callout, odd.active]) {
      if (!task) continue
      if (task.heat !== undefined) fire.step(task, awake() ? seconds : 0)
      if (task.figure) figures.step(task, seconds)
    }
  }

  // Work that was set aside can still be in somebody's pockets.
  const everyTask = () => [...oddTasks(state), ...odd.offers.flatMap(({ task }) => task ?? [])]

  // Sleeping hands let go of everything. A sand or feed bucket also stays behind when its carrier drives off.
  function putDown({ id, sleeping, seat }: Player) {
    for (const task of everyTask()) {
      const { kind } = oddJob(task.id)
      if (sleeping || (seat && (kind === 'fire' || kind === 'stray'))) letGoOf(task, id)
    }
  }

  function letGoOf(task: OddTask, player: number) {
    figures.release(task, player)
    letGo(task, player)
  }

  function workSpot(task: OddTask, index: number, player: Player) {
    const spot = task.spots[index]
    const { kind } = oddJob(task.id)
    // Look at how long the feed has been idle before this press resets the clock.
    if (spot.by !== null && !feedIdle(task, player.id)) return
    touch(task)
    if (kind === 'fire') {
      task.buckets!.push(player.id)
      return
    }
    spot.by = kind === 'gather' || kind === 'stray' ? player.id : 'done'
    if (kind === 'search') notify({ type: 'odd-job', event: 'sign', id: task.id, site: task.site, direction: signBearing(task, index) })
    const { finished, total } = oddProgress(task)
    if (kind === 'round' && finished === total) finish(task)
  }

  function handler(run: (task: OddTask, player: Player, index: number) => void) {
    return ({ player }: CrewMember, subject: number) => {
      const found = readOddSubject(state, subject)
      if (found) run(found.task, player, found.index)
    }
  }

  const interactions: InteractionHandlers<OddJobAction> = {
    'odd-spot': handler((task, player, index) => workSpot(task, index, player)),
    'odd-hand-in': handler((task, player) => {
      touch(task)
      for (const spot of task.spots) if (spot.by === player.id) spot.by = 'done'
      const { finished, total } = oddProgress(task)
      if (finished === total) finish(task)
    }),
    'odd-lead': handler((task, player) => {
      touch(task)
      const first = !task.figure!.met
      figures.forget(task)
      Object.assign(task.figure!, { lead: player.id, met: true })
      if (first && oddJob(task.id).kind === 'search') notify({ type: 'odd-job', event: 'found', id: task.id, site: task.site, playerId: player.id })
    }),
    'odd-throw': handler((task, player) => {
      task.buckets = task.buckets!.filter((id) => id !== player.id)
      fire.douse(task, bucketDouse)
    }),
  }

  // The board has one slot. An odd job and a harbor order cannot both be under way.
  function take(member: CrewMember, id: OddJobId) {
    const { player } = member
    const offer = odd.offers.find((each) => each.id === id)
    if (!offer || !boardRules().every(({ ready }) => ready(state, player))) {
      member.notify?.({ type: 'order-unavailable' })
      return
    }
    // Work set aside this morning picks up where it stopped.
    if (offer.task) odd.active = offer.task
    else start(offer.id, offer.site)
    delete offer.task
    notify({ type: 'odd-job', event: 'taken', id, playerId: player.id })
    checkpoint?.()
  }

  // Setting a job aside costs nothing. It keeps its progress and stays on the board until the next dawn.
  function setAside(member: CrewMember) {
    if (!odd.active || member.player.sleeping || !atJobBoard(member.player)) return
    const task = odd.active
    const { id, site } = task
    odd.active = null
    figures.forget(task)
    odd.offers = [...odd.offers.filter((offer) => offer.id !== id), { id, site, task }]
    notify({ type: 'odd-job', event: 'aside', id, playerId: member.player.id })
    checkpoint?.()
  }

  function command(member: CrewMember, message: Extract<CrewCommand, { type: 'take-odd-job' | 'set-aside' }>) {
    if (message.type === 'set-aside') setAside(member)
    else take(member, message.id)
  }

  // Someone who leaves puts down what they carried, and whoever they led waits.
  function release(player: number) {
    for (const task of everyTask()) letGoOf(task, player)
  }

  // A playtest starts any odd job or callout on demand, past its weather, level and day.
  function force(id: OddJobId, site?: number) {
    const job = oddJob(id)
    if (!starterFinished(state)) return { ok: false, text: 'Finish the starter shift before starting an odd job.' }
    if (state.jobs.active && job.posted !== 'callout') return { ok: false, text: 'Finish the harbor order first.' }
    if (state.events.fire && job.urgent) return { ok: false, text: 'End the wildfire first.' }
    const running = job.posted === 'callout' ? odd.callout : odd.active
    if (running) clear(running)
    const task = start(id, site ?? drawSite(odd, job, islandDay(state)))
    return { ok: true, text: `${job.title} started at ${oddSite(task).name}.` }
  }

  return { interactions, tick, spray: fire.spray, command, release, force }
}
