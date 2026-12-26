import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { OddLoad } from '../odd-jobs.ts'
import type { createCrew } from './crew'
import { holdExtinguisher, holdOddLoad, holdRingBuoy, holdToolbox, holdTray } from './crew-reach.ts'
import { cupGrip, trayGrip } from './geometry/crew-equipment.ts'

type Crew = ReturnType<typeof createCrew>

export type Load = 'crate' | 'tray' | 'extinguisher' | 'toolbox' | 'ring-buoy' | 'tool' | 'barrow' | 'line' | 'gear'

interface Handful {
  extinguisherScale?: number
  oddLoad?: OddLoad
  game?: unknown
  crank?: unknown
}

const leftHandOnly: readonly (Load | undefined)[] = [undefined, 'tool', 'toolbox', 'ring-buoy', 'extinguisher', 'line']

// A hand closed on a real handle. It stays there through every step and gesture.
function grasp(arm: TransformNode, root: TransformNode, i: number, load: Load | undefined, { extinguisherScale, oddLoad, game, crank }: Handful) {
  if (i) return oddLoad && !game && !crank && leftHandOnly.includes(load) ? holdOddLoad(arm, root, oddLoad) : undefined
  if (load === 'extinguisher') return holdExtinguisher(arm, root, extinguisherScale)
  if (load === 'toolbox') return holdToolbox(arm, root)
  if (load === 'ring-buoy') return holdRingBuoy(arm, root)
}

export function aimHand(crew: Crew, i: number, aim: { arm: number, side: number, elbow: number }, speed: number) {
  const sign = i ? 1 : -1
  const arm = crew.arms[i].rotation
  const hand = crew.hands[i].rotation
  arm.z += (sign * aim.side - arm.z) * speed
  arm.x += (aim.arm - arm.x) * speed
  arm.y -= arm.y * speed
  hand.x += ((-aim.elbow) - hand.x) * speed
}

export function shapeHand(crew: Crew, i: number, { curl, spread, turn, bend }: typeof trayGrip | typeof cupGrip, blend: number) {
  crew.fingers[i].curl(curl, blend, spread, 0, turn, bend)
}

// A hand on a prop goes straight to it each frame, so it never trails behind a step. A tray
// takes both hands in its own shape. Any handle takes a closed fist. Returns false for a free hand.
export function holdFast(crew: Crew, i: number, load: Load | undefined, handful: Handful) {
  const arm = crew.arms[i]
  if (load === 'tray') {
    aimHand(crew, i, holdTray(arm, crew.root, i ? 1 : -1, crew.body.scaling.y), 1)
    shapeHand(crew, i, trayGrip, 1)
    return true
  }
  const held = grasp(arm, crew.root, i, load, handful)
  if (!held) return false
  aimHand(crew, i, held, 1)
  crew.fingers[i].curl(1, 1)
  return true
}
