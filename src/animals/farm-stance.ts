import { bramble } from '../assets/geometry/dairy-goat.ts'
import { clover } from '../assets/geometry/dairy-cow.ts'
import { stableMotion } from '../assets/recipes/farm-motion.ts'
import { fullTurnRadians as turn } from '../math/angles.ts'
import { animalSides, footAt, sideKey, solveLeg, type AnimalPose } from './animal-pose.ts'
import type { FarmAnimal } from '../simulation/farm-range.ts'
import { stockPaths } from '../worlds/starter/layout/sites.ts'

const { walk } = stableMotion
const half = 0.5

// A hen covers almost half a stride between two host samples. Ease the
// remaining travel, never the shorter arc back to the last painted pose.
// Net travel also disambiguates a missed sample or a backwards step.
export function followStockStride(pace: number) {
  let x = 0, z = 0, speed = 0, last = 0, pending = 0
  return (a: FarmAnimal, mix: number) => {
    const wrapped = a.stride - last
    const travel = Math.sign(a.speed || speed) * Math.hypot(a.x - x, a.z - z) / pace
    pending = (pending + wrapped + Math.round(travel - wrapped)) * (1 - mix)
    x = a.x
    z = a.z
    speed = a.speed
    last = a.stride
    const phase = last - pending
    return phase - Math.floor(phase)
  }
}

// The field is level. Both fore and hind pairs share a distance clock.
// One hoof follows its ground contact as the other clears the turf.
export function farmStance(index: number, pose: AnimalPose, phase: number, weight: number, graze: number) {
  const phaseRad = phase * turn
  if (index > 1) {
    for (const [key, side] of animalSides) {
      pose.joints[sideKey('leg', key)] = { x: side * weight * Math.sin(phaseRad) * walk.hen.swing, y: 0, z: 0 }
    }
    pose.lift += walk.hen.hop * Math.abs(Math.sin(phaseRad)) * weight
    return pose
  }
  const model = index ? bramble : clover
  const p = index ? walk.goat : walk.cow
  const starting = stockPaths.routes[index].pace
  const gait = { duty: walk.duty, stepM: starting * walk.duty * weight, liftM: p.high * weight }
  pose.pitch += p.bow * graze
  pose.lift -= weight * p.drop + p.lower * graze
  for (const name of ['fore', 'hind'] as const) {
    const leg = model.legs[name]
    const [, up, z] = model.joints[leg.upper].pivot
    const base = model.joints.body.pivot[1] + up
    const y = base + pose.lift - z * Math.sin(pose.pitch)
    const delay = name === 'fore' ? walk.beat : 0
    for (const [side, sign] of animalSides) {
      const t = (phase + delay + (sign < 0 ? half : 0)) % 1
      const foot = footAt(gait, t, leg.lowerM)
      const solved = solveLeg(leg, { y, z: 0 }, foot, pose.pitch)
      pose.joints[sideKey(leg.upper, side)] = { x: solved.upper, y: 0, z: 0 }
      pose.joints[sideKey(leg.lower, side)] = { x: solved.lower, y: 0, z: 0 }
    }
  }
  return pose
}
