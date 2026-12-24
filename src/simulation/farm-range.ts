import type { Farmstead } from '../farmstead.ts'
import type { Weather } from '../protocol.ts'
import { distance, type Point, type Pose } from '../world.ts'
import { farmyard, stockField, stockPaths } from '../worlds/starter/layout/sites.ts'
import { tickSeconds } from './host-clock.ts'

export interface FarmAnimal extends Pose {
  goal: number
  pause: number
  speed: number
  stride: number
}

const { routes, shelter } = stockPaths
const round = 1000
const stepTicks = 3
export const stockStep = tickSeconds * stepTicks
const trim = (n: number) => Math.round(n * round) / round
const angle = (n: number) => Math.atan2(Math.sin(n), Math.cos(n))
const turningSpace = 1.82
const gateX = stockField.west + turningSpace
const tolerance = 0.025
const sideways = 0.24
const doorSpeed = 0.74
const attend = 24
const personalSpace = 1.55
const stepAway = 0.29
const deluge = 0.78
const lightsOut = 20
const morning = 5
const half = 0.5
const margin = 0.31

// The shed faces west. Rotate the model's attachment coordinates along
// with it. These are also the endpoints for the two hens' separate paths.
export const feedingPlaces = routes.map(({ pen }, i) => ({
  x: farmyard.pens[pen].x - shelter[i].x,
  z: farmyard.pens[pen].z - shelter[i].z,
  heading: angle(Math.PI + shelter[i].yaw),
}))

export function firstRange(): FarmAnimal[] {
  return routes.map(({ spots, pause }, i) => {
    const [[x, z], [nextX, nextZ]] = spots
    return { x, z, heading: trim(Math.atan2(nextX - x, nextZ - z)), goal: 0, speed: 0, pause: trim(pause * half + shelter[i].phase), stride: 0 }
  })
}

export function validRange(range: unknown) {
  return Array.isArray(range) && range.length === routes.length && range.every((a: FarmAnimal, i) => {
    const r = routes[i]
    if (!a || ![a.x, a.z, a.heading, a.pause, a.speed, a.stride].every(Number.isFinite)) return false
    const inDoor = a.x >= feedingPlaces[i].x - margin && Math.abs(a.z - feedingPlaces[i].z) <= sideways
    return (inDoor || a.x > gateX - margin) && a.x < stockField.east && a.z > stockField.south && a.z < stockField.north
      && Math.abs(a.heading) <= Math.PI + tolerance && Number.isInteger(a.goal) && !!r.spots[a.goal]
      && a.pause >= 0 && a.pause <= r.pause + shelter[i].phase && a.stride >= 0 && a.stride <= 1
      && Math.abs(a.speed) <= r.call + tolerance
  })
}

function arrived(a: FarmAnimal, i: number) {
  const spot = feedingPlaces[i]
  return distance(a, spot) < tolerance && Math.abs(angle(a.heading - spot.heading)) < tolerance
}

export function atRail(farm: Farmstead, pen: number) {
  return farm.range.every((a, i) => routes[i].pen !== pen || arrived(a, i))
}

function face(a: FarmAnimal, heading: number, limit: number) {
  const delta = angle(heading - a.heading)
  a.heading = trim(angle(a.heading + Math.max(-limit, Math.min(delta, limit))))
  return Math.abs(delta) <= limit + tolerance
}

function walk(a: FarmAnimal, i: number, target: Point, speed: number, reverse = false) {
  const r = routes[i]
  const gap = distance(a, target)
  if (gap < tolerance) return true
  const heading = Math.atan2(target.x - a.x, target.z - a.z)
  if (!face(a, heading + (reverse ? Math.PI : 0), r.turn * stockStep)) return false
  const length = Math.min(gap, stockStep * speed)
  a.x = trim(a.x + length * Math.sin(heading))
  a.z = trim(a.z + length * Math.cos(heading))
  const metres = reverse ? -length : length
  a.speed = trim(metres / stockStep)
  a.stride = trim((1 + a.stride + metres / r.pace) % 1)
  return gap - length < tolerance
}

// Project each visitor onto the proposed walk, including the grazing
// spot itself. If someone steps close, allow a walk away from them.
function clearWalk(a: Point, target: Point, visitors: readonly Point[], space: number) {
  const x = target.x - a.x, z = target.z - a.z
  const square = x * x + z * z
  for (const p of visitors) {
    const dx = p.x - a.x, dz = p.z - a.z
    const along = dx * x + dz * z
    if (along <= 0) continue
    const fraction = Math.min(1, along / square)
    if (Math.hypot(dx - x * fraction, dz - z * fraction) < space) return false
  }
  return true
}

// On the way home, prefer the shortest clear detour through familiar
// grazing spots. The last approach to shelter must stay available even
// if someone lingers in the doorway during bad weather.
function approach(a: FarmAnimal, i: number, visitors: readonly Point[]) {
  const gate = { x: gateX, z: feedingPlaces[i].z }
  const { space, spots } = routes[i]
  // Rounded positions can put a walk tangent to a visitor just inside
  // their clearance on the next step. Allow that small error on a line
  // we are already following, so we don't turn back and forth in rain.
  const target = Math.atan2(gate.x - a.x, gate.z - a.z)
  const aligned = Math.abs(angle(a.heading - target)) < tolerance
  if (clearWalk(a, gate, visitors, aligned ? space - tolerance : space)) return gate
  let via = gate, shortest = Infinity
  for (const [x, z] of spots) {
    const spot = { x, z }
    const firstLeg = distance(a, spot)
    if (firstLeg < tolerance) continue
    const length = firstLeg + distance(spot, gate)
    if (length >= shortest || !clearWalk(a, spot, visitors, space) || !clearWalk(spot, gate, visitors, space)) continue
    via = spot
    shortest = length
  }
  return via
}

function returnToBay(a: FarmAnimal, i: number, visitors: readonly Point[]) {
  const place = feedingPlaces[i]
  const r = routes[i]
  a.pause = 0
  if (a.x > gateX + tolerance || Math.abs(a.z - place.z) > tolerance) {
    walk(a, i, approach(a, i, visitors), r.call)
    return
  }
  if (walk(a, i, place, Math.min(doorSpeed, r.call))) face(a, place.heading, r.turn * stockStep)
}

function forage(a: FarmAnimal, i: number, visitors: readonly Point[]) {
  const r = routes[i]
  if (a.x < gateX - tolerance) {
    // Back out before turning. A cow cannot turn across the stall rails.
    walk(a, i, { x: gateX, z: feedingPlaces[i].z }, Math.min(r.walk, doorSpeed), true)
    return
  }
  const shy = visitors.some((p) => Math.abs(p.x - a.x) < personalSpace && distance(p, a) < personalSpace)
  if (a.pause > 0) {
    a.pause = trim(Math.max(0, a.pause - (shy ? stepAway : stockStep)))
    if (!a.pause) a.goal = (a.goal + 1) % r.spots.length
    return
  }
  // Skip a spot if a walker occupies it or stands in the path. Stay
  // put when every route would take us through a person.
  for (let checked = 0; checked < r.spots.length; checked++) {
    const [x, z] = r.spots[a.goal]
    const spot = { x, z }
    if (clearWalk(a, spot, visitors, r.space)) {
      if (walk(a, i, spot, shy ? r.call : r.walk)) a.pause = r.pause
      return
    }
    a.goal = (a.goal + 1) % r.spots.length
  }
}

// The host runs a fixed motion step even on a clock jump. A crew leaving
// mid-round keeps the care already done, and animals can return to grass.
export function stepRange(farm: Farmstead, { hour, rain }: Pick<Weather, 'hour' | 'rain'>, visitors: readonly Point[]) {
  const cover = hour < morning || hour >= lightsOut || rain >= deluge
  if (!visitors.some((p) => distance(p, farmyard.pens[0]) < attend)) {
    for (const pen of farm.herd) delete pen.called
  }
  for (const [i, a] of farm.range.entries()) {
    a.speed = 0
    if (cover || farm.herd[routes[i].pen].called) returnToBay(a, i, visitors)
    else forage(a, i, visitors)
  }
}
