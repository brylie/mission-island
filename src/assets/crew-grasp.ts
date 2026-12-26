import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { OddLoad } from '../odd-jobs.ts'
import { gearHold } from './geometry/rescue-gear.ts'
import { holdExtinguisher, holdGear, holdOddLoad, holdRingBuoy, holdToolbox } from './crew-reach.ts'

export type Load = 'crate' | 'extinguisher' | 'toolbox' | 'ring-buoy' | 'tool' | 'barrow' | 'line' | 'gear'

interface Handful {
  extinguisherScale?: number
  oddLoad?: OddLoad
  gear?: keyof typeof gearHold
  game?: unknown
  crank?: unknown
}

const leftHandOnly: readonly (Load | undefined)[] = [undefined, 'tool', 'toolbox', 'ring-buoy', 'extinguisher', 'line']

// An odd-job load hangs from the right hand only while nothing else needs that hand.
export function hangsOddLoad(load: Load | undefined, { oddLoad, game, crank }: Handful) {
  return Boolean(oddLoad && !game && !crank && leftHandOnly.includes(load))
}

function holdRight(arm: TransformNode, root: TransformNode, load: Load | undefined, held: Handful) {
  const { oddLoad, gear } = held
  if (load === 'gear' && gear) return { ...holdGear(arm, root, gear), curl: gearHold[gear].curl }
  if (oddLoad && hangsOddLoad(load, held)) return { ...holdOddLoad(arm, root, oddLoad), curl: 1 }
}

function holdLeft(arm: TransformNode, root: TransformNode, load: Load | undefined, { extinguisherScale }: Handful) {
  if (load === 'extinguisher') return holdExtinguisher(arm, root, extinguisherScale)
  if (load === 'toolbox') return holdToolbox(arm, root)
  if (load === 'ring-buoy') return holdRingBuoy(arm, root)
}

// A hand closed on a real handle. It stays there through every step and gesture.
export function grasp(arm: TransformNode, root: TransformNode, i: number, load: Load | undefined, held: Handful) {
  if (i) return holdRight(arm, root, load, held)
  const left = holdLeft(arm, root, load, held)
  return left && { ...left, curl: 1 }
}
