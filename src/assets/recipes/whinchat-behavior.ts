import type { AnimalBehavior } from './animal-motion.ts'

// Folded, the wing lies along the flank with its trailing edge down.
const wingFolded = { y: [1.45], z: [0.08], x: [-1.35] } as const
const feetTogether = { leg: { phaseTurns: 0, sidePhaseTurns: 0 } } as const
const everyday = ['perched', 'hopping', 'feeding', 'sallying'] as const

// Whinchat clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// It watches from a perch, drops or darts out for an insect, and goes back to watching.
export const whinchatBehavior = {
  start: 'perched',
  rangeM: 8,
  turnRadPerS: 8,
  blendS: 0.15,
  active: 'Daytime',
  habitats: ['bracken', 'heath'],
  clips: {
    // Upright on its perch, flicking its wings and tail.
    perch: {
      cycleS: 1.2,
      root: { pitch: [-0.5], lift: [-0.001] },
      legs: feetTogether,
      joints: {
        head: { x: [0.45], y: [0, 0.5, 0, 2] },
        wing: { y: [1.42, 0.05, 0, 3], z: [0.08], x: [-1.35] },
        tail: { x: [-0.1, 0.25, 0, 3] },
      },
    },
    hop: {
      cycleS: 0.28,
      root: { lift: [-0.006, 0.005, 0.25], pitch: [-0.15, 0.08, 0.3] },
      gait: { stepM: 0.024, duty: 0.35, liftM: 0.01 },
      legs: feetTogether,
      joints: { wing: wingFolded, tail: { x: [0.15, 0.15, 0.4] } },
    },
    // Head down to take an insect from the ground.
    peck: {
      cycleS: 0.7,
      root: { pitch: [0.35, 0.25, 0], lift: [-0.003] },
      legs: feetTogether,
      joints: { head: { x: [0.2, 0.2, 0.05] }, wing: wingFolded, tail: { x: [0.25, 0.1, 0.5] } },
    },
    flit: {
      cycleS: 0.09,
      speedMps: 5,
      root: { lift: [0.25, 0.03, 0.3], pitch: [-0.1] },
      joints: {
        wing: { z: [-0.1, 0.95, 0], y: [0.05, 0.2, 0.25] },
        tail: { x: [0.1] },
        legUpper: { x: [-1.0] },
        legLower: { x: [2.0] },
      },
    },
    // Stretched tall, tail flicking fast: the scolding posture.
    scold: {
      cycleS: 0.6,
      root: { pitch: [-0.65], lift: [-0.002] },
      legs: feetTogether,
      joints: {
        head: { x: [0.55], y: [0, 0.3, 0, 2] },
        wing: { y: [1.35, 0.1, 0, 3], z: [0.02], x: [-1.3] },
        tail: { x: [-0.2, 0.35, 0, 3] },
      },
    },
    roost: {
      cycleS: 4,
      root: { lift: [-0.014, 0.0005, 0], pitch: [-0.1] },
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
    perched: { label: 'Watching, upright', clip: 'perch', movement: 'still', dwellS: [3, 8], next: { sallying: 4, feeding: 2, hopping: 1 } },
    hopping: { label: 'Hopping', clip: 'hop', movement: 'wander', dwellS: [0.8, 2], next: { feeding: 3, perched: 2 } },
    feeding: { label: 'Taking an insect', clip: 'peck', movement: 'still', dwellS: [1, 2.5], next: { perched: 2, hopping: 2, sallying: 2 } },
    sallying: { label: 'Darting out after an insect', clip: 'flit', movement: 'wander', dwellS: [0.8, 1.8], next: { perched: 4, feeding: 1 } },
    roosting: { label: 'Roosting', clip: 'roost', movement: 'still', dwellS: [20, 40], next: { perched: 1 }, holdWhile: [{ daylight: false }, { rainAbove: 0.7 }] },
    alert: { label: 'Scolding, tail flicking', clip: 'scold', movement: 'face', dwellS: [2, 4], next: { perched: 1 }, holdWhile: { threatWithinM: 12 } },
    fleeing: { label: 'Flying off', clip: 'flit', movement: 'away', dwellS: [1.2, 2.2], next: { alert: 1 }, holdWhile: { threatWithinM: 9 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 6 }, cue: 'a walker within 6 m' },
    { to: 'alert', when: { threatWithinM: 12 }, from: [...everyday, 'roosting'], cue: 'a walker within 12 m' },
    { to: 'roosting', when: { daylight: false }, from: everyday, cue: 'darkness' },
    { to: 'roosting', when: { rainAbove: 0.7 }, from: everyday, cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
