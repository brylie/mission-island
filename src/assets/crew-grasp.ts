import type { createCrew } from './crew'
import { holdExtinguisher, holdTray } from './crew-reach.ts'
import { cupGrip, trayGrip } from './geometry/crew-equipment.ts'

type Crew = ReturnType<typeof createCrew>

export function aimHand(crew: Crew, i: number, aim: { arm: number, side: number, elbow: number }, speed: number) {
  const sign = i ? 1 : -1
  const arm = crew.arms[i].rotation
  const hand = crew.hands[i].rotation
  arm.z += (sign * aim.side - arm.z) * speed
  arm.x += (aim.arm - arm.x) * speed
  arm.y -= arm.y * speed
  hand.x += ((-aim.elbow) - hand.x) * speed
}

export function grasp(crew: Crew, i: number, { curl, spread, turn, bend }: typeof trayGrip | typeof cupGrip, blend: number) {
  crew.fingers[i].curl(curl, blend, spread, 0, turn, bend)
}

// These props sit at a fixed place in front of the body. The hand goes straight to
// them each frame, so it never trails behind a step. Returns false for a free hand.
export function holdFast(crew: Crew, i: number, carrying: string | undefined, extinguisherScale?: number) {
  if (carrying === 'tray') {
    aimHand(crew, i, holdTray(crew.arms[i], crew.root, i ? 1 : -1, crew.body.scaling.y), 1)
    grasp(crew, i, trayGrip, 1)
    return true
  }
  if (carrying !== 'extinguisher' || i) return false
  aimHand(crew, i, holdExtinguisher(crew.arms[i], crew.root, extinguisherScale), 1)
  crew.fingers[i].curl(1, 1)
  return true
}
