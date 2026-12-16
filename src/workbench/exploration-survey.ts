import { walks } from '../assets/geometry/curiosity.ts'
import { namedPlaces } from '../journal/journal.ts'
import { juniperCenter } from '../juniper-habitat.ts'
import { waterAt } from '../lantern-water.ts'
import { secondsAtIslandHour } from '../residents/schedule.ts'
import { landscapeDuration, landscapeLink } from '../playtest-link.ts'
import { overlapsProp } from '../scenery.ts'
import { seededRandom } from '../seeded-random.ts'
import { coastBounds, groundHeight, offshoreLimitMetres, waterDepth, waterLevel, withinSkiffBoundary } from '../terrain.ts'
import type { Track } from '../wildlife-frame.ts'
import { distance, type Point } from '../world.ts'
import { watchSites } from '../worlds/starter/layout/places.ts'

const surveySeed = 410
const bounds = coastBounds()
const sampleSize = 48
const stationLimit = 8
const separation = 150
const clearance = 0.35
const diveDepth = 1.15
const half = 0.5
const diveLimit = 1.6
const eyeLevel = 1.55
const lens = 0.88
const lookAhead = 3
const landTilt = 0.12
const seaTilt = 0.035
const minimumLook = 0.55
const shoreEye = 0.23
const maxSlope = 12

// A survey and the two random buttons share a distribution, never a cursor.
export function fieldPins() {
  const roll = seededRandom(surveySeed)
  return (sea: boolean) => {
    const span = sea ? offshoreLimitMetres : 0
    for (;;) {
      const p = {
        x: bounds.west - span + roll() * (bounds.east - bounds.west + span + span),
        z: bounds.south - span + roll() * (bounds.north - bounds.south + span + span),
      }
      if (sea ? waterAt(p) === waterLevel && waterDepth(p) && withinSkiffBoundary(p) : groundHeight(p) > waterAt(p)) return p
    }
  }
}

const places = [
  ...namedPlaces.map(({ point, name }) => ({ ...point, name })),
  { ...juniperCenter, name: 'Juniper Hollow' },
  ...Object.values(walks),
  ...watchSites,
]

export function nearestPlace(pin: Point) {
  const place = places.reduce((a, b) => distance(a, pin) <= distance(b, pin) ? a : b)
  return { place, metres: distance(place, pin) }
}

// Rank isolation from landmarks, not absence of wildlife. No sleeping area is ticked here.
export function surveyRoutes() {
  const pick = fieldPins()
  function route(sea: boolean) {
    const candidates = Array.from({ length: sampleSize }, () => pick(sea))
      .filter((p) => sea ? canDive(p) : !overlapsProp(p, clearance))
      .map((point) => ({ point, ...nearestPlace(point) }))
      .sort((a, b) => b.metres - a.metres)
    const points: Point[] = []
    for (const { point } of candidates) {
      if (points.every((p) => distance(p, point) >= separation)) points.push(point)
      if (points.length === stationLimit) break
    }
    return points
  }
  return { land: route(false), sea: route(true) }
}

export function closestToPin(pin: Point, animal: Track) {
  let at: Point = animal
  let metres = Infinity
  for (const p of animal.fish ?? [animal]) {
    const d = distance(p, pin)
    if (d < metres) {
      metres = d
      at = p
    }
  }
  return { at, metres }
}

export const compass = ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west']
const step = Math.PI / (compass.length * half)
export function bearing(pin: Point, at: Point) {
  const yaw = Math.atan2(at.x - pin.x, at.z - pin.z)
  const name = compass[(Math.round(yaw / step) + compass.length) % compass.length]
  return { name, yaw }
}

export const canDive = (p: Point) => waterDepth(p) >= diveDepth
export const direction = (index: number) => index * step

// A live crew can have different arrival times and paths. Only a stationary
// seeded visitor can be replayed from the pin and one bounded duration.
export function surveyAge(time: number, hour: number) {
  const age = time - secondsAtIslandHour(hour)
  return age >= 0 && age <= landscapeDuration ? age : undefined
}

// Inspect from the pin itself. ArcRotateCamera orbits a point just in front of the eye.
export function pinLink(base: string, pin: Point, yaw: number, dive: boolean, hour: number, rain: number, time: number, aim?: Point & { y?: number }, age?: number) {
  const below = dive && canDive(pin)
  const y = below
    ? waterAt(pin) - Math.min(waterDepth(pin) * half, diveLimit)
    : Math.max(groundHeight(pin), waterAt(pin)) + eyeLevel
  const tilt = aim && !below
    ? (y - (aim.y ?? groundHeight(aim) + shoreEye)) / Math.max(minimumLook, distance(aim, pin))
    : below ? seaTilt : landTilt
  const down = lookAhead * Math.max(-maxSlope, Math.min(maxSlope, tilt))
  const dx = Math.sin(yaw) * lookAhead, dz = Math.cos(yaw) * lookAhead
  return landscapeLink(base, {
    focus: [pin.x, pin.z],
    hour,
    rain,
    time,
    surveyAge: age,
    grid: false,
    wireframe: false,
    camera: {
      target: [pin.x + dx, y - down, pin.z + dz],
      alpha: Math.atan2(-dz, -dx),
      beta: Math.atan2(lookAhead, down),
      radius: Math.hypot(lookAhead, down),
      fov: lens,
    },
  })
}
