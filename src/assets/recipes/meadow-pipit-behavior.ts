import { birdStand, type AnimalBehavior } from './animal-motion.ts'

// Folded, the wing lies along the flank with its trailing edge down.
const wingFolded = { y: [1.45], z: [0.08], x: [-1.35] } as const
const everyday = ['foraging', 'walking', 'looking', 'flitting'] as const

// Meadow pipit clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// A pipit walks and runs, one foot after the other. It does not hop as a tit does.
export const meadowPipitBehavior = {
  start: 'foraging',
  rangeM: 8,
  turnRadPerS: 7,
  blendS: 0.15,
  active: 'Daytime',
  habitats: ['ridge', 'heath'],
  clips: {
    peck: {
      cycleS: 0.7,
      root: { pitch: [0.3, 0.2, 0], lift: [-0.004] },
      legs: birdStand,
      joints: {
        head: { x: [0.2, 0.2, 0.05] },
        wing: wingFolded,
        tail: { x: [0.25, 0.1, 0.5] },
      },
    },
    // A brisk walk with the head nodding and the tail pumping.
    walk: {
      cycleS: 0.24,
      root: { lift: [-0.004, 0.001, 0, 2], pitch: [0.05] },
      gait: { stepM: 0.035, duty: 0.6, liftM: 0.009 },
      legs: birdStand,
      joints: {
        head: { x: [0, 0.1, 0.1, 2] },
        wing: wingFolded,
        tail: { x: [0.05, 0.14, 0.3, 2] },
      },
    },
    // Stretched up to look over the heather.
    stand: {
      cycleS: 1.8,
      root: { pitch: [-0.4], lift: [-0.001] },
      legs: birdStand,
      joints: {
        head: { x: [0.35], y: [0, 0.6, 0, 2] },
        wing: wingFolded,
        tail: { x: [-0.05, 0.1, 0, 3] },
      },
    },
    flit: {
      cycleS: 0.1,
      speedMps: 5,
      root: { lift: [0.25, 0.03, 0.3], pitch: [-0.08] },
      joints: {
        wing: { z: [-0.1, 0.95, 0], y: [0.05, 0.2, 0.25] },
        tail: { x: [0.05] },
        legUpper: { x: [-1.0] },
        legLower: { x: [2.0] },
      },
    },
    // Crouched in the grass for the night.
    roost: {
      cycleS: 4,
      root: { lift: [-0.02, 0.0005, 0], pitch: [-0.05] },
      joints: {
        head: { x: [0.3], y: [1.2] },
        wing: wingFolded,
        legUpper: { x: [-1.0] },
        legLower: { x: [2.0] },
        tail: { x: [0.1] },
      },
    },
  },
  states: {
    foraging: { label: 'Picking for insects', clip: 'peck', movement: 'still', dwellS: [1.5, 4], next: { walking: 5, looking: 2, flitting: 1 } },
    walking: { label: 'Walking', clip: 'walk', movement: 'wander', dwellS: [1.5, 4], next: { foraging: 4, looking: 1, flitting: 1 } },
    looking: { label: 'Looking about', clip: 'stand', movement: 'still', dwellS: [1.5, 3.5], next: { walking: 2, foraging: 2, flitting: 1 } },
    flitting: { label: 'Flying low', clip: 'flit', movement: 'wander', dwellS: [1, 2], next: { looking: 2, foraging: 1 } },
    roosting: { label: 'Roosting', clip: 'roost', movement: 'still', dwellS: [20, 40], next: { looking: 1 }, holdWhile: [{ daylight: false }, { rainAbove: 0.7 }] },
    alert: { label: 'Alert', clip: 'stand', movement: 'face', dwellS: [1.5, 3], next: { walking: 1 }, holdWhile: { threatWithinM: 10 } },
    fleeing: { label: 'Flying up and away', clip: 'flit', movement: 'away', dwellS: [1.5, 2.5], next: { alert: 1 }, holdWhile: { threatWithinM: 8 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 4 }, cue: 'a walker within 4 m' },
    { to: 'alert', when: { threatWithinM: 10 }, from: everyday, cue: 'a walker within 10 m' },
    { to: 'roosting', when: { daylight: false }, from: everyday, cue: 'darkness' },
    { to: 'roosting', when: { rainAbove: 0.7 }, from: everyday, cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
