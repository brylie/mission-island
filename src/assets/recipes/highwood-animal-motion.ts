import type { AnimalId } from '../geometry/highwood-animals.ts'

// Motion clips and behaviour for the animal kit (docs/craft/animal-kit.md).
// Angles are radians about a joint's own axes: x pitches (positive tips +z down), y yaws, z rolls.
// A mirrored joint takes y and z with the sign of its side, so one line poses both ears or wings.

// bias + swing × sin(2π × (cycles × time / cycleS + phaseTurns))
export type Channel = readonly [bias: number, swing?: number, phaseTurns?: number, cycles?: number]

export interface JointClip { x?: Channel, y?: Channel, z?: Channel, sidePhaseTurns?: number }

// A planted leg's foot is held on the ground through `duty` of its cycle while the body travels
// `stepM`, then lifted `liftM` and swung forward. Travel speed follows: stepM / (duty × cycleS).
export interface LegClip { phaseTurns: number, sidePhaseTurns: number, restZM?: number }
export interface GaitClip { stepM: number, duty: number, liftM: number }

export interface AnimalClip {
  cycleS: number
  // Travel speed for clips with no gait, such as flight.
  speedMps?: number
  root?: { lift?: Channel, pitch?: Channel, roll?: Channel }
  gait?: GaitClip
  // Legs named here are planted on the ground. A leg left out is posed by its joints, for lying down or flying.
  legs?: Readonly<Record<string, LegClip>>
  joints?: Readonly<Record<string, JointClip>>
}

export interface Condition {
  threatWithinM?: number
  threatBeyondM?: number
  daylight?: boolean
  rainAbove?: number
}

export interface BehaviorState {
  label: string
  clip: string
  // How the animal moves: stays put, wanders its range, turns to face the threat, or runs from it.
  movement: 'still' | 'wander' | 'face' | 'away'
  dwellS: readonly [shortest: number, longest: number]
  // Where it goes when the dwell runs out, with weights.
  next: Readonly<Record<string, number>>
  // The dwell does not run out while this holds.
  holdWhile?: Condition
}

// Checked in order every step. The first that holds decides the state.
export interface Reaction { to: string, when: Condition, from?: readonly string[], cue: string }

export interface AnimalBehavior {
  start: string
  rangeM: number
  turnRadPerS: number
  blendS: number
  // When the real animal is most active, for the readout.
  active: string
  clips: Readonly<Record<string, AnimalClip>>
  states: Readonly<Record<string, BehaviorState>>
  reactions: readonly Reaction[]
}

const deerStand = { fore: { phaseTurns: 0.25, sidePhaseTurns: 0.5 }, hind: { phaseTurns: 0, sidePhaseTurns: 0.5 } } as const
const deerSquare = { fore: { phaseTurns: 0, sidePhaseTurns: 0 }, hind: { phaseTurns: 0, sidePhaseTurns: 0 } } as const
const birdStand = { leg: { phaseTurns: 0, sidePhaseTurns: 0.5 } } as const
const wingFolded = { y: [1.38], z: [-0.12], x: [0.1] } as const
// The capercaillie's tail is three feathers a side, so it can close to a wedge or open to a fan.
const tailLow = { tail: { x: [-0.12] }, tailInner: { y: [-0.03] }, tailMid: { y: [-0.1] }, tailOuter: { y: [-0.17] } } as const
const tailCocked = { tail: { x: [0.15] }, tailInner: { y: [-0.03] }, tailMid: { y: [-0.12] }, tailOuter: { y: [-0.2] } } as const
const tailFlying = { tail: { x: [0.05] }, tailInner: { y: [-0.1] }, tailMid: { y: [-0.32] }, tailOuter: { y: [-0.55] } } as const
const tailFanned = { tail: { x: [1.25, 0.03, 0] }, tailInner: { y: [-0.25] }, tailMid: { y: [-0.78] }, tailOuter: { y: [-1.3] } } as const

export const animalBehaviors = {
  'roe-deer': {
    start: 'grazing',
    rangeM: 14,
    turnRadPerS: 1.6,
    blendS: 0.45,
    active: 'Dawn and dusk',
    clips: {
      graze: {
        cycleS: 2.4,
        root: { lift: [-0.03], pitch: [0.07] },
        legs: { fore: { ...deerSquare.fore, restZM: 0.06 }, hind: deerSquare.hind },
        joints: {
          neck: { x: [1.5, 0.05, 0, 2] },
          head: { x: [-0.2, 0.09, 0.1, 4] },
          ear: { z: [-0.25, 0.2, 0.3], y: [0.2, 0.3, 0.55] },
          tail: { x: [0, 0.25, 0, 3] },
        },
      },
      walk: {
        cycleS: 0.95,
        root: { lift: [-0.035, 0.008, 0, 2], pitch: [0, 0.012, 0.2, 2] },
        gait: { stepM: 0.5, duty: 0.62, liftM: 0.09 },
        legs: deerStand,
        joints: {
          neck: { x: [0.32, 0.05, 0.1, 2] },
          head: { x: [-0.02, 0.04, 0.35, 2] },
          ear: { z: [-0.1, 0.06, 0] },
        },
      },
      watch: {
        cycleS: 5,
        root: { lift: [-0.01] },
        legs: deerSquare,
        joints: {
          neck: { x: [-0.18], y: [0, 0.5, 0] },
          head: { x: [0.12], y: [0, 0.35, 0.05] },
          ear: { y: [0, 0.45, 0.2, 3], z: [0.05] },
        },
      },
      alert: {
        cycleS: 1.6,
        legs: { fore: { ...deerSquare.fore, restZM: 0.03 }, hind: { ...deerSquare.hind, restZM: -0.04 } },
        joints: {
          neck: { x: [-0.3] },
          head: { x: [0.2] },
          ear: { y: [-0.25], z: [0.22, 0.03, 0, 2] },
          tail: { x: [0.9] },
        },
      },
      bound: {
        cycleS: 0.46,
        root: { lift: [0.02, 0.07, 0.62], pitch: [-0.03, 0.11, 0.42] },
        gait: { stepM: 0.62, duty: 0.3, liftM: 0.2 },
        legs: { fore: { phaseTurns: 0.42, sidePhaseTurns: 0.08 }, hind: { phaseTurns: 0, sidePhaseTurns: 0.07 } },
        joints: {
          neck: { x: [0.05, 0.1, 0.5] },
          head: { x: [0.1, 0.05, 0.6] },
          ear: { z: [-0.5], y: [-0.4] },
          tail: { x: [1] },
        },
      },
      bedded: {
        cycleS: 4,
        root: { lift: [-0.44, 0.006, 0] },
        joints: {
          foreUpper: { x: [-1.1] },
          foreLower: { x: [2.5] },
          hindUpper: { x: [-1.35] },
          hindLower: { x: [2.6] },
          neck: { x: [-0.25, 0.03, 0] },
          head: { x: [0.3], y: [0, 0.25, 0.3] },
          ear: { y: [0, 0.4, 0.1, 3] },
        },
      },
    },
    states: {
      grazing: { label: 'Grazing', clip: 'graze', movement: 'still', dwellS: [7, 16], next: { walking: 3, watching: 2, resting: 1 } },
      walking: { label: 'Walking', clip: 'walk', movement: 'wander', dwellS: [4, 9], next: { grazing: 3, watching: 1 } },
      watching: { label: 'Watching', clip: 'watch', movement: 'still', dwellS: [3, 6], next: { grazing: 3, walking: 1 } },
      resting: { label: 'Bedded down', clip: 'bedded', movement: 'still', dwellS: [18, 36], next: { watching: 1 }, holdWhile: { daylight: false } },
      alert: { label: 'Alert', clip: 'alert', movement: 'face', dwellS: [3, 5], next: { watching: 1 }, holdWhile: { threatWithinM: 40 } },
      fleeing: { label: 'Bounding away', clip: 'bound', movement: 'away', dwellS: [1.5, 2.5], next: { alert: 1 }, holdWhile: { threatWithinM: 30 } },
    },
    reactions: [
      { to: 'fleeing', when: { threatWithinM: 18 }, cue: 'a walker within 18 m' },
      { to: 'alert', when: { threatWithinM: 40 }, from: ['grazing', 'walking', 'watching', 'resting'], cue: 'a walker within 40 m' },
      { to: 'resting', when: { daylight: false }, from: ['grazing', 'walking', 'watching'], cue: 'darkness' },
      { to: 'resting', when: { rainAbove: 0.7 }, from: ['grazing', 'walking', 'watching'], cue: 'heavy rain' },
    ],
  },
  'capercaillie': {
    start: 'foraging',
    rangeM: 9,
    turnRadPerS: 2.2,
    blendS: 0.35,
    active: 'Daytime; males display at dawn in spring',
    clips: {
      peck: {
        cycleS: 1.7,
        root: { pitch: [0.3, 0.22, 0], lift: [-0.015] },
        legs: birdStand,
        joints: {
          neck: { x: [0.55, 0.45, 0] },
          head: { x: [0.25, 0.2, 0.05] },
          wing: wingFolded,
          ...tailLow,
        },
      },
      walk: {
        cycleS: 0.8,
        root: { lift: [-0.012, 0.005, 0, 2], roll: [0, 0.035, 0.25] },
        gait: { stepM: 0.2, duty: 0.6, liftM: 0.05 },
        legs: birdStand,
        joints: {
          neck: { x: [0.05, 0.1, 0.1, 2] },
          head: { x: [0, 0.08, 0.6, 2] },
          wing: wingFolded,
          ...tailLow,
        },
      },
      display: {
        cycleS: 2.6,
        root: { pitch: [-0.32, 0.02, 0], lift: [-0.008] },
        gait: { stepM: 0.07, duty: 0.7, liftM: 0.03 },
        legs: birdStand,
        joints: {
          neck: { x: [-0.2, 0.05, 0.2, 2] },
          head: { x: [-0.3, 0.08, 0.5, 2] },
          wing: { y: [1.2], z: [-0.5, 0.04, 0, 2], x: [0.25] },
          ...tailFanned,
        },
      },
      alert: {
        cycleS: 2.2,
        root: { pitch: [-0.25] },
        legs: birdStand,
        joints: {
          neck: { x: [-0.25], y: [0, 0.3, 0] },
          head: { x: [0.2], y: [0, 0.3, 0.1] },
          wing: wingFolded,
          ...tailCocked,
        },
      },
      flush: {
        cycleS: 0.24,
        speedMps: 9,
        root: { lift: [0.75, 0.04, 0.3], pitch: [-0.15] },
        joints: {
          neck: { x: [0.45] },
          head: { x: [-0.3] },
          wing: { z: [-0.1, 0.85, 0], y: [0.05, 0.25, 0.25] },
          ...tailFlying,
          legUpper: { x: [1.1] },
          legLower: { x: [0.4] },
        },
      },
      roost: {
        cycleS: 4.5,
        root: { lift: [-0.15, 0.004, 0], pitch: [-0.05] },
        joints: {
          neck: { x: [-0.5] },
          head: { x: [0.55, 0.02, 0] },
          wing: wingFolded,
          ...tailLow,
          legUpper: { x: [-1.2] },
          legLower: { x: [2.2] },
        },
      },
    },
    states: {
      foraging: { label: 'Foraging', clip: 'peck', movement: 'still', dwellS: [5, 11], next: { walking: 4, displaying: 1 } },
      walking: { label: 'Walking', clip: 'walk', movement: 'wander', dwellS: [3, 7], next: { foraging: 4, displaying: 1 } },
      displaying: { label: 'Displaying', clip: 'display', movement: 'wander', dwellS: [6, 12], next: { walking: 1, foraging: 1 } },
      roosting: { label: 'Roosting', clip: 'roost', movement: 'still', dwellS: [20, 40], next: { foraging: 1 }, holdWhile: { daylight: false } },
      alert: { label: 'Alert', clip: 'alert', movement: 'face', dwellS: [3, 5], next: { walking: 1 }, holdWhile: { threatWithinM: 25 } },
      flushing: { label: 'Flushing', clip: 'flush', movement: 'away', dwellS: [2, 3], next: { alert: 1 }, holdWhile: { threatWithinM: 30 } },
    },
    reactions: [
      { to: 'flushing', when: { threatWithinM: 10 }, cue: 'a walker within 10 m' },
      { to: 'alert', when: { threatWithinM: 25 }, from: ['foraging', 'walking', 'displaying', 'roosting'], cue: 'a walker within 25 m' },
      { to: 'roosting', when: { daylight: false }, from: ['foraging', 'walking', 'displaying'], cue: 'darkness' },
      { to: 'roosting', when: { rainAbove: 0.7 }, from: ['foraging', 'walking', 'displaying'], cue: 'heavy rain' },
    ],
  },
} as const satisfies Record<AnimalId, AnimalBehavior>
