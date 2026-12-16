import { blend, clamp } from '../math/noise.ts'
import type { shorebirds } from '../simulation/oystercatchers.ts'
import { coastalForagers } from '../worlds/starter/layout/wildlife.ts'
import { strandArt as g } from './geometry/shell-strand.ts'

type Bird = ReturnType<typeof shorebirds>[number]
const { gait } = coastalForagers

export function firstStep() {
  return { id: '', time: -Infinity, x: 0, z: 0, heading: 0, probe: 0, stride: 0, feet: 0 }
}

// Turn before taking a step. Only the feet borrow a little time to
// turn, always staying inside the shared bird's binocular target.
export function stepAlongSand(pose: ReturnType<typeof firstStep>, at: Bird, time: number, seek = false) {
  const dt = time - pose.time
  if (seek || pose.id !== at.id || dt < 0 || dt > g.travel) {
    pose.id = at.id
    pose.x = at.x
    pose.z = at.z
    pose.heading = at.heading
    pose.stride = at.stride
    pose.feet = time + at.phase
    pose.probe = at.activity === 'probing' ? 1 : 0
  }
  else if (dt > 0) {
    const dx = at.x - pose.x, dz = at.z - pose.z
    const gap = Math.hypot(dx, dz)
    const walk = gap > g.still * dt
    const travel = Math.atan2(dx, dz)
    const aim = walk ? travel : at.heading
    const delta = aim - pose.heading
    const yaw = Math.atan2(Math.sin(delta), Math.cos(delta))
    pose.heading += Math.sign(yaw) * Math.min(Math.abs(yaw), dt * g.turnRate)
    const facing = Math.max(0, Math.cos(travel - pose.heading))
    const pace = gait.fleeSpeed * g.hurry * dt * facing
    const length = Math.min(gap, Math.max(gap - g.lead, pace))
    const amount = gap ? length / gap : 0
    pose.x += dx * amount
    pose.z += dz * amount
    const stride = walk ? clamp(length / dt / g.step) : 0
    const mix = 1 - Math.exp(-g.response * dt)
    pose.stride = blend(pose.stride, stride, mix)
    pose.feet += length * gait.phasePerMetre
    pose.probe = blend(pose.probe, at.activity === 'probing' && stride < g.relax ? 1 : 0, mix)
  }
  pose.time = time
  return pose
}
