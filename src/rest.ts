import { loftLook } from './assets/geometry/boat-loft.ts'
import { campArt } from './assets/geometry/bivouac.ts'
import { crewLegClothing, cut, patternHip } from './assets/geometry/crew-clothing.ts'
import { crewHeadFit } from './assets/geometry/crew-face.ts'
import { shin, thigh } from './assets/crew-stride.ts'
import { fold, foldArt } from './assets/geometry/sky-fold.ts'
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
    return { ...berth, pillow: loftLook.beds.pillowZ, heading: Math.PI, top: quiltY + quilt[1] * half }
  }
  const west = foldFloor(player) !== undefined
  if (!west && !inCamp(player)) return
  const pair = west ? blankets : campBeds
  const side = (p: Player) => Math.abs(p.z - pair[0].z) <= Math.abs(p.z - pair[1].z) ? 0 : 1
  const other = state.players.find((p) => p.id !== player.id && p.connected && p.sleeping)
  const share = other && (west ? foldFloor(other) !== undefined : inCamp(other)) && side(other) === side(player)
  const roll = pair[share ? player.id : side(player)]
  return { ...roll, pillow: west ? foldArt.cot.bolster : campArt.head, heading: across, top: west ? fold.cushion.top : roll.h }
}

const nape = crewHeadFit.position[1] - patternHip
const headCentre = 0.127
const relaxedReach = 0.665
const endMargin = 0.024
const twice = 2

// Rest the middle of the head on the pillow. The spine scales with stature but
// the legs do not. Tuck both knees just enough to keep the heels on a short cot.
export function fitSleeper(bed: NonNullable<ReturnType<typeof restPlace>>, stature: number) {
  const offset = nape * stature + headCentre - bed.pillow
  const forward = Math.sin(bed.heading), north = Math.cos(bed.heading)
  const length = bed.heading === Math.PI ? bed.d : bed.w
  const reach = Math.min(relaxedReach, length * half - offset - crewLegClothing.pivot.z - cut.ankle - endMargin)
  const lift = Math.acos((reach * reach + thigh * thigh - shin * shin) / (twice * reach * thigh))
  const ankle = Math.acos((reach * reach + shin * shin - thigh * thigh) / (twice * reach * shin))
  return { x: bed.x + forward * offset, z: bed.z + north * offset, heading: bed.heading, lift, knee: lift + ankle, ankle: -ankle }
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
