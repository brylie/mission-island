import type { AnimalBehavior } from './animal-motion.ts'

// Folded, the wing lies along the flank with its trailing edge down.
const wingFolded = { y: [1.45], z: [0.08], x: [-1.35] } as const
const feetTogether = { leg: { phaseTurns: 0, sidePhaseTurns: 0 } } as const

// Crested tit clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// A small bird hops with both feet together; it does not walk.
export const crestedTitBehavior = {
  start: 'foraging',
  rangeM: 5,
  turnRadPerS: 8,
  blendS: 0.15,
  active: 'Daytime',
  habitats: ['pinewood'],
  clips: {
    peck: {
      cycleS: 0.6,
      root: { pitch: [0.45, 0.3, 0], lift: [-0.003] },
      legs: feetTogether,
      joints: {
        head: { x: [0.2, 0.2, 0.05] },
        wing: wingFolded,
        tail: { x: [0.3, 0.1, 0.5] },
        crest: { x: [0.1] },
      },
    },
    hop: {
      cycleS: 0.28,
      root: { lift: [-0.003, 0.005, 0.25], pitch: [-0.1, 0.08, 0.3] },
      gait: { stepM: 0.022, duty: 0.35, liftM: 0.01 },
      legs: feetTogether,
      joints: {
        wing: wingFolded,
        tail: { x: [0.2, 0.15, 0.4] },
      },
    },
    // Upright and looking about with quick turns of the head.
    perch: {
      cycleS: 1.6,
      root: { pitch: [-0.35], lift: [-0.001] },
      legs: feetTogether,
      joints: {
        head: { x: [0.3], y: [0, 0.6, 0, 2] },
        wing: wingFolded,
        tail: { x: [-0.1, 0.12, 0, 3] },
        crest: { x: [-0.1] },
      },
    },
    // Crest raised, the alarm posture.
    crestUp: {
      cycleS: 0.8,
      root: { pitch: [-0.5], lift: [0] },
      legs: feetTogether,
      joints: {
        head: { x: [0.4], y: [0, 0.4, 0, 3] },
        wing: { y: [1.35, 0.06, 0, 4], z: [-0.05], x: [-1.2] },
        tail: { x: [-0.3, 0.2, 0, 4] },
        crest: { x: [-0.8] },
      },
    },
    flit: {
      cycleS: 0.09,
      speedMps: 4,
      root: { lift: [0.25, 0.03, 0.3], pitch: [-0.1] },
      joints: {
        wing: { z: [-0.1, 0.95, 0], y: [0.05, 0.2, 0.25] },
        tail: { x: [0.1] },
        legUpper: { x: [-1.0] },
        legLower: { x: [2.0] },
      },
    },
    // Fluffed up and tucked down for the night.
    roost: {
      cycleS: 4,
      root: { lift: [-0.012, 0.0005, 0], pitch: [-0.1] },
      joints: {
        head: { x: [0.3], y: [1.2] },
        wing: wingFolded,
        legUpper: { x: [-1.0] },
        legLower: { x: [2.0] },
        tail: { x: [0.2] },
      },
    },
  },
  states: {
    foraging: { label: 'Picking over the ground', clip: 'peck', movement: 'still', dwellS: [2, 5], next: { hopping: 4, perched: 2, flitting: 1 } },
    hopping: { label: 'Hopping', clip: 'hop', movement: 'wander', dwellS: [1, 2.5], next: { foraging: 4, perched: 1, flitting: 1 } },
    perched: { label: 'Looking about', clip: 'perch', movement: 'still', dwellS: [1.5, 3.5], next: { foraging: 2, hopping: 1, flitting: 2 } },
    flitting: { label: 'Flitting', clip: 'flit', movement: 'wander', dwellS: [0.8, 1.6], next: { perched: 2, foraging: 1 } },
    roosting: { label: 'Roosting', clip: 'roost', movement: 'still', dwellS: [20, 40], next: { perched: 1 }, holdWhile: [{ daylight: false }, { rainAbove: 0.7 }] },
    alert: { label: 'Alert, crest up', clip: 'crestUp', movement: 'face', dwellS: [1.5, 3], next: { hopping: 1 }, holdWhile: { threatWithinM: 8 } },
    fleeing: { label: 'Flying off', clip: 'flit', movement: 'away', dwellS: [1, 2], next: { alert: 1 }, holdWhile: { threatWithinM: 6 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 3 }, cue: 'a walker within 3 m' },
    { to: 'alert', when: { threatWithinM: 8 }, from: ['foraging', 'hopping', 'perched', 'flitting', 'roosting'], cue: 'a walker within 8 m' },
    { to: 'roosting', when: { daylight: false }, from: ['foraging', 'hopping', 'perched', 'flitting'], cue: 'darkness' },
    { to: 'roosting', when: { rainAbove: 0.7 }, from: ['foraging', 'hopping', 'perched', 'flitting'], cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
