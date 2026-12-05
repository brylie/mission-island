import { deerSquare, foxTrot, type AnimalBehavior } from './animal-motion.ts'

// At rest the tail lies in a curve to one side.
const tailCurved = { tailBase: { y: [0.25] }, tailMid: { y: [0.4] }, tailTip: { y: [0.45] } } as const
// It is cold-blooded, so it is out only when it can warm up.
const tooCold = [{ daylight: false }, { rainAbove: 0.3 }] as const
const everyday = ['basking', 'creeping', 'darting', 'looking'] as const
const anything = [...everyday, 'alert', 'fleeing'] as const
// Warm enough to run: daylight and no more than light rain.
const warm = { daylight: true, rainBelow: 0.3 } as const

// Common lizard clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// A lizard moves in a trot, diagonal feet together, and its tail swings from side to side. The kit's body is rigid, so only the tail swings.
export const commonLizardBehavior = {
  start: 'basking',
  rangeM: 2.5,
  turnRadPerS: 9,
  blendS: 0.15,
  active: 'Warm, dry days',
  habitats: ['heath', 'ridge'],
  clips: {
    // Pressed flat to soak up the sun, hardly breathing.
    bask: {
      cycleS: 4,
      root: { lift: [-0.0045, 0.0002, 0] },
      legs: deerSquare,
      joints: { head: { x: [-0.1] }, ...tailCurved },
    },
    creep: {
      cycleS: 0.45,
      root: { lift: [-0.003] },
      gait: { stepM: 0.012, duty: 0.6, liftM: 0.003 },
      legs: foxTrot,
      joints: {
        head: { x: [-0.1], y: [0, 0.2, 0.5] },
        tailBase: { y: [0, 0.25, 0] },
        tailMid: { y: [0, 0.35, -0.15] },
        tailTip: { y: [0, 0.4, -0.3] },
      },
    },
    // A short sprint: the lizard moves in bursts and stops dead between them.
    dart: {
      cycleS: 0.1,
      root: { lift: [-0.002] },
      gait: { stepM: 0.022, duty: 0.5, liftM: 0.004 },
      legs: foxTrot,
      joints: {
        head: { x: [-0.15], y: [0, 0.15, 0.5] },
        tailBase: { y: [0, 0.3, 0] },
        tailMid: { y: [0, 0.4, -0.15] },
        tailTip: { y: [0, 0.45, -0.3] },
      },
    },
    // Chest up on straight fore legs, head turning.
    look: {
      cycleS: 2.4,
      root: { pitch: [-0.3], lift: [-0.001] },
      legs: deerSquare,
      joints: { head: { x: [-0.1], y: [0, 0.5, 0, 2] }, tailBase: { x: [0.3], y: [0.2] }, tailMid: { y: [0.3] }, tailTip: { y: [0.3] } },
    },
    // Tucked down out of the cold, tail wrapped close.
    tuck: {
      cycleS: 5,
      root: { lift: [-0.0055] },
      legs: deerSquare,
      joints: { head: { x: [0.1], y: [0.4] }, tailBase: { y: [0.6] }, tailMid: { y: [0.7] }, tailTip: { y: [0.5] } },
    },
  },
  states: {
    basking: { label: 'Basking', clip: 'bask', movement: 'still', dwellS: [6, 16], next: { creeping: 2, darting: 2, looking: 2 } },
    creeping: { label: 'Creeping', clip: 'creep', movement: 'wander', dwellS: [1.5, 4], next: { basking: 3, looking: 2, darting: 1 } },
    darting: { label: 'Darting', clip: 'dart', movement: 'wander', dwellS: [0.4, 1], next: { looking: 3, basking: 2 } },
    looking: { label: 'Head up, looking', clip: 'look', movement: 'still', dwellS: [1.5, 4], next: { basking: 2, creeping: 2, darting: 1 } },
    hiding: { label: 'Tucked away from the cold', clip: 'tuck', movement: 'still', dwellS: [20, 40], next: { looking: 1 }, holdWhile: tooCold },
    alert: { label: 'Frozen', clip: 'look', movement: 'still', dwellS: [2, 5], next: { basking: 1 }, holdWhile: { threatWithinM: 4 } },
    fleeing: { label: 'Gone in a flick', clip: 'dart', movement: 'away', dwellS: [0.8, 1.6], next: { alert: 1 }, holdWhile: { threatWithinM: 3 } },
  },
  reactions: [
    // A lizard tucked away cold is too slow to run, so it stays put.
    { to: 'fleeing', when: { threatWithinM: 2, ...warm }, from: anything, cue: 'a walker within 2 m' },
    { to: 'alert', when: { threatWithinM: 4, ...warm }, from: everyday, cue: 'a walker within 4 m' },
    { to: 'hiding', when: { daylight: false }, from: anything, cue: 'darkness' },
    { to: 'hiding', when: { rainAbove: 0.3 }, from: anything, cue: 'rain' },
  ],
} as const satisfies AnimalBehavior
