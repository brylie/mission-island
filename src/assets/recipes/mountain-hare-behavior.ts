import { smallBound, type AnimalBehavior } from './animal-motion.ts'

// Mountain hare clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// State names match the Juniper Hollow simulation's hare behaviours, which pose the same model.
export const mountainHareBehavior = {
  start: 'grazing',
  stopped: 'grazing',
  rangeM: 10,
  turnRadPerS: 3.5,
  blendS: 0.25,
  active: 'Dusk to dawn',
  habitats: ['heath', 'ridge', 'edge'],
  clips: {
    graze: {
      cycleS: 1.2,
      root: { pitch: [0.2, 0.02, 0], lift: [-0.042] },
      legs: { fore: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.02 }, hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.03 } },
      joints: {
        head: { x: [0.55, 0.06, 0, 3] },
        ear: { x: [-0.9], z: [-0.12, 0.08, 0.2] },
      },
    },
    hop: {
      cycleS: 0.5,
      root: { lift: [-0.032, 0.015, 0.5, 2], pitch: [0, 0.06, 0.2] },
      gait: { stepM: 0.12, duty: 0.35, liftM: 0.04 },
      legs: smallBound,
      joints: {
        head: { x: [0.05, 0.05, 0.4] },
        ear: { x: [-0.25, 0.08, 0.5], z: [-0.1] },
      },
    },
    sprint: {
      cycleS: 0.26,
      root: { lift: [-0.06, 0.022, 0.5, 2], pitch: [0, 0.1, 0.2] },
      gait: { stepM: 0.18, duty: 0.25, liftM: 0.07 },
      legs: smallBound,
      joints: {
        head: { x: [0.1] },
        ear: { x: [-1.25], z: [-0.04] },
      },
    },
    // Pressed into its form, ears flat along the back.
    crouch: {
      cycleS: 2.2,
      root: { lift: [-0.075, 0.003, 0], pitch: [0.04] },
      joints: {
        head: { x: [0.1] },
        ear: { x: [-1.5], z: [-0.03] },
        foreUpper: { x: [-1.35] },
        foreLower: { x: [1.5] },
        hindUpper: { x: [-1.2] },
        hindLower: { x: [1.25] },
      },
    },
    sitUp: {
      cycleS: 2.4,
      root: { pitch: [-0.75], lift: [0.03] },
      legs: { hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.05 } },
      joints: {
        head: { x: [0.7], y: [0, 0.3, 0] },
        ear: { x: [0.1], y: [0, 0.3, 0.2, 2], z: [0.12] },
        foreUpper: { x: [0.45] },
        foreLower: { x: [-0.5] },
      },
    },
  },
  states: {
    grazing: { label: 'Grazing', clip: 'graze', movement: 'still', dwellS: [5, 12], next: { wandering: 3, watching: 2 } },
    wandering: { label: 'Hopping', clip: 'hop', movement: 'wander', dwellS: [2, 5], next: { grazing: 3, watching: 1 } },
    watching: { label: 'Sitting up', clip: 'sitUp', movement: 'still', dwellS: [2, 5], next: { grazing: 2, wandering: 1 } },
    sheltering: { label: 'Crouched in its form', clip: 'crouch', movement: 'still', dwellS: [12, 25], next: { watching: 1 }, holdWhile: { rainAbove: 0.7 } },
    alert: { label: 'Alert', clip: 'sitUp', movement: 'face', dwellS: [2, 4], next: { grazing: 1 }, holdWhile: { threatWithinM: 20 } },
    fleeing: { label: 'Sprinting away', clip: 'sprint', movement: 'away', dwellS: [1.5, 2.5], next: { sheltering: 2, alert: 1 }, holdWhile: { threatWithinM: 14 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 8 }, cue: 'a walker within 8 m' },
    { to: 'alert', when: { threatWithinM: 20 }, from: ['grazing', 'wandering', 'watching'], cue: 'a walker within 20 m' },
    { to: 'sheltering', when: { rainAbove: 0.7 }, from: ['grazing', 'wandering', 'watching'], cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
