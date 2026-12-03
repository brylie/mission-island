// Jointed animal models for the animal kit (docs/craft/animal-kit.md).
// Local coordinates in metres: +z is forward, +y is up, and the feet stand on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.

type Vec = readonly [x: number, y: number, z: number]

export type AnimalShape = { paint: string, tilt?: Vec, bothSides?: boolean } & (
  | { kind: 'ellipsoid', at: Vec, size: Vec }
  | { kind: 'cone', at: Vec, top: number, bottom: number, height: number, sides: number }
  | { kind: 'fan', points: readonly Vec[] }
)

export interface AnimalJoint {
  parent?: string
  pivot: Vec
  mirrored?: boolean
  shapes: readonly AnimalShape[]
}

// A leg is two joints. The kit plants its foot from the two lengths (hip to knee, knee to sole).
// `bend` is the way the middle joint points when the leg folds: 1 forward (a deer's fore knee), -1 backward (a hock, a bird's ankle).
export interface AnimalLeg { upper: string, lower: string, upperM: number, lowerM: number, bend: 1 | -1 }

export interface AnimalModel {
  name: string
  // Rough real-world size, shown in the Workbench readout.
  size: string
  // Nose to tail, which sets the study's camera distance and ground marks.
  lengthM: number
  segments: number
  paint: Readonly<Record<string, string>>
  joints: Readonly<Record<string, AnimalJoint>>
  legs: Readonly<Record<string, AnimalLeg>>
}

export const animalModels = {
  'roe-deer': {
    name: 'Roe deer',
    size: '0.7 m at the shoulder',
    lengthM: 1.15,
    segments: 8,
    paint: { coat: '#94694c', shade: '#74533f', cream: '#e9dcc0', dark: '#3a302a', antler: '#b9a78a' },
    joints: {
      body: {
        pivot: [0, 0.7, 0],
        shapes: [
          { kind: 'ellipsoid', paint: 'coat', at: [0, 0, -0.02], size: [0.28, 0.34, 0.86] },
          { kind: 'ellipsoid', paint: 'coat', at: [0, -0.02, 0.2], size: [0.27, 0.37, 0.42] },
          { kind: 'ellipsoid', paint: 'coat', at: [0, 0.01, -0.24], size: [0.3, 0.37, 0.44] },
          { kind: 'ellipsoid', paint: 'cream', at: [0, -0.09, -0.02], size: [0.2, 0.2, 0.6] },
          { kind: 'ellipsoid', paint: 'cream', at: [0, 0.02, -0.415], size: [0.2, 0.22, 0.1] },
        ],
      },
      neck: {
        parent: 'body',
        pivot: [0, 0.08, 0.33],
        shapes: [
          { kind: 'ellipsoid', paint: 'coat', at: [0, 0.14, 0.07], size: [0.12, 0.42, 0.15], tilt: [0.45, 0, 0] },
        ],
      },
      head: {
        parent: 'neck',
        pivot: [0, 0.31, 0.15],
        shapes: [
          { kind: 'ellipsoid', paint: 'coat', at: [0, 0.02, 0.03], size: [0.13, 0.14, 0.18] },
          { kind: 'ellipsoid', paint: 'shade', at: [0, -0.015, 0.13], size: [0.085, 0.085, 0.16], tilt: [0.2, 0, 0] },
          { kind: 'ellipsoid', paint: 'cream', at: [0, -0.05, 0.15], size: [0.06, 0.035, 0.08] },
          { kind: 'ellipsoid', paint: 'dark', at: [0, -0.02, 0.205], size: [0.05, 0.045, 0.04] },
          { kind: 'ellipsoid', paint: 'dark', at: [0.055, 0.035, 0.07], size: [0.022, 0.028, 0.03], bothSides: true },
        ],
      },
      ear: {
        parent: 'head',
        pivot: [0.05, 0.07, -0.02],
        mirrored: true,
        shapes: [
          { kind: 'ellipsoid', paint: 'coat', at: [0.035, 0.07, 0], size: [0.06, 0.16, 0.03], tilt: [0, 0.3, -0.5] },
          { kind: 'ellipsoid', paint: 'cream', at: [0.037, 0.07, 0.008], size: [0.035, 0.11, 0.02], tilt: [0, 0.3, -0.5] },
        ],
      },
      antler: {
        parent: 'head',
        pivot: [0.03, 0.08, 0],
        mirrored: true,
        shapes: [
          { kind: 'cone', paint: 'antler', at: [0.012, 0.08, -0.008], top: 0.012, bottom: 0.024, height: 0.16, sides: 5, tilt: [-0.1, 0, -0.15] },
          { kind: 'cone', paint: 'antler', at: [0.016, 0.115, 0.03], top: 0.004, bottom: 0.014, height: 0.07, sides: 5, tilt: [0.75, 0, -0.15] },
          { kind: 'cone', paint: 'antler', at: [0.03, 0.175, -0.035], top: 0.004, bottom: 0.014, height: 0.08, sides: 5, tilt: [-0.7, 0, -0.25] },
        ],
      },
      tail: {
        parent: 'body',
        pivot: [0, 0.08, -0.45],
        shapes: [{ kind: 'ellipsoid', paint: 'cream', at: [0, -0.02, -0.01], size: [0.06, 0.08, 0.04] }],
      },
      foreUpper: {
        parent: 'body',
        pivot: [0.085, -0.06, 0.27],
        mirrored: true,
        shapes: [
          { kind: 'ellipsoid', paint: 'coat', at: [0, -0.1, 0], size: [0.1, 0.34, 0.14] },
          { kind: 'cone', paint: 'coat', at: [0, -0.22, 0], top: 0.07, bottom: 0.05, height: 0.2, sides: 6 },
        ],
      },
      foreLower: {
        parent: 'foreUpper',
        pivot: [0, -0.32, 0],
        mirrored: true,
        shapes: [
          { kind: 'ellipsoid', paint: 'shade', at: [0, 0, 0], size: [0.058, 0.07, 0.065] },
          { kind: 'cone', paint: 'shade', at: [0, -0.14, 0], top: 0.048, bottom: 0.036, height: 0.28, sides: 6 },
          { kind: 'ellipsoid', paint: 'dark', at: [0, -0.295, 0.012], size: [0.046, 0.05, 0.072] },
        ],
      },
      hindUpper: {
        parent: 'body',
        pivot: [0.09, -0.06, -0.3],
        mirrored: true,
        shapes: [
          { kind: 'ellipsoid', paint: 'coat', at: [0, -0.07, 0.01], size: [0.13, 0.36, 0.24], tilt: [-0.25, 0, 0] },
          { kind: 'cone', paint: 'coat', at: [0, -0.22, 0], top: 0.085, bottom: 0.05, height: 0.2, sides: 6 },
        ],
      },
      hindLower: {
        parent: 'hindUpper',
        pivot: [0, -0.32, 0],
        mirrored: true,
        shapes: [
          { kind: 'ellipsoid', paint: 'shade', at: [0, 0, -0.005], size: [0.058, 0.075, 0.07] },
          { kind: 'cone', paint: 'shade', at: [0, -0.14, 0], top: 0.05, bottom: 0.036, height: 0.28, sides: 6 },
          { kind: 'ellipsoid', paint: 'dark', at: [0, -0.295, 0.012], size: [0.046, 0.05, 0.072] },
        ],
      },
    },
    legs: {
      fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.32, lowerM: 0.32, bend: 1 },
      hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.32, lowerM: 0.32, bend: -1 },
    },
  },
  'capercaillie': {
    name: 'Capercaillie',
    size: '0.6 m tall, 0.9 m bill to tail',
    lengthM: 0.9,
    segments: 8,
    paint: { slate: '#3b4347', wing: '#5b4636', breast: '#27483f', tail: '#22272a', bill: '#e3d6b4', wattle: '#b8322b', white: '#ece7da', leg: '#5a534b', eye: '#16181a' },
    joints: {
      body: {
        pivot: [0, 0.36, 0],
        shapes: [
          { kind: 'ellipsoid', paint: 'slate', at: [0, 0, 0], size: [0.27, 0.27, 0.48], tilt: [-0.2, 0, 0] },
          { kind: 'ellipsoid', paint: 'breast', at: [0, 0.0, 0.15], size: [0.23, 0.25, 0.24] },
          { kind: 'ellipsoid', paint: 'tail', at: [0, -0.07, -0.08], size: [0.21, 0.17, 0.34] },
        ],
      },
      neck: {
        parent: 'body',
        pivot: [0, 0.07, 0.18],
        shapes: [
          { kind: 'ellipsoid', paint: 'slate', at: [0, 0.09, 0.03], size: [0.13, 0.27, 0.14], tilt: [0.3, 0, 0] },
          { kind: 'ellipsoid', paint: 'slate', at: [0, 0.07, 0.07], size: [0.1, 0.12, 0.09], tilt: [0.3, 0, 0] },
        ],
      },
      head: {
        parent: 'neck',
        pivot: [0, 0.2, 0.06],
        shapes: [
          { kind: 'ellipsoid', paint: 'slate', at: [0, 0.01, 0.01], size: [0.1, 0.1, 0.12] },
          { kind: 'cone', paint: 'bill', at: [0, -0.005, 0.085], top: 0.012, bottom: 0.05, height: 0.075, sides: 6, tilt: [1.75, 0, 0] },
          { kind: 'ellipsoid', paint: 'wattle', at: [0.036, 0.04, 0.035], size: [0.02, 0.022, 0.045], bothSides: true },
          { kind: 'ellipsoid', paint: 'eye', at: [0.043, 0.018, 0.04], size: [0.016, 0.018, 0.02], bothSides: true },
          { kind: 'ellipsoid', paint: 'slate', at: [0, -0.05, 0.035], size: [0.05, 0.05, 0.06] },
        ],
      },
      wing: {
        parent: 'body',
        pivot: [0.115, 0.05, 0.11],
        mirrored: true,
        shapes: [
          { kind: 'ellipsoid', paint: 'wing', at: [0.15, 0, -0.07], size: [0.32, 0.045, 0.2] },
          { kind: 'fan', paint: 'wing', points: [[0, 0, 0.02], [0.2, 0.01, 0.03], [0.4, 0, -0.01], [0.42, -0.005, -0.13], [0.22, -0.012, -0.2], [0, -0.012, -0.19]] },
          { kind: 'ellipsoid', paint: 'white', at: [0.02, 0.02, 0.0], size: [0.05, 0.025, 0.05] },
        ],
      },
      tail: {
        parent: 'body',
        pivot: [0, 0.01, -0.2],
        shapes: [{ kind: 'ellipsoid', paint: 'tail', at: [0, 0, -0.03], size: [0.14, 0.06, 0.14] }],
      },
      tailInner: {
        parent: 'tail',
        pivot: [0.012, 0, 0],
        mirrored: true,
        shapes: [
          { kind: 'fan', paint: 'tail', points: [[-0.012, 0, 0.02], [0.035, 0.002, -0.02], [0.06, 0.004, -0.24], [0.02, 0.006, -0.31], [-0.03, 0.004, -0.26]] },
          { kind: 'ellipsoid', paint: 'tail', at: [0.014, 0, -0.14], size: [0.075, 0.032, 0.3] },
        ],
      },
      tailMid: {
        parent: 'tail',
        pivot: [0.012, 0, 0],
        mirrored: true,
        shapes: [
          { kind: 'fan', paint: 'tail', points: [[-0.012, 0, 0.02], [0.035, 0.002, -0.02], [0.06, 0.004, -0.24], [0.02, 0.006, -0.31], [-0.03, 0.004, -0.26]] },
          { kind: 'ellipsoid', paint: 'tail', at: [0.014, 0, -0.14], size: [0.075, 0.032, 0.3] },
        ],
      },
      tailOuter: {
        parent: 'tail',
        pivot: [0.012, 0, 0],
        mirrored: true,
        shapes: [
          { kind: 'fan', paint: 'tail', points: [[-0.012, 0, 0.02], [0.035, 0.002, -0.02], [0.06, 0.004, -0.24], [0.02, 0.006, -0.31], [-0.03, 0.004, -0.26]] },
          { kind: 'ellipsoid', paint: 'tail', at: [0.014, 0, -0.14], size: [0.075, 0.032, 0.3] },
        ],
      },
      legUpper: {
        parent: 'body',
        pivot: [0.07, -0.09, -0.02],
        mirrored: true,
        shapes: [
          { kind: 'ellipsoid', paint: 'slate', at: [0, -0.04, 0], size: [0.085, 0.17, 0.1] },
        ],
      },
      legLower: {
        parent: 'legUpper',
        pivot: [0, -0.13, 0],
        mirrored: true,
        shapes: [
          { kind: 'cone', paint: 'leg', at: [0, -0.06, 0], top: 0.03, bottom: 0.022, height: 0.13, sides: 5 },
          { kind: 'ellipsoid', paint: 'leg', at: [0, -0.128, 0.025], size: [0.07, 0.024, 0.11] },
        ],
      },
    },
    legs: {
      leg: { upper: 'legUpper', lower: 'legLower', upperM: 0.13, lowerM: 0.14, bend: -1 },
    },
  },
} as const satisfies Record<string, AnimalModel>

export type AnimalId = keyof typeof animalModels
