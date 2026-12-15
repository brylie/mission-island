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
      root: { pitch: [0.183, 0.011, 0], lift: [-0.034] },
      legs: { fore: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.032 }, hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.03 } },
      joints: {
        head: { x: [1.335, 0.04, 0, 3], y: [0, 0.094, 0.3] },
        ear: { x: [-1.75, 0.12, 0, 2], z: [-0.19, 0.11, 0.2], sidePhaseTurns: 0.26 },
      },
    },
    hop: {
      cycleS: 0.5,
      root: { lift: [0.003, 0.009, 0.39, 2], pitch: [0, 0.115, -0.39] },
      gait: { stepM: 0.12, duty: 0.35, liftM: 0.029 },
      legs: smallBound,
      joints: {
        head: { x: [0.05, 0.05, 0.4] },
        ear: { x: [-0.25, 0.08, 0.5], z: [-0.1] },
      },
    },
    sprint: {
      cycleS: 0.26,
      root: { lift: [0.017, 0.012, 0.51, 2], pitch: [0, 0.224, -0.36] },
      gait: { stepM: 0.18, duty: 0.25, liftM: 0.047 },
      legs: smallBound,
      joints: {
        head: { x: [0.04, 0.17, 0.14] },
        ear: { x: [-1.25], z: [-0.04] },
      },
    },
    // Pressed into its form, ears flat along the back.
    crouch: {
      cycleS: 2.2,
      root: { lift: [-0.067, 0.003, 0], pitch: [0.04] },
      legs: { fore: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.009 }, hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.028 } },
      joints: {
        head: { x: [0.1] },
        ear: { x: [-1.5], z: [-0.03] },
      },
    },
    sitUp: {
      cycleS: 2.4,
      root: { pitch: [-0.75], lift: [0.03] },
      legs: { hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.05 } },
      joints: {
        head: { x: [0.7], y: [0, 0.3, 0] },
        ear: { x: [0.55, 0.09, 0.4], y: [0, 0.3, 0.2, 2], z: [-0.17, 0.08], sidePhaseTurns: 0.41 },
        foreUpper: { x: [1.32] },
        foreLower: { x: [-1.2] },
        foreFoot: { x: [1.35] },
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
