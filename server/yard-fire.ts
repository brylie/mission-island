import { lookoutSprayReach } from '../src/jobs.ts'
import { oddSite, type OddTask } from '../src/odd-jobs.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { canWalkAt } from '../src/simulation/movement.ts'
import { distance, type Point } from '../src/world.ts'

const fireGrowthSeconds = 90
const extinguisherSeconds = 5
const outHeat = 0.001
const dampingRain = 0.3
const rainDouseSeconds = 60
const binClearM = 1.3
const crewRadiusM = 0.45

// The crew has worked on this callout, so residents hold back for longer.
export function touch(task: OddTask) {
  task.answered = true
  task.waited = 0
}

// The burning ash bin: it grows, rain and sand beat it down, and its heat keeps the crew back.
export function createYardFire(state: Snapshot, { finish, settle }: Record<'finish' | 'settle', (task: OddTask) => void>) {
  // Rain beats the fire down. Without it, an unattended bin burns up.
  function burn(task: OddTask, seconds: number) {
    const { rain } = state.weather
    if (rain < dampingRain) {
      task.heat = Math.min(1, task.heat! + seconds / fireGrowthSeconds)
      return
    }
    task.heat = Math.max(0, task.heat! - rain * seconds / rainDouseSeconds)
    if (task.heat <= outHeat) (task.answered ? finish : settle)(task)
  }

  // Heat keeps the crew at arm's length, so nobody can stand in a burning bin.
  function keepBack(at: Point) {
    for (const player of state.players) {
      const gap = distance(player, at)
      if (!player.connected || player.seat || gap >= binClearM || gap < Number.EPSILON) continue
      const edge = { x: at.x + (player.x - at.x) * binClearM / gap, z: at.z + (player.z - at.z) * binClearM / gap }
      if (canWalkAt(edge, crewRadiusM, 0)) Object.assign(player, edge)
    }
  }

  function douse(task: OddTask, share: number) {
    touch(task)
    task.heat = Math.max(0, task.heat! - share)
    if (task.heat <= outHeat) finish(task)
  }

  // An extinguisher works on a yard fire too. Returns whether the spray reached one.
  function spray(player: Player, seconds: number) {
    const task = state.oddJobs!.callout
    const at = task && task.heat !== undefined && oddSite(task).at
    if (!task || !at || distance(player, at) > lookoutSprayReach) return false
    player.heading = Math.atan2(at.x - player.x, at.z - player.z)
    douse(task, seconds / extinguisherSeconds)
    return true
  }

  return {
    douse,
    spray,
    step(task: OddTask, seconds: number) {
      keepBack(oddSite(task).at!)
      if (seconds > 0) burn(task, seconds)
    },
  }
}
