import type { AnimalBehavior } from './animal-motion.ts'

// Upright, the feet stand under the body rather than under the hip's place on the level bird.
const standing = { leg: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.07 } } as const
// The arm lies back along the flank and the hand doubles under it.
const wingsFolded = { wing: { y: [1.4], z: [0.1], x: [-1.3] }, wingTip: { z: [3.1] } } as const
const legsTucked = { legUpper: { x: [-1.0] }, legLower: { x: [1.8] } } as const
const everyday = ['watching', 'peering', 'gliding'] as const

// Tawny owl clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// It hunts by sitting still and listening, then dropping onto what it hears.
export const tawnyOwlBehavior = {
  start: 'watching',
  rangeM: 20,
  turnRadPerS: 2.5,
  blendS: 0.4,
  active: 'Night',
  habitats: ['birch', 'pinewood', 'edge'],
  clips: {
    // Upright and still, the head turning slowly a long way round.
    perch: {
      cycleS: 7,
      root: { pitch: [-1.3], lift: [-0.005, 0.001, 0] },
      legs: standing,
      joints: { neck: { x: [1.3] }, head: { y: [0, 1.4, 0] }, tail: { x: [1.0] }, ...wingsFolded },
    },
    // Bobbing and weaving its head to place a sound.
    peer: {
      cycleS: 1.6,
      root: { pitch: [-1.25], lift: [-0.006, 0.003, 0, 2] },
      legs: standing,
      joints: { neck: { x: [1.25, 0.12, 0, 2] }, head: { y: [0, 0.3, 0.25], z: [0, 0.4, 0] }, tail: { x: [1.0] }, ...wingsFolded },
    },
    // Slow, deep beats on broad wings.
    glide: {
      cycleS: 0.9,
      speedMps: 6,
      root: { lift: [0.5, 0.025, 0.3], pitch: [-0.05, 0.03, 0.1] },
      joints: {
        neck: { x: [0.1] },
        wing: { z: [-0.05, 0.4, 0] },
        wingTip: { z: [0, 0.3, -0.18] },
        tail: { x: [0.05] },
        ...legsTucked,
      },
    },
    // Hunched against a trunk for the day, head sunk into the shoulders.
    roost: {
      cycleS: 5,
      root: { pitch: [-1.3], lift: [-0.012, 0.001, 0] },
      legs: standing,
      joints: { neck: { x: [1.45] }, tail: { x: [1.0] }, ...wingsFolded },
    },
    // Drawn up tall and thin, feathers sleeked, to pass for a broken branch.
    tall: {
      cycleS: 3,
      root: { pitch: [-1.4], lift: [-0.008] },
      legs: standing,
      joints: { neck: { x: [1.4] }, head: { y: [0, 0.15, 0] }, tail: { x: [1.15] }, wing: { y: [1.42], z: [0.04], x: [-1.3] }, wingTip: { z: [3.1] } },
    },
  },
  states: {
    watching: { label: 'Watching and listening', clip: 'perch', movement: 'still', dwellS: [6, 14], next: { peering: 3, gliding: 2 } },
    peering: { label: 'Bobbing its head to place a sound', clip: 'peer', movement: 'still', dwellS: [3, 6], next: { watching: 3, gliding: 2 } },
    gliding: { label: 'Flying low and silent', clip: 'glide', movement: 'wander', dwellS: [2, 4], next: { watching: 3, peering: 1 } },
    roosting: { label: 'Roosting through the day', clip: 'roost', movement: 'still', dwellS: [30, 60], next: { watching: 1 }, holdWhile: { daylight: true } },
    alert: { label: 'Drawn up tall and thin', clip: 'tall', movement: 'face', dwellS: [3, 6], next: { watching: 1 }, holdWhile: { threatWithinM: 18 } },
    fleeing: { label: 'Flying off', clip: 'glide', movement: 'away', dwellS: [2, 3], next: { alert: 1 }, holdWhile: { threatWithinM: 12 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 8 }, cue: 'a walker within 8 m' },
    // An owl at its day roost sits tight until a walker is almost under it.
    { to: 'alert', when: { threatWithinM: 18 }, from: everyday, cue: 'a walker within 18 m' },
    { to: 'roosting', when: { daylight: true }, from: everyday, cue: 'daylight' },
  ],
} as const satisfies AnimalBehavior
