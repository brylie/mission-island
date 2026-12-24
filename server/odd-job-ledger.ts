import { craftLevel, craftLevels, oddJob, oddJobPay, oddSite, owedGoodwill, type OddJobId, type OddTask } from '../src/odd-jobs.ts'
import type { Snapshot } from '../src/protocol.ts'
import { creditGoodwill } from '../src/residents/trust.ts'
import { daySeconds } from '../src/weather.ts'
import type { CrewBroadcast } from './crew.ts'
import { drawSpots, roll } from './odd-job-draw.ts'
import { createOddFigures, strayStart } from './odd-job-figures.ts'

const firstHeat = 0.55
// Dry weather can pull a wildfire forward by a day, so this leaves at least two.
const breatherDays = 3

export const islandDay = (state: Pick<Snapshot, 'islandTime'>) => Math.floor(state.islandTime / daySeconds)

// How a task begins and ends. Every way out of a task goes through here, so it can only pay once.
export function createOddLedger(state: Snapshot, notify: CrewBroadcast, checkpoint?: () => void) {
  const odd = state.oddJobs!

  // One emergency at a time also means a breather. A wildfire that came due meanwhile waits at least two days.
  function rest({ events, islandTime }: Snapshot) {
    if (events.nextFireAt !== null) events.nextFireAt = Math.max(events.nextFireAt, islandTime + breatherDays * daySeconds)
  }

  function start(id: OddJobId, site: number) {
    const job = oddJob(id)
    const run = ++odd.runs
    const { at: place } = oddSite({ id, site })
    const at = place && job.kind === 'stray' ? strayStart(odd.seed, run, place) : place
    const task: OddTask = {
      id,
      run,
      site,
      answered: false,
      waited: 0,
      spots: drawSpots(odd, job, site, run).map((spot) => ({ at: spot, by: null })),
      ...(job.kind === 'fire' && { heat: firstHeat, buckets: [] }),
      ...((job.kind === 'search' || job.kind === 'stray') && at && {
        figure: { x: at.x, z: at.z, heading: roll(odd.seed, run, 'facing') * (Math.PI + Math.PI), lead: null, met: false },
      }),
    }
    odd.recent[id] = { site, day: islandDay(state) }
    if (job.posted === 'callout') {
      odd.callout = task
      notify({ type: 'odd-job', event: 'callout', id, site })
    }
    else odd.active = task
    checkpoint?.()
    return task
  }

  function clear(task: OddTask) {
    if (odd.callout === task) odd.callout = null
    if (odd.active === task) odd.active = null
    odd.offers = odd.offers.filter(({ id }) => id !== task.id)
    if (oddJob(task.id).urgent) rest(state)
    figures.forget(task)
  }

  function finish(task: OddTask) {
    const job = oddJob(task.id)
    const before = craftLevel(odd.done, job.craft)
    const coins = oddJobPay(odd.done, job)
    odd.done[task.id] = (odd.done[task.id] ?? 0) + 1
    state.crewCoins += coins
    const trust = owedGoodwill(state, odd, job.resident)
    if (trust > 0) {
      creditGoodwill(state, job.resident, trust)
      odd.thanks[job.resident] = (odd.thanks[job.resident] ?? 0) + trust
    }
    const level = craftLevel(odd.done, job.craft)
    clear(task)
    notify({ type: 'odd-job', event: 'done', id: task.id, coins, trust, ...(level > before && { level: craftLevels[level].name }) })
    checkpoint?.()
  }

  // Nobody came, so the residents dealt with it. The crew loses nothing.
  function settle(task: OddTask) {
    clear(task)
    notify({ type: 'odd-job', event: 'settled', id: task.id })
    checkpoint?.()
  }

  const figures = createOddFigures(state, {
    home: finish,
    calls: (task, playerId, direction) => notify({ type: 'odd-job', event: 'heard', id: task.id, site: task.site, playerId, direction }),
    bolts: (task, playerId) => notify({ type: 'odd-job', event: 'bolted', id: task.id, playerId }),
    waits: (task) => notify({ type: 'odd-job', event: 'waiting', id: task.id, site: task.site }),
  })

  return { start, clear, finish, settle, figures }
}
