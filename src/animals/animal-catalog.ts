// The animal kit's catalog: every animal's model and behaviour, and the shapes they are written in
// (docs/craft/animal-kit.md). To add an animal, add its two data files and a line in each table.
import { roeDeerModel } from '../assets/geometry/roe-deer.ts'
import { capercaillieModel } from '../assets/geometry/capercaillie.ts'
import { redSquirrelModel } from '../assets/geometry/red-squirrel.ts'
import { mountainHareModel } from '../assets/geometry/mountain-hare.ts'
import { redFoxModel } from '../assets/geometry/red-fox.ts'
import { pineMartenModel } from '../assets/geometry/pine-marten.ts'
import { commonFrogModel } from '../assets/geometry/common-frog.ts'
import { crestedTitModel } from '../assets/geometry/crested-tit.ts'
import { otterModel } from '../assets/geometry/otter.ts'
import { commonLizardModel } from '../assets/geometry/common-lizard.ts'
import { meadowPipitModel } from '../assets/geometry/meadow-pipit.ts'
import { bankVoleModel } from '../assets/geometry/bank-vole.ts'
import { whinchatModel } from '../assets/geometry/whinchat.ts'
import { tawnyOwlModel } from '../assets/geometry/tawny-owl.ts'
import { pearlBorderedFritillaryModel } from '../assets/geometry/pearl-bordered-fritillary.ts'
import type { AnimalBehavior } from '../assets/recipes/animal-motion.ts'
import { roeDeerBehavior } from '../assets/recipes/roe-deer-behavior.ts'
import { capercaillieBehavior } from '../assets/recipes/capercaillie-behavior.ts'
import { redSquirrelBehavior } from '../assets/recipes/red-squirrel-behavior.ts'
import { mountainHareBehavior } from '../assets/recipes/mountain-hare-behavior.ts'
import { redFoxBehavior } from '../assets/recipes/red-fox-behavior.ts'
import { pineMartenBehavior } from '../assets/recipes/pine-marten-behavior.ts'
import { commonFrogBehavior } from '../assets/recipes/common-frog-behavior.ts'
import { crestedTitBehavior } from '../assets/recipes/crested-tit-behavior.ts'
import { otterBehavior } from '../assets/recipes/otter-behavior.ts'
import { commonLizardBehavior } from '../assets/recipes/common-lizard-behavior.ts'
import { meadowPipitBehavior } from '../assets/recipes/meadow-pipit-behavior.ts'
import { bankVoleBehavior } from '../assets/recipes/bank-vole-behavior.ts'
import { whinchatBehavior } from '../assets/recipes/whinchat-behavior.ts'
import { tawnyOwlBehavior } from '../assets/recipes/tawny-owl-behavior.ts'
import { pearlBorderedFritillaryBehavior } from '../assets/recipes/pearl-bordered-fritillary-behavior.ts'

import type { CoatRecipe } from './coat-recipe.ts'

type Vec = readonly [x: number, y: number, z: number]

export type AnimalShape = { paint: string, tilt?: Vec, bothSides?: boolean } & (
  | { kind: 'ellipsoid', at: Vec, size: Vec }
  | { kind: 'cone', at: Vec, top: number, bottom: number, height: number, sides: number }
  | { kind: 'loft', axis: 'y' | 'z', rings: readonly (readonly [along: number, centre: number, halfWidth: number, radius: number])[] }
  | { kind: 'fan', points: readonly Vec[] }
)

export interface AnimalJoint {
  parent?: string
  pivot: Vec
  mirrored?: boolean
  shapes: readonly AnimalShape[]
}

// upperM + lowerM spans the hip to the sole. An optional extra joint splits
// upperM into upperM - middleM and middleM. padM limits toe-off at the foot.
// `bend` is the way the middle joint points when the leg folds: 1 forward (a deer's fore knee), -1 backward (a hock, a bird's ankle).
export interface AnimalLeg { flex?: number, middle?: string, middleM?: number, padM?: number, upper: string, lower: string, upperM: number, lowerM: number, bend: 1 | -1 }

export interface AnimalModel {
  name: string
  // Rough real-world size, shown in the Workbench readout.
  size: string
  // Nose to tail, which sets the study's camera distance and ground marks.
  lengthM: number
  segments: number
  coat?: CoatRecipe
  paint: Readonly<Record<string, string>>
  joints: Readonly<Record<string, AnimalJoint>>
  legs: Readonly<Record<string, AnimalLeg>>
}

export const animalModels = {
  'roe-deer': roeDeerModel,
  'capercaillie': capercaillieModel,
  'red-squirrel': redSquirrelModel,
  'mountain-hare': mountainHareModel,
  'red-fox': redFoxModel,
  'pine-marten': pineMartenModel,
  'common-frog': commonFrogModel,
  'crested-tit': crestedTitModel,
  'otter': otterModel,
  'common-lizard': commonLizardModel,
  'meadow-pipit': meadowPipitModel,
  'bank-vole': bankVoleModel,
  'whinchat': whinchatModel,
  'tawny-owl': tawnyOwlModel,
  'pearl-bordered-fritillary': pearlBorderedFritillaryModel,
} as const satisfies Record<string, AnimalModel>

export type AnimalId = keyof typeof animalModels

export const animalBehaviors = {
  'roe-deer': roeDeerBehavior,
  'capercaillie': capercaillieBehavior,
  'red-squirrel': redSquirrelBehavior,
  'mountain-hare': mountainHareBehavior,
  'red-fox': redFoxBehavior,
  'pine-marten': pineMartenBehavior,
  'common-frog': commonFrogBehavior,
  'crested-tit': crestedTitBehavior,
  'otter': otterBehavior,
  'common-lizard': commonLizardBehavior,
  'meadow-pipit': meadowPipitBehavior,
  'bank-vole': bankVoleBehavior,
  'whinchat': whinchatBehavior,
  'tawny-owl': tawnyOwlBehavior,
  'pearl-bordered-fritillary': pearlBorderedFritillaryBehavior,
} as const satisfies Record<AnimalId, AnimalBehavior>
