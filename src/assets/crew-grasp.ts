import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { OddLoad } from '../odd-jobs.ts'
import { holdExtinguisher, holdOddLoad, holdRingBuoy, holdToolbox } from './crew-reach.ts'

export type Load = 'crate' | 'extinguisher' | 'toolbox' | 'ring-buoy' | 'tool' | 'barrow' | 'line' | 'gear'

interface Handful {
  extinguisherScale?: number
  oddLoad?: OddLoad
  game?: unknown
  crank?: unknown
}

const leftHandOnly: readonly (Load | undefined)[] = [undefined, 'tool', 'toolbox', 'ring-buoy', 'extinguisher', 'line']

// A hand closed on a real handle. It stays there through every step and gesture.
export function grasp(arm: TransformNode, root: TransformNode, i: number, load: Load | undefined, { extinguisherScale, oddLoad, game, crank }: Handful) {
  if (i) return oddLoad && !game && !crank && leftHandOnly.includes(load) ? holdOddLoad(arm, root, oddLoad) : undefined
  if (load === 'extinguisher') return holdExtinguisher(arm, root, extinguisherScale)
  if (load === 'toolbox') return holdToolbox(arm, root)
  if (load === 'ring-buoy') return holdRingBuoy(arm, root)
}
