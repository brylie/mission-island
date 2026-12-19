import { loftLook } from './assets/geometry/boat-loft.ts'
import { campArt } from './assets/geometry/bivouac.ts'
import { crewLegClothing, cut, patternHip } from './assets/geometry/crew-clothing.ts'
import { crewHeadFit } from './assets/geometry/crew-face.ts'
import { shin, soles, thigh } from './assets/crew-stride.ts'
import { fold, foldArt } from './assets/geometry/sky-fold.ts'
import { berths, besideBerth } from './boat-loft.ts'
import { campBeds, inCamp } from './curiosity-sites.ts'
import { smoothstep } from './math/smoothstep.ts'
import type { Player, Snapshot } from './protocol.ts'
import { blankets, foldFloor } from './sky-fold.ts'

const half = 0.5
const across = Math.PI * half
const twice = 2
const [, , , [, pillowCentre, , pillowRise]] = foldArt.cover.pillow
const westSupport = { pillowY: pillowCentre + pillowRise, heelY: fold.cushion.top, heelX: foldArt.cot.toe - cut.ankle * half }

// Only the brief pre-skip view has both players asleep. Remember who was
// waiting before the skip, without changing either player's host position.
export function settlingCrew(state: Snapshot) {
  const waiting = state.players.find((p) => p.connected && p.sleeping)
  return { ...state, firstSleeper: waiting?.id, players: state.players.map((p) => p.connected ? { ...p, sleeping: true } : p) }
}

export function restPlace(state: Pick<Snapshot, 'players'> & { firstSleeper?: number }, player: Player) {
  const berth = berths[player.id]
  if (berth && besideBerth(player, berth)) {
    const { quiltY, quilt } = loftLook.beds
    return { ...berth, support: undefined, pillow: loftLook.beds.pillowZ, heading: Math.PI, top: quiltY + quilt[1] * half }
  }
  const west = foldFloor(player) !== undefined
  if (!west && !inCamp(player)) return
  const pair = west ? blankets : campBeds
  const side = (p: Player) => Math.abs(p.z - pair[0].z) <= Math.abs(p.z - pair[1].z) ? 0 : 1
  const other = state.players.find((p) => p.id !== player.id && p.connected && p.sleeping)
  const share = other && (west ? foldFloor(other) !== undefined : inCamp(other)) && side(other) === side(player)
  const chosen = side(player)
  const roll = pair[share && (state.firstSleeper ?? 0) !== player.id ? 1 - chosen : chosen]
  const top = west ? fold.cushion.top : roll.h + campArt.top * half
  const support = west
    ? westSupport
    : { pillowY: roll.h + campArt.pillow[1], heelY: roll.h + campArt.roll * twice, heelX: campArt.head - cut.ankle * half }
  return { ...roll, pillow: west ? foldArt.cot.bolster : campArt.head, heading: across, top, support }
}

const eyeHeight = 1.91
const aisle = 0.62
const chestHeight = 0.19
const minFov = 1.02
const maxFov = 1.85
const frameWidth = 1.09
const footBias = 0.11

// A fixed cut from the inside edge avoids sweeping the camera through the
// standing partner. The face and knees sit in the middle of the frame.
export function blanketView(bed: ReturnType<typeof restPlace>, aspect: number) {
  if (!bed || bed.heading !== across) return
  const side = bed.z === campBeds[0].z || bed.z === blankets[0].z ? 1 : -1
  const rise = eyeHeight - bed.top - chestHeight
  const distance = Math.hypot(rise, aisle)
  const fov = Math.max(minFov, Math.min(maxFov, Math.atan(frameWidth / (distance * aspect)) / half))
  return { x: bed.x + footBias, z: bed.z + side * aisle, y: eyeHeight, targetY: bed.top + chestHeight, fov }
}

const headCentre = 0.127
const relaxedReach = 0.665
const backDepth = 0.18
const skullDepth = 0.116
const [, neckHeight, neckForward] = crewHeadFit.position
const nape = neckHeight - patternHip
const loftClearance = 0.145
const loftTilt = 0.12

// Rest the middle of the head on the pillow. The spine scales with stature but
// the legs do not. Tuck both knees just enough to keep the heels on a short cot.
export function fitSleeper(bed: NonNullable<ReturnType<typeof restPlace>>, stature: number, depth: number = cut.depth, heel: number = soles.boot.heel) {
  const offset = nape * stature + headCentre - bed.pillow
  const forward = Math.sin(bed.heading), north = Math.cos(bed.heading)
  const { top, support } = bed
  const hip = top + (support ? depth * backDepth : loftClearance)
  const tilt = support ? Math.asin((support.pillowY + skullDepth - hip - depth * neckForward) / (nape * stature + headCentre)) : loftTilt
  // Westfell's quilt ends before the frame. Mountain Camp has a raised foot roll.
  // Solve the thigh and shin toward the ankle, keeping the toes pointing up.
  const along = support ? support.heelX - offset - crewLegClothing.pivot.z : relaxedReach
  const rise = support ? support.heelY + heel - hip : 0
  const reach = Math.min(relaxedReach, Math.hypot(along, rise))
  const slope = Math.atan2(rise, along)
  const lift = Math.acos((reach * reach + thigh * thigh - shin * shin) / (twice * reach * thigh)) + slope
  const ankle = Math.acos((reach * reach + shin * shin - thigh * thigh) / (twice * reach * shin)) - slope
  return { x: bed.x + forward * offset, z: bed.z + north * offset, heading: bed.heading, hip, tilt, lift, knee: lift + ankle, ankle: -ankle }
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
