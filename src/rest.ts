import { loftLook } from './assets/geometry/boat-loft.ts'
import { fold } from './assets/geometry/sky-fold.ts'
import { berths, besideBerth } from './boat-loft.ts'
import { campBeds, inCamp } from './curiosity-sites.ts'
import { smoothstep } from './math/smoothstep.ts'
import type { Player, Snapshot } from './protocol.ts'
import { blankets, foldFloor } from './sky-fold.ts'

const half = 0.5
const across = Math.PI * half

// On a shared approach use opposite rolls. Nobody moves in the host's collision world.
export function restPlace(state: Pick<Snapshot, 'players'>, player: Player) {
  const berth = berths[player.id]
  if (berth && besideBerth(player, berth)) {
    const { quiltY, quilt } = loftLook.beds
    return { ...berth, heading: Math.PI, top: quiltY + quilt[1] * half }
  }
  const west = foldFloor(player) !== undefined
  if (!west && !inCamp(player)) return
  const pair = west ? blankets : campBeds
  const side = (p: Player) => Math.abs(p.z - pair[0].z) <= Math.abs(p.z - pair[1].z) ? 0 : 1
  const other = state.players.find((p) => p.id !== player.id && p.connected && p.sleeping)
  const share = other && (west ? foldFloor(other) !== undefined : inCamp(other)) && side(other) === side(player)
  const roll = pair[share ? player.id : side(player)]
  return { ...roll, heading: across, top: west ? fold.cushion.top : roll.h }
}

const shutAt = 980
const holdMs = 220
const closeMs = 590
const openMs = 1230
const firstLook = 0.37
const secondLook = 0.57
const firstGap = 0.57
const sleepyDip = 0.19
const dissolveMs = 220
const swapMs = 110

// The second dip only partially closes the eyes. Hold the old view until both lids meet.
export function restFrame(elapsed: number, reduced: boolean) {
  if (reduced) {
    const fade = Math.min(elapsed, dissolveMs - elapsed) / swapMs
    return { closed: smoothstep(fade), before: elapsed < swapMs, done: elapsed >= dissolveMs }
  }
  const opening = (elapsed - shutAt - holdMs) / openMs
  const first = firstGap * smoothstep(opening / firstLook)
  const dip = sleepyDip * smoothstep((opening - firstLook) / (secondLook - firstLook))
  const wake = (1 - firstGap + sleepyDip) * smoothstep((opening - secondLook) / (1 - secondLook))
  const shut = smoothstep(1 + (elapsed - shutAt) / closeMs)
  return { closed: Math.max(0, shut - first + dip - wake), before: elapsed < shutAt, done: opening >= 1 }
}
