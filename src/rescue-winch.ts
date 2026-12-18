import { headwaters as bend } from './assets/geometry/headwaters.ts'
import { succession } from './green-life.ts'
import { distance, localPoint } from './world.ts'
import type { Player, Snapshot } from './protocol.ts'

const parkedSpeed = 0.1
const maxDistance = 15
const approachRange = 24
const minimumPileClearance = 4
const lateralTolerance = 0.42
const winchKey = 'Shift+E'

// Both ends of the drag must be in front of the bumper. The pull runs
// west to the existing pile, never through the truck or away from it.
function alignment(state: Snapshot, player: Player) {
  if (player.vehicle !== 'pickup' || player.seat !== 'driver' || !player.connected || player.sleeping) return
  const truck = state.vehicles.pickup
  const away = distance(truck, bend.branch)
  if (away > approachRange || state.greenLife?.verge?.branch === succession(state.islandTime).epoch) return
  const branch = localPoint(truck, bend.branch), pile = localPoint(truck, bend.pile)
  if (truck.x >= bend.pile.x - minimumPileClearance) return 'Park west of the branch'
  if (away > maxDistance) return 'Drive closer to the branch'
  if (pile.z < minimumPileClearance || Math.abs(branch.x) > branch.z * lateralTolerance) return 'Face the branch'
  if (Math.abs(truck.speed) > parkedSpeed) return 'Stop to winch'
  return 'ready'
}

export function winchReady(state: Snapshot, player: Player) {
  return alignment(state, player) === 'ready'
}

export function winchOption(state: Snapshot, player: Player) {
  if (!state.winch && winchReady(state, player)) {
    return { action: 'winch-branch' as const, subject: succession(state.islandTime).epoch, name: 'Fallen branch', key: winchKey, label: 'Winch branch' }
  }
}

export function winchHint(state: Snapshot, player: Player): [string, string] | undefined {
  if (state.winch && player.vehicle === 'pickup') return ['E', player.seat === 'driver' ? 'Winching · exit to stop' : 'Winching · exit']
  const status = alignment(state, player)
  if (!status) return
  if (status !== 'ready') return [status === 'Stop to winch' ? 'Space' : 'WASD', status]
  return [winchKey, 'Winch branch · E exit']
}
