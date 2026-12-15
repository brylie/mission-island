import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { createCrew } from './crew'
import { poseListener } from './crew-poses'
import { holdPoint, steeringGrip } from './crew-reach'
import { cabTrim, roadCabs } from './geometry/road-cab'
import type { LearnerVehicleId } from '../learner-vehicles'

export type RoadModel = LearnerVehicleId | 'flatbed'
type Crew = ReturnType<typeof createCrew>
const { wheelGesture: g, wave, operator } = cabTrim

export function roadSeat(model: RoadModel, driver: boolean) {
  const seat = model === 'tractor' ? operator : roadCabs[model].seat
  return new Vector3(driver ? -seat.x : seat.x, seat.y, seat.z)
}

function steer(crew: Crew, model: RoadModel, i: number, turn: number) {
  const sign = i ? 1 : -1
  const at = steeringGrip(model, sign, turn)
  const pose = holdPoint(crew.arms[i], Vector3.TransformCoordinates(at, crew.root.computeWorldMatrix(true)), sign)
  crew.arms[i].rotation.set(pose.arm, 0, pose.side * sign)
  crew.hands[i].rotation.x = -pose.elbow
  crew.fingers[i].curl(g.curl, 1)
}

export function poseRoadCrew(crew: Crew, model: RoadModel, driver: boolean, steering: number, waving: boolean, company: boolean) {
  const { time, seed } = crew.beat
  const glance = Math.max(0, Math.sin(g.pace * time + seed) - g.delay) / (1 - g.delay)
  poseListener(crew, 1, 0)
  // Adjust an enclosed seat before solving both hands against the fixed wheel.
  if (model !== 'tractor') crew.pelvis.position.y = (1 - crew.body.scaling.y) * g.seatTravel
  const greeting = waving && !driver
  crew.body.rotation.z = g.sway * steering - (greeting ? wave.lean : 0)
  const talk = company && !waving
  const gaze = driver ? steering * g.watch + (talk ? g.glance * glance : 0) : waving ? g.watch : talk ? -g.watch * glance : g.look * Math.sin(time * g.pace)
  crew.look(-crew.body.rotation.x + g.nod * Math.sin(time + seed), gaze, -crew.body.rotation.z, 1)
  if (driver) {
    steer(crew, model, 0, steering)
    if (!waving) steer(crew, model, 1, steering)
  }
  if (waving) {
    const flick = wave.flick * Math.sin(time * wave.pace)
    const target = new Vector3(greeting ? wave.far : wave.side + flick, wave.high + (greeting ? flick : 0), wave.reach + wave.sweep * Math.cos(time * wave.pace))
    const pose = holdPoint(crew.arms[1], Vector3.TransformCoordinates(target, crew.root.computeWorldMatrix(true)), 1)
    crew.arms[1].rotation.set(pose.arm, 0, pose.side)
    crew.hands[1].rotation.x = -pose.elbow
    crew.fingers[1].curl(wave.bend, 1)
  }
  crew.fitSwimwear(true)
}
