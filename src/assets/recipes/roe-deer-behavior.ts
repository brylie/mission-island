import { deerStand, deerSquare, type AnimalBehavior } from './animal-motion.ts'

// The shoulders rock over these same marks during a quiet dip or lift.
const planted = {
  fore: { ...deerSquare.fore, restZM: 0.01, staggerM: 0.11 },
  hind: { ...deerSquare.hind, staggerM: -0.044 },
} as const

// Roe deer clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
export const roeDeerBehavior = {
  start: 'grazing',
  rangeM: 14,
  turnRadPerS: 1.6,
  blendS: 0.45,
  browseBlendS: 1.12,
  active: 'Dawn and dusk',
  habitats: ['edge', 'birch', 'pinewood', 'bracken'],
  clips: {
    graze: {
      cycleS: 2.4,
      root: { lift: [-0.053, 0.003], pitch: [0.098, 0.011] },
      legs: planted,
      joints: {
        neck: { x: [2.025, 0.041, 0, 2] },
        head: { x: [-0.84, 0.093, 0.1, 4], y: [0, 0.155, 0.2] },
        ear: { sidePhaseTurns: 0.41, z: [-0.25, 0.2, 0.3], y: [0.2, 0.3, 0.55] },
        tail: { x: [0, 0.25, 0, 3] },
      },
    },
    walk: {
      cycleS: 0.95,
      root: { lift: [-0.05, 0.006, 0, 2], pitch: [0, 0.01, 0.2, 2] },
      gait: { stepM: 0.46, duty: 0.62, liftM: 0.09 },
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
      legs: planted,
      joints: {
        neck: { x: [-0.18], y: [0, 0.5, 0] },
        head: { x: [0.12], y: [0, 0.35, 0.05] },
        ear: { sidePhaseTurns: 0.23, y: [0, 0.45, 0.2, 3], z: [0.05] },
      },
    },
    alert: {
      cycleS: 1.6,
      legs: planted,
      joints: {
        neck: { x: [-0.3] },
        head: { x: [0.2] },
        ear: { y: [-0.25], z: [0.22, 0.03, 0, 2] },
        tail: { x: [0.9] },
      },
    },
    // Hind pair then fore pair, half a cycle apart. The body sinks onto each pair and rises between them.
    bound: {
      cycleS: 0.36,
      root: { lift: [-0.075, 0.06, 0.5, 2], pitch: [-0.02, 0.1, 0.2] },
      gait: { stepM: 0.4, duty: 0.25, liftM: 0.2 },
      legs: { fore: { phaseTurns: 0.5, sidePhaseTurns: 0.04 }, hind: { phaseTurns: 0, sidePhaseTurns: 0.04 } },
      joints: {
        neck: { x: [0.32, 0.12, 0.5] },
        head: { x: [-0.15, 0.05, 0.6] },
        ear: { z: [-0.5], y: [-0.4] },
        tail: { x: [1] },
      },
    },
    bedded: {
      cycleS: 4,
      root: { lift: [-0.471, 0.005, 0] },
      legs: { fore: { ...deerSquare.fore, restZM: -0.183 }, hind: { ...deerSquare.hind, restZM: 0.2 } },
      joints: {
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
    resting: { label: 'Bedded down', clip: 'bedded', movement: 'still', dwellS: [18, 36], next: { watching: 1 }, holdWhile: [{ daylight: false }, { rainAbove: 0.7 }] },
    alert: { label: 'Alert', clip: 'alert', movement: 'face', dwellS: [3, 5], next: { watching: 1 }, holdWhile: { threatWithinM: 40 } },
    fleeing: { label: 'Bounding away', clip: 'bound', movement: 'away', dwellS: [1.5, 2.5], next: { alert: 1 }, holdWhile: { threatWithinM: 30 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 18 }, cue: 'a walker within 18 m' },
    { to: 'alert', when: { threatWithinM: 40 }, from: ['grazing', 'walking', 'watching', 'resting'], cue: 'a walker within 40 m' },
    { to: 'resting', when: { daylight: false }, from: ['grazing', 'walking', 'watching'], cue: 'darkness' },
    { to: 'resting', when: { rainAbove: 0.7 }, from: ['grazing', 'walking', 'watching'], cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
