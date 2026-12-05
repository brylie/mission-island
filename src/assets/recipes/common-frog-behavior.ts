import { deerStand, smallBound, type AnimalBehavior } from './animal-motion.ts'

// A sitting frog rests on its folded hind legs, so only the fore feet are planted. The thigh lies
// forward and out beside the body, and the shin folds back along it.
const propped = { fore: { phaseTurns: 0, sidePhaseTurns: 0 } } as const
// A dry day: the frog stays tucked away until dark or rain.
const dryDay = { daylight: true, rainBelow: 0.3 } as const
const folded = { hindUpper: { x: [-1.9], z: [0.5] }, hindLower: { x: [2.6] } } as const

// Common frog clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// A frog's skin must stay damp, so it is out at night or in rain and tucked away on a dry day.
export const commonFrogBehavior = {
  start: 'sitting',
  rangeM: 3,
  turnRadPerS: 5,
  blendS: 0.2,
  active: 'Night, and by day in rain',
  habitats: ['wet'],
  clips: {
    // Propped on straight fore legs, hind legs folded, head up.
    sit: {
      cycleS: 3,
      root: { pitch: [-0.4], lift: [-0.01] },
      legs: propped,
      joints: { head: { x: [0.15, 0.02, 0, 2] }, ...folded },
    },
    crawl: {
      cycleS: 0.9,
      root: { pitch: [-0.15], lift: [-0.004] },
      gait: { stepM: 0.018, duty: 0.65, liftM: 0.005 },
      legs: deerStand,
      joints: { head: { x: [0.05] } },
    },
    hop: {
      cycleS: 0.5,
      root: { lift: [-0.005, 0.004, 0.5, 2], pitch: [-0.1, 0.1, 0.2] },
      gait: { stepM: 0.04, duty: 0.25, liftM: 0.014 },
      legs: smallBound,
      joints: { head: { x: [0.1] } },
    },
    leap: {
      cycleS: 0.36,
      root: { lift: [-0.005, 0.004, 0.5, 2], pitch: [-0.1, 0.12, 0.2] },
      gait: { stepM: 0.045, duty: 0.25, liftM: 0.018 },
      legs: smallBound,
      joints: { head: { x: [0.1] } },
    },
    // Pressed flat and still, relying on its colour.
    crouch: {
      cycleS: 4,
      root: { lift: [-0.014, 0.0005, 0] },
      legs: propped,
      joints: { head: { x: [0.05] }, ...folded },
    },
  },
  states: {
    sitting: { label: 'Sitting', clip: 'sit', movement: 'still', dwellS: [5, 14], next: { crawling: 2, hopping: 2 } },
    crawling: { label: 'Crawling', clip: 'crawl', movement: 'wander', dwellS: [2, 5], next: { sitting: 3, hopping: 1 } },
    hopping: { label: 'Hopping', clip: 'hop', movement: 'wander', dwellS: [1, 2.5], next: { sitting: 3, crawling: 1 } },
    hiding: { label: 'Tucked away in the damp', clip: 'crouch', movement: 'still', dwellS: [20, 40], next: { sitting: 1 }, holdWhile: dryDay },
    alert: { label: 'Frozen', clip: 'crouch', movement: 'still', dwellS: [3, 6], next: { sitting: 1 }, holdWhile: { threatWithinM: 5 } },
    fleeing: { label: 'Leaping away', clip: 'leap', movement: 'away', dwellS: [1, 2], next: { alert: 1 }, holdWhile: { threatWithinM: 3 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 1.5 }, cue: 'a walker within 1.5 m' },
    { to: 'alert', when: { threatWithinM: 5 }, from: ['sitting', 'crawling', 'hopping'], cue: 'a walker within 5 m' },
    { to: 'hiding', when: dryDay, from: ['sitting', 'crawling', 'hopping'], cue: 'a dry day' },
  ],
} as const satisfies AnimalBehavior
