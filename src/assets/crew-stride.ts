import { smoothstep } from '../math/smoothstep.ts'
import { strideFit as fit } from './geometry/crew-stride.ts'
import { cut, crewLegClothing, patternHip } from './geometry/crew-clothing.ts'
import { shoeCuts } from './geometry/shop-legwear.ts'

// The floor touches the lowest ring after the same remap as bindLegMesh.
function sole(y: number, center: number, depth: number) {
  return { heel: (depth - center) * cut.calf, toe: (depth + center) * cut.calf, height: cut.ankle - (patternHip + y) }
}

function pattern([first, second]: readonly (readonly number[])[]) {
  const ring = ([y, , z, , extent]: readonly number[]) => sole(y, z, extent)
  return { ...ring(first), rim: ring(second) }
}

function purchased(center: number) {
  const [first, second] = shoeCuts.sole
  return { ...sole(first.y, center, first.depth), rim: sole(second.y, center, second.depth) }
}

export const soles = {
  boot: pattern(crewLegClothing.bootOutsole.contour),
  bare: pattern(crewLegClothing.bareFoot),
  shop: purchased(shoeCuts.toeZ.regular),
  clog: purchased(shoeCuts.toeZ.clog),
}

// A cycle travels the same ground as the host walk. The sole rolls
// heel to toe, the airborne heel folds under the thigh, and the next
// contact lands on the same beat as the footprint and the sound.
const half = 0.5
const pair = 2
const turn = pair * Math.PI
const hip = crewLegClothing.pivot.y
export const thigh = cut.knee
const ankle = cut.ankle
export const shin = hip - ankle - thigh
const length = thigh + shin
const maxReach = length - fit.margin
type Sole = typeof soles.boot
export const soleSpacing = cut.stance + crewLegClothing.bootOutsole.contour[0][1] * cut.leg
const hipSway = 0.023
const flat = () => 0
export type Floor = (side: number, along: number) => number

const unit = (value: number) => Math.min(1, Math.max(0, value))

// Position of the flat print. While loaded it travels backward exactly
// as fast as the player travels forward, regardless of shoe or pace.
function track(phase: number, stride: number, span: number) {
  const reach = fit.short + (fit.travel - fit.short) * smoothstep(stride / fit.relax)
  const support = Math.min(fit.support, reach / span)
  const travel = stride ? support * span : 0
  return { support, travel, center: travel * (fit.lead - phase / support) }
}

export function footPlant(cycle: number, stride: number, span: number) {
  const fall = Math.floor(cycle * pair)
  const { center } = track(cycle - fall * half, stride, span)
  return { side: fall % pair ? soleSpacing : -soleSpacing, along: crewLegClothing.pivot.z + center }
}

// Match ground velocity at release and touchdown. Ease back to the
// shorter swing arc between them to avoid locking the knee at full reach.
function recovery(flight: number, span: number, amount: number) {
  const swing = fit.recovery + (fit.leadSwing - fit.recovery) * smoothstep(flight)
  const velocity = amount ? span / turn : 0
  const edge = Math.min(flight, 1 - flight) / fit.transfer
  const extent = swing * amount + (velocity - swing * amount) / (1 + edge * edge)
  return extent * Math.sin(turn * flight)
}

function roll(stance: number, flight: number) {
  if (!flight) {
    const land = 1 - smoothstep(stance / fit.settle)
    const push = smoothstep((stance - fit.push) / (1 - fit.push))
    return fit.release * push - fit.strike * land
  }
  const fold = smoothstep(flight / fit.fold)
  const reach = smoothstep((flight - fit.fold) / (fit.reach - fit.fold))
  return fit.release + (fit.trail - fit.release) * fold - (fit.trail + fit.strike) * reach
}

function step(f: number, span: number, stride: number, side: number, floor: Floor, sole: Sole) {
  const { support, travel, center } = track(f, stride, span)
  const amount = unit(stride * fit.pace)
  const flight = unit((f - support) / (1 - support))
  const swing = Math.sin(flight * Math.PI)
  const forward = f <= support
    ? center
    : travel * (fit.lead - 1 + smoothstep(flight)) - recovery(flight, span * (1 - support), amount)
  const x = side * soleSpacing
  const at = crewLegClothing.pivot.z + forward
  const { toe, heel } = sole
  const rise = floor(x, at + toe), fall = floor(x, at - heel)
  const slope = Math.atan2(fall - rise, toe + heel)
  const ground = (heel * rise + toe * fall) / (toe + heel)
  const tilt = slope * (1 - amount * swing * swing) + amount * roll(f / support, flight)
  // Rotate around the loaded end of the sole, not the ankle. In flight
  // fade the horizontal offset, leaving the trailing toes free to drop.
  const pivot = tilt > slope ? toe : -heel
  const shift = sole.height * Math.sin(tilt) + pivot * (Math.cos(slope) - Math.cos(tilt))
  const anchor = 1 - amount * smoothstep(flight / fit.fold) * smoothstep((1 - flight) / (1 - fit.reach))
  const z = forward + shift * anchor
  const lift = fit.clearance * swing * swing * amount * (half + half * amount) * (1 + fit.follow * Math.cos(Math.PI * flight))
  const level = ground + (rise - fall) * (anchor - 1) * shift / (heel + toe)
  const height = level + pivot * (Math.sin(tilt) - Math.sin(slope)) + sole.height * Math.cos(tilt) + lift
  const limit = Math.sqrt(Math.max(0, maxReach * maxReach - z * z)) + height - hip
  return { z, tilt, height, limit, contact: f <= support, support, flight, amount, slope, lift, pivot, sole }
}

function bend(z: number, vertical: number) {
  const knee = Math.acos(Math.max(-1, Math.min(1, (z * z + vertical * vertical - thigh * thigh - shin * shin) / (pair * shin * thigh))))
  const hip = -Math.atan2(z, vertical) - Math.atan2(shin * Math.sin(knee), thigh + shin * Math.cos(knee))
  return { hip, knee }
}

// Release the ankle into a small spring relative to the shin. On short
// steps the toe or its rounded rim can now reach below the floor. Gather
// the knee a little higher there instead of snapping the foot upright.
function aim(foot: ReturnType<typeof step>, bob: number) {
  const { z, height, contact, tilt, flight, slope, sole, pivot, lift, amount } = foot
  const vertical = hip + bob - height
  let leg = bend(z, vertical)
  let pitch = tilt
  if (flight && amount) {
    const relax = smoothstep(amount / fit.relax) * smoothstep(flight / fit.free) * smoothstep((fit.gather - flight) / (fit.gather - fit.prepare))
    const spring = fit.springToe * Math.sin(turn * flight)
    pitch += (leg.hip + leg.knee + spring - tilt) * relax
    const distance = sole.height * Math.cos(tilt - slope) + pivot * Math.sin(tilt - slope) + lift * Math.cos(slope)
    const sine = Math.sin(pitch - slope), cosine = Math.cos(pitch - slope)
    const bottom = (ring: Sole['rim']) => ring.height * cosine + (sine > 0 ? ring.toe : -ring.heel) * sine
    const clear = Math.max(bottom(sole), bottom(sole.rim)) + fit.cushion * relax * amount
    if (clear > distance) leg = bend(z, vertical - (clear - distance) / Math.cos(slope))
  }
  return { hip: leg.hip, knee: leg.knee, ankle: pitch - leg.hip - leg.knee, z, contact }
}

export function stridePose(cycle: number, stride: number, span: number, floor: Floor = flat, load = 0, sole: Sole = soles.boot) {
  const beat = cycle - Math.floor(cycle)
  const a = step(beat, span, stride, -1, floor, sole)
  const b = step((beat + half) % 1, span, stride, 1, floor, sole)
  const phase = beat % half
  const amount = unit(stride * fit.pace)
  const lift = Math.sin(Math.PI * unit((phase - a.support) / (half - a.support)))
  const dip = fit.weight + amount * fit.weight * pair * pair
  const sway = hipSway * Math.cos((beat - a.support * fit.push) * turn) * amount
  const reach = Math.min(a.limit, b.limit)
  const target = fit.spring * lift * lift * amount * amount - dip - load
  const blend = Math.max(0, fit.cushion - Math.abs(reach - target))
  const bob = Math.min(reach, target) - blend * blend / (pair * pair * fit.cushion)
  return { bob, sway, feet: [aim(a, bob), aim(b, bob)] }
}
