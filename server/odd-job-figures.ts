import { callRangeM, oddJob, oddSite, type OddTask } from '../src/odd-jobs.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { roadCarriageways } from '../src/roads.ts'
import { canWalkAt } from '../src/simulation/movement.ts'
import { bearingDegrees, compassName } from '../src/spotting.ts'
import { roll } from './odd-job-draw.ts'
import { distance, type Point } from '../src/world.ts'

const followGapM = 1.9
// The crew walks at 8 m/s, so a follower who falls behind has to trot a little faster to close the gap.
const walkMps = 6
const hurryMps = 8.8
const hurryGapM = 4
const crumbM = 0.8
const reachedM = 0.3
// Falling into a seat, the water or a new spawn breaks the trail.
const brokenTrailM = 5
const homeRadiusM = 4
const grazeMps = 0.45
const grazeSeconds = 6
const grazeRangeM = 3.5
const grazePauseShare = 0.45
// A guide who stands still this long lets go, so a partner can take over.
const idleLeadSeconds = 60
const bodyRadiusM = 0.45
// A walking crewmate moves at 8 m/s and a sprinting one at about 12.
const boltMps = 10
const boltSeconds = 0.35
const boltRangeM = 14
const fleeMps = 7
const fleeSeconds = 1.6
// Where a stray may turn up: open ground within this distance of the place the callout names.
const strayRangeM = 20
const strayTries = 24
const roadClearM = 2
// A lone sheep looks for her flock, so each new mouthful is a little nearer home.
const homesickM = 0.9
const homesickStopM = 14
const fullTurn = Math.PI + Math.PI
const turnShare = 0.2

interface Trail { crumbs: Point[], anchor: Point, last?: Point, paces: Map<number, { at: Point, fast: number }>, flee?: { from: Point, left: number }, step: number, still: number, clock: number, heard: boolean }

interface Events {
  home: (task: OddTask) => void
  calls: (task: OddTask, playerId: number, direction: string) => void
  bolts: (task: OddTask, playerId: number) => void
  waits: (task: OddTask) => void
}

const openGround = (point: Point) => canWalkAt(point, bodyRadiusM, 0) && roadCarriageways(point).distance > roadClearM && roadCarriageways(point).paved > roadClearM

// Animals are never pinned to one spot. She has wandered somewhere new each time.
export function strayStart(seed: number, run: number, near: Point): Point {
  for (let attempt = 0; attempt < strayTries; attempt++) {
    const turn = roll(seed, run, 'stray-turn', attempt) * fullTurn
    const metres = Math.sqrt(roll(seed, run, 'stray-far', attempt)) * strayRangeM
    const point = { x: near.x + Math.sin(turn) * metres, z: near.z + Math.cos(turn) * metres }
    if (openGround(point)) return point
  }
  return near
}

// The missing walker and the stray ewe. Both follow the crew's own footsteps, so they never have to
// find a way round a wall that the crew already walked around.
export function createOddFigures(state: Snapshot, events: Events) {
  const trails = new Map<number, Trail>()

  function trailOf(task: OddTask) {
    const { x, z } = task.figure!
    const trail: Trail = trails.get(task.run) ?? { crumbs: [], anchor: { x, z }, paces: new Map(), step: -1, still: 0, clock: 0, heard: false }
    trails.set(task.run, trail)
    return trail
  }

  function walkTo(task: OddTask, target: Point, metres: number) {
    const figure = task.figure!
    const gap = distance(figure, target)
    if (gap < Number.EPSILON) return
    const share = Math.min(1, metres / gap)
    const turn = Math.atan2(target.x - figure.x, target.z - figure.z) - figure.heading
    figure.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * turnShare
    figure.x += (target.x - figure.x) * share
    figure.z += (target.z - figure.z) * share
  }

  function lose(task: OddTask, trail: Trail) {
    task.figure!.lead = null
    trail.crumbs = []
    trail.anchor = { x: task.figure!.x, z: task.figure!.z }
    trail.last = undefined
    trail.still = 0
    trail.paces.clear()
  }

  // A ewe grazes a few slow steps at a time, and drifts towards the flock she can hear.
  function graze(task: OddTask, trail: Trail, seconds: number) {
    trail.clock += seconds
    const phase = trail.clock / grazeSeconds
    if (phase % 1 < grazePauseShare) return
    const step = Math.floor(phase)
    if (step !== trail.step) {
      trail.step = step
      const home = oddSite(task).home!
      const gap = distance(trail.anchor, home)
      const pull = gap > homesickStopM ? homesickM / gap : 0
      const next = { x: trail.anchor.x + (home.x - trail.anchor.x) * pull, z: trail.anchor.z + (home.z - trail.anchor.z) * pull }
      if (canWalkAt(next, bodyRadiusM, 0)) trail.anchor = next
    }
    const turn = roll(state.oddJobs!.seed, task.run, 'graze', step) * fullTurn
    const target = { x: trail.anchor.x + Math.sin(turn) * grazeRangeM, z: trail.anchor.z + Math.cos(turn) * grazeRangeM }
    const { x, z, heading } = task.figure!
    walkTo(task, target, grazeMps * seconds)
    if (!canWalkAt(task.figure!, bodyRadiusM, 0)) Object.assign(task.figure!, { x, z, heading })
  }

  function listen(task: OddTask, trail: Trail) {
    if (trail.heard || task.figure!.met) return
    const near = state.players.find((player) => player.connected && !player.sleeping && distance(player, task.figure!) < callRangeM)
    if (!near) return
    trail.heard = true
    events.calls(task, near.id, compassName(bearingDegrees(near, task.figure!)))
  }

  // Anyone who runs near her will do, not only whoever has the feed.
  function startledBy(task: OddTask, trail: Trail, seconds: number) {
    return state.players.find((player) => {
      if (!player.connected || player.sleeping || player.seat) return false
      const { id, x, z } = player
      const pace = trail.paces.get(id)
      const quick = pace && distance(pace.at, player) / seconds > boltMps && distance(player, task.figure!) < boltRangeM
      const fast = quick ? pace.fast + seconds : 0
      trail.paces.set(id, { at: { x, z }, fast })
      return fast >= boltSeconds
    })
  }

  function bolted(task: OddTask, trail: Trail, seconds: number) {
    if (oddJob(task.id).kind !== 'stray') return false
    const runner = startledBy(task, trail, seconds)
    if (!runner) return false
    lose(task, trail)
    trail.flee = { from: { x: runner.x, z: runner.z }, left: fleeSeconds }
    events.bolts(task, runner.id)
    return true
  }

  // A short run straight away from the fright, stopping early at a wall or the water.
  function flee(task: OddTask, trail: Trail, seconds: number) {
    const { from } = trail.flee!
    trail.flee!.left -= seconds
    const { x, z, heading } = task.figure!
    const gap = Math.max(Number.EPSILON, distance(from, task.figure!))
    walkTo(task, { x: x + (x - from.x) / gap, z: z + (z - from.z) / gap }, fleeMps * seconds)
    const blocked = !canWalkAt(task.figure!, bodyRadiusM, 0)
    if (blocked) Object.assign(task.figure!, { x, z, heading })
    trail.anchor = { x: task.figure!.x, z: task.figure!.z }
    if (blocked || trail.flee!.left <= 0) trail.flee = undefined
  }

  function follow(task: OddTask, trail: Trail, leader: Player, seconds: number) {
    const figure = task.figure!
    const last = trail.last ?? leader
    const moved = distance(last, leader)
    trail.last = { x: leader.x, z: leader.z }
    trail.still = moved > 0 ? 0 : trail.still + seconds
    if (trail.still > idleLeadSeconds || !leader.connected || leader.sleeping || leader.seat || leader.swimming || moved > brokenTrailM) {
      lose(task, trail)
      events.waits(task)
      return
    }
    if (bolted(task, trail, seconds)) return
    if (distance(trail.crumbs.at(-1) ?? figure, leader) > crumbM) trail.crumbs.push({ x: leader.x, z: leader.z })
    const gap = distance(figure, leader)
    if (gap > followGapM) {
      while (trail.crumbs.length > 1 && distance(figure, trail.crumbs[0]) < reachedM) trail.crumbs.shift()
      walkTo(task, trail.crumbs[0] ?? leader, (gap > hurryGapM ? hurryMps : walkMps) * seconds)
    }
    else trail.crumbs = trail.crumbs.slice(-1)
    if (distance(figure, oddSite(task).home!) < homeRadiusM) events.home(task)
  }

  function step(task: OddTask, seconds: number) {
    const trail = trailOf(task)
    const leader = state.players.find(({ id }) => id === task.figure!.lead)
    if (leader) {
      const { x, z } = task.figure!
      follow(task, trail, leader, seconds)
      if (distance({ x, z }, task.figure!) > 0) task.waited = 0
    }
    else if (trail.flee) flee(task, trail, seconds)
    else if (oddJob(task.id).kind === 'stray') graze(task, trail, seconds)
    else listen(task, trail)
  }

  // Whoever was leading has gone. The figure stays here, and grazes here, until someone comes back.
  function release(task: OddTask, player: number) {
    if (task.figure?.lead !== player) return
    lose(task, trailOf(task))
    events.waits(task)
  }

  return { step, release, forget: (task: OddTask) => void trails.delete(task.run) }
}
