import { fireWatch, type Watch } from './fire-watch.ts'
import { fireWatchBaseHeight, groundHeight } from './terrain.ts'
import { distance, type Point } from './world.ts'
import type { Wildfire } from './wildfire.ts'

const smokeColumnM = 9
const eyeHeightM = 1.55
const sampleStepM = 1
const halfTurnDegrees = 180
const leastSine = 0.26
export const bearingReach = 420
export const radians = (bearing: number) => bearing * Math.PI / halfTurnDegrees

// Both the design overlay and host sight the plume above the active centre, not
// a point below a roof or down in the grass. Vegetation is porous in this model.
export function seesPlume(target: Point, from = fireWatch) {
  const eye = fireWatchBaseHeight(from) + from.geometry.deck.top + eyeHeightM
  const goal = groundHeight(target) + smokeColumnM
  const steps = Math.ceil(distance(target, from) / sampleStepM)
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    if (groundHeight({ x: from.x + (target.x - from.x) * t, z: from.z + (target.z - from.z) * t }) > eye + (goal - eye) * t) return false
  }
  return true
}

// Let the same person return from another ridge. Count a poor crossing as a
// new line on the map so the third lookout can cross either of the first two.
export function plotBearing(fire: Wildfire, tower: Watch, degrees: number) {
  const bearings = fire.bearings ??= {}
  bearings[tower.id] = degrees
  return Object.entries(bearings).some(([id, other]) => id !== tower.id && Math.abs(Math.sin(radians(degrees - other))) >= leastSine)
}
