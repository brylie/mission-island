import { deerStand, foxTrot, type AnimalBehavior } from './animal-motion.ts'

// Red fox clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// 'patrolling', 'chasing' and 'watching' match the Juniper Hollow simulation's fox behaviours.
export const redFoxBehavior = {
  start: 'patrolling',
  // A stopped fox stands and watches. Its only still state is curled up asleep.
  stopped: 'watching',
  rangeM: 18,
  turnRadPerS: 2.2,
  blendS: 0.35,
  active: 'Dawn and dusk',
  habitats: ['edge', 'bracken', 'heath', 'pinewood'],
  clips: {
    trot: {
      cycleS: 0.5,
      root: { lift: [-0.032, 0.006, 0, 2] },
      gait: { stepM: 0.26, duty: 0.5, liftM: 0.06 },
      legs: foxTrot,
      joints: {
        neck: { x: [0.25, 0.03, 0, 2] },
        chest: { y: [0, 0.041] },
        rump: { y: [0, 0.044, 0.5] },
        head: { x: [0.05] },
        tailBase: { x: [-0.35, 0.05, 0, 2], y: [0, 0.12, 0] },
        tailTip: { x: [0.15], y: [0, 0.18, 0.15] },
      },
    },
    sniff: {
      cycleS: 0.9,
      root: { lift: [-0.034], pitch: [0.097] },
      gait: { stepM: 0.16, duty: 0.65, liftM: 0.04 },
      legs: deerStand,
      joints: {
        neck: { x: [1.75, 0.086, 0, 2], y: [0, 0.25, 0, 0.5] },
        head: { x: [-0.425, 0.085, 0.2, 4] },
        tailBase: { x: [-0.5] },
        tailTip: { x: [0.2] },
      },
    },
    run: {
      cycleS: 0.3,
      root: { lift: [-0.048, 0.03, 0.5, 2], pitch: [0, 0.06, 0.2] },
      gait: { stepM: 0.26, duty: 0.3, liftM: 0.1 },
      legs: { fore: { phaseTurns: 0.5, sidePhaseTurns: 0.06 }, hind: { phaseTurns: 0, sidePhaseTurns: 0.06 } },
      joints: {
        neck: { x: [0.45] },
        head: { x: [-0.2] },
        ear: { x: [-0.5] },
        tailBase: { x: [-0.05, 0.1, 0.5] },
        tailTip: { x: [0, 0.1, 0.3] },
      },
    },
    stand: {
      cycleS: 4,
      legs: { fore: { phaseTurns: 0, sidePhaseTurns: 0 }, hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: -0.03 } },
      root: { lift: [-0.01] },
      joints: {
        neck: { x: [-0.1], y: [0, 0.35, 0] },
        head: { x: [0.15], y: [0, 0.3, 0.08] },
        ear: { y: [0, 0.25, 0.3, 3], z: [-0.16, 0.063, 0.14, 2], sidePhaseTurns: 0.22 },
        tailBase: { x: [-0.6, 0.03, 0] },
        tailTip: { x: [0.2] },
      },
    },
    curled: {
      restEyes: 1,
      cycleS: 4,
      root: { lift: [-0.238, 0.004, 0] },
      legs: { fore: { phaseTurns: 0, sidePhaseTurns: 0, restZM: -0.089 }, hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.102 } },
      joints: {
        chest: { y: [0.84] },
        rump: { y: [-0.75] },
        neck: { x: [0.51, 0.012, 0.1], y: [0.94] },
        head: { x: [0.52], y: [0.68] },
        ear: { x: [-0.36], z: [-0.17, 0.024] },
        tailBase: { x: [-0.362], y: [-1.21] },
        tailTip: { x: [0.28], y: [-1.08] },
      },
    },
  },
  states: {
    patrolling: { label: 'Trotting its rounds', clip: 'trot', movement: 'wander', dwellS: [5, 11], next: { foraging: 3, watching: 2, resting: 1 } },
    foraging: { label: 'Nosing for voles', clip: 'sniff', movement: 'wander', dwellS: [4, 9], next: { patrolling: 2, watching: 1 } },
    watching: { label: 'Watching', clip: 'stand', movement: 'face', dwellS: [3, 6], next: { patrolling: 2, foraging: 1 }, holdWhile: { threatWithinM: 30 } },
    chasing: { label: 'Chasing', clip: 'run', movement: 'wander', dwellS: [2, 4], next: { watching: 1 } },
    resting: { label: 'Curled up', clip: 'curled', movement: 'still', dwellS: [15, 30], next: { watching: 1 }, holdWhile: { rainAbove: 0.7 } },
    fleeing: { label: 'Slipping away', clip: 'run', movement: 'away', dwellS: [2, 3], next: { watching: 1 }, holdWhile: { threatWithinM: 18 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 12 }, cue: 'a walker within 12 m' },
    { to: 'watching', when: { threatWithinM: 30 }, from: ['patrolling', 'foraging', 'resting'], cue: 'a walker within 30 m' },
    // Not from watching: a fox that a walker has roused stays up, or the two reactions would trade it back and forth.
    { to: 'resting', when: { rainAbove: 0.7 }, from: ['patrolling', 'foraging'], cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
