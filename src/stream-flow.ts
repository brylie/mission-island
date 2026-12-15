import { inPool, overRace } from './lantern-water.ts'
import { distance, type Point } from './world.ts'
import { dawnHour, daySeconds, hoursPerDay, showerProgress, weatherAt } from './weather.ts'
import { streamLines } from './stream-lines.ts'
import { streamReaches, type StreamReach } from './worlds/starter/highwood-streams.ts'
import { bakedHeight } from './worlds/starter/highwood-terrain.ts'
import { starterFords } from './worlds/starter/layout/fords.ts'
import { highwoodStormFlow as flow } from './worlds/starter/layout/storm-flow.ts'

// How much water Highwood's streams carry. Rain falls by the island clock (weather.ts), so every
// client works out the same flows without the host sending them. Each reach's discharge is the
// rational method (Q = C i A) spread over time by the SCS triangular unit hydrograph, with the
// rise lasting the reach's time of concentration (Kirpich), so a storm's swell travels down
// the network and the stream stays high for a while after the rain stops.

// Reach numbers change when a new ridge splits a catchment. Tie a wetland
// to the actual mouth instead of relying on the order of the bake.
export function outletNear(point: Point) {
  const gap = (reach: StreamReach) => distance(reach.points[reach.points.length - 1], point)
  return streamReaches.filter((reach) => reach.down < 0).sort((a, b) => gap(a) - gap(b))[0]
}

const minutesPerHour = 60
const secondsPerHour = 3600
const squareMetresPerKm2 = 1e6
const litresPerCubicMetre = 1000
// Q (m³/s) = C × i (mm/h) × A (m²) / this.
const rationalDivisor = secondsPerHour * litresPerCubicMetre
const islandSecondsPerHour = daySeconds / hoursPerDay
const fullTurn = Math.PI + Math.PI
const half = 0.5
// A triangle's area is half its base times its height.
const triangleAreaFactor = 2
const { storms, burstCentre, runoff, kirpich, hydrograph, channel, hazard } = flow

type FloodHazard = 'low' | 'some' | 'most' | 'all'

interface StreamFlow {
  dischargeM3s: number
  widthM: number
  depthM: number
  velocityMps: number
}

// The storm on the day an island time falls in, or null on a dry day.
export function stormOn(seconds: number) {
  const day = Math.floor(seconds / daySeconds + dawnHour / hoursPerDay)
  return storms[((day % storms.length) + storms.length) % storms.length]
}

// Rain rate in mm/h: the weather's shower, at the day's storm's base rate, swelling to its peak
// in a raised-cosine burst in the middle of the shower.
function rainRateAt(seconds: number) {
  const { rain } = weatherAt(seconds)
  const storm = stormOn(seconds)
  const into = showerProgress(seconds)
  if (!storm || rain <= 0 || into === undefined) return 0
  const offset = Math.abs(into - burstCentre)
  const swell = offset < storm.burst * half ? half * (1 + Math.cos(fullTurn * offset / storm.burst)) : 0
  return rain * (storm.baseMmH + (storm.peakMmH - storm.baseMmH) * swell)
}

// The share of rain that runs off, from how much has fallen over the last `memoryHours`.
export function runoffShareAt(seconds: number) {
  const step = islandSecondsPerHour
  let fallenMm = 0
  for (let back = step; back <= runoff.memoryHours * step; back += step) fallenMm += rainRateAt(seconds - back)
  const wet = Math.min(1, fallenMm / runoff.soakMm)
  return runoff.dry + (runoff.wet - runoff.dry) * wet
}

interface ReachHydrology {
  areaM2: number
  // Longest flow path to the reach's outlet, and the fall along it.
  lengthM: number
  fallM: number
  // Time of concentration in island seconds.
  riseSeconds: number
}

function pathLength(points: readonly Point[]) {
  let length = 0
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z)
  return length
}

// Each reach's longest path from its farthest source, worked out from the headwaters down.
function hydrologyOf(reaches: readonly StreamReach[]): ReachHydrology[] {
  const out: ReachHydrology[] = []
  const longest = (index: number): { lengthM: number, top: number } => {
    const reach = reaches[index]
    const own = pathLength(reach.points)
    const tributaries = reaches.filter((other) => other.down === index).map((other) => longest(other.index))
    // A headwater reach adds the hillslope above its head, taken as long as its catchment is wide.
    const above = tributaries.length ? tributaries.reduce((a, b) => (b.lengthM > a.lengthM ? b : a)) : { lengthM: Math.sqrt(reach.headAreaM2), top: bakedHeight(reach.points[0]) }
    return { lengthM: above.lengthM + own, top: above.top }
  }
  for (const reach of reaches) {
    const { lengthM, top } = longest(reach.index)
    const fallM = Math.max(0, top - bakedHeight(reach.points[reach.points.length - 1]))
    const slope = Math.max(kirpich.minSlope, fallM / lengthM)
    const minutes = kirpich.coefficient * lengthM ** kirpich.lengthExponent * slope ** kirpich.slopeExponent
    out.push({ areaM2: reach.outletAreaM2, lengthM, fallM, riseSeconds: minutes / minutesPerHour * islandSecondsPerHour })
  }
  return out
}

export const reachHydrology: readonly ReachHydrology[] = hydrologyOf(streamReaches)

function baseflow(areaM2: number) {
  return flow.baseflowLpsPerKm2 * areaM2 / squareMetresPerKm2 / litresPerCubicMetre
}

// Discharge in m³/s at a reach's outlet: baseflow plus the storm runoff that has reached it.
// `share` is the runoff share now, which every reach shares, so callers can work it out once.
function reachDischarge(index: number, seconds: number, share = runoffShareAt(seconds)) {
  const { areaM2, riseSeconds } = reachHydrology[index]
  const fall = riseSeconds * hydrograph.recessionRatio
  const step = riseSeconds * hydrograph.stepShare
  // The triangle's height, so that its area is one.
  const peak = triangleAreaFactor / (riseSeconds + fall)
  let runoffRate = 0
  for (let lag = step * half; lag < riseSeconds + fall; lag += step) {
    const weight = lag < riseSeconds ? peak * lag / riseSeconds : peak * (riseSeconds + fall - lag) / fall
    runoffRate += rainRateAt(seconds - lag) * weight * step
  }
  return baseflow(areaM2) + share * runoffRate * areaM2 / rationalDivisor
}

// The flow that shapes a reach's channel: the `formingMmH` storm on wet ground.
export function formingDischarge(areaM2: number) {
  return baseflow(areaM2) + runoff.wet * channel.formingMmH * areaM2 / rationalDivisor
}

// Width, depth and speed for a discharge: the channel shaped by the forming flow, then
// stretched or shrunk by the at-a-station exponents for this flow.
export function streamFlow(areaM2: number, dischargeM3s: number): StreamFlow {
  const forming = formingDischarge(areaM2)
  const width = channel.widthCoefficient * forming ** channel.widthExponent
  const depth = channel.depthCoefficient * forming ** channel.depthExponent
  const ratio = dischargeM3s / forming
  const widthM = width * ratio ** channel.station.width
  const depthM = depth * ratio ** channel.station.depth
  return { dischargeM3s, widthM, depthM, velocityMps: dischargeM3s / (widthM * depthM) }
}

// A reach's flow at an island time.
export function reachFlowAt(index: number, seconds: number, share = runoffShareAt(seconds)) {
  return streamFlow(reachHydrology[index].areaM2, reachDischarge(index, seconds, share))
}

// A steady storm for studies and captures: rain at `rateMmH` long enough to reach every outlet.
export function steadyReachFlow(index: number, rateMmH: number, runoffShare = runoff.wet) {
  const { areaM2 } = reachHydrology[index]
  return streamFlow(areaM2, baseflow(areaM2) + runoffShare * rateMmH * areaM2 / rationalDivisor)
}

// The flood hazard rating for people: HR = d (v + 0.5) + DF.
function hazardRating({ depthM, velocityMps }: Pick<StreamFlow, 'depthM' | 'velocityMps'>) {
  return depthM * (velocityMps + hazard.velocityOffset) + (depthM > hazard.debrisDepthM ? hazard.debrisFactor : 0)
}

function hazardClass(rating: number): FloodHazard {
  if (rating >= hazard.all) return 'all'
  if (rating >= hazard.most) return 'most'
  if (rating >= hazard.some) return 'some'
  return 'low'
}

type Ford = (typeof starterFords)[number]

// The reaches a ford crosses: those with a point within its length, leaving out any whose water
// another of them already carries.
function fordReaches(ford: Ford) {
  const near = streamReaches.filter((reach) => reach.points.some((p) => Math.hypot(p.x - ford.at.x, p.z - ford.at.z) <= ford.lengthM * half))
  const downstream = (reach: StreamReach): number[] => (reach.down < 0 ? [] : [reach.down, ...downstream(streamReaches[reach.down])])
  return near.filter((reach) => !near.some((other) => other !== reach && downstream(reach).includes(other.index)))
}

const fordCrossings = new Map(starterFords.map((ford) => [ford.id, fordReaches(ford)]))

// The water over a ford at an island time: its reaches' flows together, one stream's width,
// depth and speed for their combined discharge and catchment, and its hazard to people on foot.
export function fordFlowAt(fordId: Ford['id'], seconds: number) {
  const reaches = fordCrossings.get(fordId) ?? []
  const areaM2 = reaches.reduce((sum, reach) => sum + reachHydrology[reach.index].areaM2, 0)
  const share = runoffShareAt(seconds)
  const discharge = reaches.reduce((sum, reach) => sum + reachDischarge(reach.index, seconds, share), 0)
  const water = streamFlow(areaM2, discharge)
  const rating = hazardRating(water)
  return { ...water, areaM2, rating, hazard: hazardClass(rating), closed: rating >= flow.closeAt }
}

interface ChannelState {
  // Island time the flows were worked out for.
  at: number
  // Per reach: half the water's width, and whether its flow is too dangerous to wade.
  halfWidths: number[]
  closed: boolean[]
}

let channels: ChannelState | undefined

// Every reach's water at an island time, worked out again only when the time has moved on by
// `refreshSeconds`, so the host can ask for every step of every crewmate.
function channelState(seconds: number) {
  if (channels && Math.abs(seconds - channels.at) < flow.wading.refreshSeconds) return channels
  const share = runoffShareAt(seconds)
  const flows = streamReaches.map((reach) => reachFlowAt(reach.index, seconds, share))
  channels = { at: seconds, halfWidths: flows.map((water) => water.widthM * half + flow.wading.marginM), closed: flows.map((water) => hazardRating(water) >= flow.closeAt) }
  return channels
}

function segmentDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t)
}

let crossing: { id: Ford['id'], seconds: number, flow: ReturnType<typeof fordFlowAt> } | undefined

// Pair a crossing's discharge with its nearest visible streamline. A wheel
// on a dry approach must not splash just because it entered the ford reach.
export function fordAtWheel(point: Point, seconds: number) {
  let offset = Infinity
  let nearest: Ford['id'] | undefined
  for (const [id, reaches] of fordCrossings) {
    for (const reach of reaches) {
      const line = streamLines[reach.index]
      for (let i = 1; i < line.length; i++) {
        const d = segmentDistance(point, line[i - 1], line[i])
        if (d >= offset) continue
        nearest = id
        offset = d
      }
    }
  }
  if (!nearest) return
  if (crossing?.seconds !== seconds || crossing.id !== nearest) {
    crossing = { id: nearest, seconds, flow: fordFlowAt(nearest, seconds) }
  }
  return { ...crossing.flow, offset }
}

const lineBounds = streamLines.map((line) => ({
  west: Math.min(...line.map((p) => p.x)),
  east: Math.max(...line.map((p) => p.x)),
  south: Math.min(...line.map((p) => p.z)),
  north: Math.max(...line.map((p) => p.z)),
}))

// Whether any stream is too deep and fast to wade at an island time.
export const streamsInFlood = (seconds: number) => channelState(seconds).closed.some(Boolean)

// How far inside the edge of a stream too deep and fast to wade a point stands, in metres; 0 outside.
function intoFlood(point: Point, seconds: number) {
  if (inPool(point) || overRace(point)) return 0
  const { halfWidths, closed } = channelState(seconds)
  let into = 0
  streamLines.forEach((line, k) => {
    if (!closed[k]) return
    const bounds = lineBounds[k], reachM = halfWidths[k]
    if (point.x < bounds.west - reachM || point.x > bounds.east + reachM || point.z < bounds.south - reachM || point.z > bounds.north + reachM) return
    for (let i = 1; i < line.length; i++) into = Math.max(into, reachM - segmentDistance(point, line[i - 1], line[i]))
  })
  return into
}

// Whether a point stands in a stream running too deep and fast to wade at an island time.
export const inFloodedChannel = (point: Point, seconds: number) => intoFlood(point, seconds) > 0

// Whether a step takes someone into a flood, or farther from the bank of one they are caught in.
// A step back toward the nearer bank is free, so rising water never holds anyone.
export function wadesIntoFlood(from: Point, to: Point, seconds: number) {
  const into = intoFlood(to, seconds)
  return into > 0 && into > intoFlood(from, seconds)
}
