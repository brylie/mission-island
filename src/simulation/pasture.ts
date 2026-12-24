import { stepRange } from './farm-range.ts'
import { meadow as m } from '../assets/geometry/pasture.ts'
import { fullTurnRadians } from '../math/angles.ts'
import { distance, offset, type Point, type Pose } from '../world.ts'
import { bladeHeight, firstTurf, graze, grazingPoint, growTurf, pastureCell, validTurf, type Turf } from './turf.ts'
import type { Snapshot, Weather } from '../protocol.ts'
import { tickSeconds } from './host-clock.ts'

interface Sheep extends Pose {
  target: number
  left: number
  speed: number
  chew: number
}

export interface Pasture extends Turf {
  sheep: Sheep[]
  side?: number
  lastBell?: number
  rang?: number
}

const ticks = 3
export const grazingStep = tickSeconds * ticks
const sampleDirections = 16
const stride = 0.79
const turnSpeed = 2.26
const turnFirst = 0.32
const trot = 1.24
const walk = 0.53
const callDistance = 3.9
const pressure = 1.57
const gap = 1.09
const maxDistance = 5.3
const lamb = m.flock.length - 1
const motherGap = 2.92
const sight = 1.21
const notice = 0.39
const familiarity = 0.19
const lowGrass = 0.59
const close = 1.66
const halfWidth = 3.4
const rainPause = 0.78
const evening = 20
const morning = 5
const chewTime = 2.87
const extra = 0.51
const follow = 0.51
const atMouth = 0.82
const spent = 0.0001
const maxAngle = Math.PI + spent
const round = 10000
const trim = (n: number) => Math.round(n * round) / round
const angle = (n: number) => Math.atan2(Math.sin(n), Math.cos(n))
const inside = ({ x, z }: Point) => x >= m.x + m.edge && x <= m.x + m.width - m.edge && z >= m.z + m.edge && z <= m.z + m.depth - m.edge

export function firstPasture(seconds: number): Pasture {
  return {
    ...firstTurf(seconds),
    sheep: m.flock.map(({ x, z, heading }, i) => ({ x, z, heading, target: heading, speed: 0, left: 0, chew: trim(chewTime - i * extra) })),
  }
}

function validSheep(p: Sheep) {
  return p && typeof p === 'object' && [p.x, p.z, p.heading, p.target, p.speed, p.left, p.chew].every(Number.isFinite)
    && inside(p) && Math.abs(p.heading) <= maxAngle && Math.abs(p.target) <= maxAngle
    && p.speed >= 0 && p.speed <= trot && p.left >= 0 && p.left <= stride
    && p.chew >= 0 && p.chew <= chewTime + extra
}

export function validPasture(data: unknown, now: number) {
  if (data === undefined) return true
  if (!data || typeof data !== 'object') return false
  const p = data as Partial<Pasture>
  return validTurf(p, now) && Array.isArray(p.sheep) && p.sheep.length === m.flock.length && p.sheep.every(validSheep)
    && (p.side === undefined || (Number.isInteger(p.side) && Boolean(m.calls[p.side])))
    && (p.rang === undefined
      ? p.lastBell === undefined && p.side === undefined
      : typeof p.rang === 'number' && p.rang >= 0 && p.rang <= now
        && typeof p.lastBell === 'number' && Number.isInteger(p.lastBell) && Boolean(m.calls[p.lastBell]) && (p.side === undefined || p.side === p.lastBell))
}

export function callSide(p: Pasture, side: number, now: number) {
  if (p.side === side) delete p.side
  else p.side = side
  p.lastBell = side
  p.rang = now
  for (const ewe of p.sheep) {
    ewe.chew = 0
    ewe.left = 0
  }
}

function nearest(at: Point, guests: readonly Point[]) {
  let near = Infinity
  for (const guest of guests) near = Math.min(near, distance(at, guest))
  return near
}

// Score a short step by its prospective mouthful. An open run is good
// but not worth losing the flock, especially for the youngest.
function stepScore(p: Pasture, i: number, at: Pose, guests: readonly Point[], called: boolean) {
  if (!inside(at)) return -Infinity
  const ewe = p.sheep[i]
  const food = bladeHeight(p.grass, pastureCell(grazingPoint(at, i)))
  const near = i ? p.sheep[0] : p.sheep[1]
  const company = distance(near, at)
  let score = food + Math.cos(ewe.heading - at.heading) * familiarity
  if (i === lamb) {
    // Pip takes short cuts to the ewe, then tries to fall into step.
    score -= Math.max(0, company - motherGap) * sight
    score += Math.cos(at.heading - near.heading) * notice
  }
  else score -= Math.max(0, company - maxDistance * m.flock[i].scale) * follow
  score -= Math.max(0, close - nearest(at, guests)) * callDistance
  for (const other of p.sheep) {
    if (other !== ewe) score -= Math.max(0, close - distance(other, at)) * close
  }
  if (p.side !== undefined) {
    const centre = m.calls[p.side]
    const pull = Math.abs(at.x - centre.x)
    score -= Math.max(0, pull - halfWidth) * (called ? callDistance : follow)
  }
  return score
}

function choose(p: Pasture, i: number, guests: readonly Point[], called: boolean) {
  const ewe = p.sheep[i]
  let best = -Infinity
  for (let n = 0; n < sampleDirections; n++) {
    const heading = angle(ewe.heading + fullTurnRadians * n / sampleDirections)
    const at = { ...offset({ ...ewe, heading }, 0, stride), heading }
    const score = stepScore(p, i, at, guests, called)
    if (score > best) {
      best = score
      ewe.target = trim(heading)
    }
  }
  ewe.left = stride
}

function walkToGrass(p: Pasture, i: number, guests: readonly Point[], hurry: boolean) {
  const ewe = p.sheep[i]
  if (!ewe.left) choose(p, i, guests, hurry)
  const turn = angle(ewe.target - ewe.heading)
  const limit = turnSpeed * grazingStep
  ewe.heading = trim(angle(ewe.heading + Math.max(-limit, Math.min(limit, turn))))
  if (Math.abs(turn) > turnFirst) return
  const step = Math.min(ewe.left, grazingStep * (hurry ? trot : walk) * m.flock[i].scale)
  const next = offset(ewe, 0, step)
  const at = { x: trim(next.x), z: trim(next.z) }
  const blocked = p.sheep.some((other) => other !== ewe && distance(at, other) < gap && distance(at, other) <= distance(ewe, other))
  if (!inside(at) || blocked) {
    ewe.left = 0
    return
  }
  ewe.x = at.x
  ewe.z = at.z
  ewe.speed = trim(step / grazingStep)
  ewe.left = trim(Math.max(0, ewe.left - step))
  if (ewe.left || hurry) return
  const mouth = grazingPoint(ewe, i)
  if (bladeHeight(p.grass, pastureCell(mouth)) > lowGrass)
    ewe.chew = trim(chewTime + extra * Math.sin(ewe.x + ewe.z - i))
}

function stepEwe(p: Pasture, i: number, guests: readonly Point[], rest: boolean) {
  const ewe = p.sheep[i]
  const shy = nearest(ewe, guests) < pressure
  const called = p.side !== undefined && Math.abs(ewe.x - m.calls[p.side].x) > callDistance
  ewe.speed = 0
  if (rest && !shy) {
    ewe.left = 0
    ewe.chew = 0
    return
  }
  const trailing = i === lamb && distance(ewe, p.sheep[0]) > motherGap + sight
  if (shy || called || trailing) ewe.chew = 0
  if (ewe.chew > 0) {
    const before = ewe.chew
    ewe.chew = trim(Math.max(0, before - grazingStep))
    if (before > atMouth && ewe.chew <= atMouth) graze(p, grazingPoint(ewe, i))
    return
  }
  walkToGrass(p, i, guests, shy || called || trailing)
}

export function restingFlock(weather: Pick<Weather, 'hour' | 'rain'>) {
  return weather.hour < morning || weather.hour >= evening || weather.rain >= rainPause
}

export function stepPasture(p: Pasture, seconds: number, weather: Pick<Weather, 'hour' | 'rain'>, guests: readonly Point[]) {
  growTurf(p, seconds)
  const rest = restingFlock(weather)
  for (let i = 0; i < p.sheep.length; i++) stepEwe(p, i, guests, rest)
}

export function farmVisit(state: Snapshot) {
  const guests: Point[] = state.players.filter((a) => a.connected && !a.seat && !a.sleeping)
  stepRange(state.farmstead, state.weather, guests)
  const life = state.greenLife
  if (!life) return
  const p = life.pasture ??= firstPasture(state.islandTime)
  guests.push(state.truck, ...Object.values(state.vehicles))
  stepPasture(p, state.islandTime, state.weather, guests)
}
