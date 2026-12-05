import { deerSquare, foxTrot, type AnimalBehavior } from './animal-motion.ts'

const everyday = ['foraging', 'scurrying', 'nibbling', 'resting'] as const

// Bank vole clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// A vole runs with diagonal feet together, in short rushes between stops under cover.
export const bankVoleBehavior = {
  start: 'foraging',
  rangeM: 4,
  turnRadPerS: 9,
  blendS: 0.15,
  active: 'Day and night',
  habitats: ['bracken', 'birch', 'edge', 'pinewood'],
  clips: {
    // Nose down and working, whiskers going.
    sniff: {
      cycleS: 0.5,
      root: { pitch: [0.12, 0.03, 0], lift: [-0.004] },
      legs: deerSquare,
      joints: { head: { x: [0.25, 0.08, 0, 2], y: [0, 0.25, 0.1] }, tailBase: { x: [-0.3] }, tailTip: { x: [-0.2], y: [0.2] } },
    },
    scurry: {
      cycleS: 0.1,
      root: { lift: [-0.005, 0.0006, 0, 2] },
      gait: { stepM: 0.022, duty: 0.5, liftM: 0.004 },
      legs: foxTrot,
      joints: { head: { x: [-0.05] }, tailBase: { x: [0.05], y: [0, 0.12, 0] }, tailTip: { y: [0, 0.2, -0.2] } },
    },
    // Flat out for cover.
    dash: {
      cycleS: 0.06,
      root: { lift: [-0.0055, 0.0005, 0, 2] },
      gait: { stepM: 0.024, duty: 0.5, liftM: 0.004 },
      legs: foxTrot,
      joints: { head: { x: [-0.1] }, tailBase: { x: [0.15], y: [0, 0.1, 0] }, tailTip: { y: [0, 0.15, -0.2] } },
    },
    // Sitting back on its haunches to turn a seed over in its forepaws.
    sitUp: {
      cycleS: 0.4,
      root: { pitch: [-0.8, 0.02, 0], lift: [0.008] },
      legs: { hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.01 } },
      joints: {
        head: { x: [0.7, 0.05, 0, 2] },
        foreUpper: { x: [-0.3] },
        foreLower: { x: [-1.4, 0.08, 0.2, 2] },
        tailBase: { x: [0.75] },
        tailTip: { x: [0.05], y: [0.3] },
      },
    },
    // Pressed down and stock still.
    freeze: {
      cycleS: 3,
      root: { lift: [-0.0075, 0.0002, 0] },
      legs: deerSquare,
      joints: { head: { x: [-0.05] }, tailBase: { x: [-0.05] } },
    },
    // Hunched into a ball, breathing fast.
    huddle: {
      cycleS: 0.8,
      root: { lift: [-0.007, 0.0004, 0], pitch: [0.08] },
      legs: deerSquare,
      joints: { head: { x: [0.45] }, tailBase: { y: [0.9] }, tailTip: { y: [1.0] } },
    },
  },
  states: {
    foraging: { label: 'Nosing through the litter', clip: 'sniff', movement: 'still', dwellS: [1.5, 4], next: { scurrying: 5, nibbling: 3, resting: 1 } },
    scurrying: { label: 'Scurrying', clip: 'scurry', movement: 'wander', dwellS: [0.8, 2.5], next: { foraging: 4, nibbling: 2, resting: 1 } },
    nibbling: { label: 'Sitting up to eat', clip: 'sitUp', movement: 'still', dwellS: [3, 8], next: { foraging: 3, scurrying: 2 } },
    resting: { label: 'Huddled', clip: 'huddle', movement: 'still', dwellS: [5, 12], next: { foraging: 2, scurrying: 1 } },
    sheltering: { label: 'Huddled out of the rain', clip: 'huddle', movement: 'still', dwellS: [20, 40], next: { foraging: 1 }, holdWhile: { rainAbove: 0.7 } },
    alert: { label: 'Frozen', clip: 'freeze', movement: 'still', dwellS: [2, 5], next: { foraging: 1 }, holdWhile: { threatWithinM: 5 } },
    fleeing: { label: 'Bolting', clip: 'dash', movement: 'away', dwellS: [1, 2], next: { alert: 1 }, holdWhile: { threatWithinM: 4 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 2 }, cue: 'a walker within 2 m' },
    { to: 'alert', when: { threatWithinM: 5 }, from: [...everyday, 'sheltering'], cue: 'a walker within 5 m' },
    { to: 'sheltering', when: { rainAbove: 0.7 }, from: everyday, cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
