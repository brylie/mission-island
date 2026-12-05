import { deerStand, smallBound, type AnimalBehavior } from './animal-motion.ts'

// The tail trails low behind a walking otter, its tip just off the ground.
const tailLow = { tailBase: { x: [-0.3] }, tailMid: { x: [0.12] }, tailTip: { x: [0.18] } } as const

// Otter clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// The model is the otter on land only. Rain does not send it to shelter: an otter is wet already.
export const otterBehavior = {
  start: 'foraging',
  rangeM: 16,
  turnRadPerS: 3,
  blendS: 0.35,
  active: 'Dusk to dawn',
  habitats: ['wet', 'shore'],
  clips: {
    // Nose down, working along the bank.
    sniff: {
      cycleS: 0.9,
      root: { lift: [-0.02], pitch: [0.04] },
      gait: { stepM: 0.1, duty: 0.65, liftM: 0.025 },
      legs: deerStand,
      joints: {
        neck: { x: [0.55, 0.05, 0, 2], y: [0, 0.25, 0, 0.5] },
        head: { x: [0.2, 0.08, 0.2, 4] },
        ...tailLow,
      },
    },
    // A humping walk: the back rises and falls with each pair of steps.
    amble: {
      cycleS: 0.46,
      root: { lift: [-0.026, 0.005, 0, 2], pitch: [0, 0.02, 0.25, 2] },
      gait: { stepM: 0.15, duty: 0.62, liftM: 0.03 },
      legs: deerStand,
      joints: {
        neck: { x: [0.2, 0.04, 0, 2] },
        head: { x: [0.1] },
        tailBase: { x: [-0.3], y: [0, 0.1, 0] },
        tailMid: { x: [0.12], y: [0, 0.14, -0.15] },
        tailTip: { x: [0.18], y: [0, 0.18, -0.3] },
      },
    },
    // The loping bound an otter uses to cover ground, feet landing in pairs. The kit's body is rigid, so the back does not arch.
    bound: {
      cycleS: 0.42,
      root: { lift: [-0.058, 0.02, 0.5, 2], pitch: [0, 0.07, 0.2] },
      gait: { stepM: 0.2, duty: 0.25, liftM: 0.04 },
      legs: smallBound,
      joints: {
        neck: { x: [0.15, 0.06, 0.5] },
        head: { x: [0.05] },
        tailBase: { x: [-0.15, 0.12, 0.6] },
        tailMid: { x: [0.1, 0.12, 0.45] },
        tailTip: { x: [0.1, 0.12, 0.3] },
      },
    },
    gallop: {
      cycleS: 0.32,
      root: { lift: [-0.058, 0.02, 0.5, 2], pitch: [0, 0.07, 0.2] },
      gait: { stepM: 0.2, duty: 0.25, liftM: 0.045 },
      legs: smallBound,
      joints: {
        neck: { x: [0.2, 0.06, 0.5] },
        head: { x: [0] },
        tailBase: { x: [-0.1, 0.12, 0.6] },
        tailMid: { x: [0.08, 0.12, 0.45] },
        tailTip: { x: [0.08, 0.12, 0.3] },
      },
    },
    // Up on its hind legs and the root of its tail to look and scent the air.
    upright: {
      cycleS: 2.6,
      root: { pitch: [-1.0], lift: [0.04] },
      legs: { hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.07 } },
      joints: {
        neck: { x: [0.5], y: [0, 0.3, 0] },
        head: { x: [0.45], y: [0, 0.25, 0.1] },
        foreUpper: { x: [0.5] },
        foreLower: { x: [-1.3] },
        tailBase: { x: [1.15] },
        tailMid: { x: [-0.05] },
        tailTip: { x: [-0.05] },
      },
    },
    // The body is one rigid piece, so it cannot curl: it lies flat with its head and tail hooked round.
    curled: {
      cycleS: 4.5,
      root: { lift: [-0.085, 0.003, 0] },
      joints: {
        neck: { x: [0.45], y: [1.1] },
        head: { x: [0.3], y: [0.7] },
        foreUpper: { x: [-1.2] },
        foreLower: { x: [2.4] },
        hindUpper: { x: [-1.3] },
        hindLower: { x: [2.4] },
        tailBase: { y: [1.2] },
        tailMid: { y: [1.0] },
        tailTip: { y: [0.8] },
      },
    },
  },
  states: {
    foraging: { label: 'Nosing along the bank', clip: 'sniff', movement: 'wander', dwellS: [4, 9], next: { ambling: 3, bounding: 1, watching: 1 } },
    ambling: { label: 'Ambling', clip: 'amble', movement: 'wander', dwellS: [3, 7], next: { foraging: 3, bounding: 2, watching: 1 } },
    bounding: { label: 'Bounding', clip: 'bound', movement: 'wander', dwellS: [2, 5], next: { ambling: 2, foraging: 2, watching: 1 } },
    watching: { label: 'Standing up to look', clip: 'upright', movement: 'still', dwellS: [2, 4], next: { ambling: 2, foraging: 2 } },
    resting: { label: 'Lying up', clip: 'curled', movement: 'still', dwellS: [20, 40], next: { watching: 1 }, holdWhile: { daylight: true } },
    alert: { label: 'Alert', clip: 'upright', movement: 'face', dwellS: [2, 4], next: { ambling: 1 }, holdWhile: { threatWithinM: 25 } },
    fleeing: { label: 'Galloping away', clip: 'gallop', movement: 'away', dwellS: [1.5, 2.5], next: { alert: 1 }, holdWhile: { threatWithinM: 18 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 10 }, cue: 'a walker within 10 m' },
    { to: 'alert', when: { threatWithinM: 25 }, from: ['foraging', 'ambling', 'bounding', 'watching'], cue: 'a walker within 25 m' },
    { to: 'resting', when: { daylight: true }, from: ['foraging', 'ambling', 'bounding', 'watching'], cue: 'daylight' },
  ],
} as const satisfies AnimalBehavior
