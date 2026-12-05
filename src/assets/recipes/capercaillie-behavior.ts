import { birdStand, type AnimalBehavior } from './animal-motion.ts'

// Capercaillie clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// Folded, the wing lies along the flank with its trailing edge down, not flat like a shelf.
const wingFolded = { y: [1.42], z: [-0.05], x: [-1.2] } as const
// The capercaillie's tail is three feathers a side, so it can close to a wedge or open to a fan.
const tailLow = { tail: { x: [-0.12] }, tailInner: { y: [-0.03] }, tailMid: { y: [-0.1] }, tailOuter: { y: [-0.17] } } as const
const tailCocked = { tail: { x: [0.15] }, tailInner: { y: [-0.03] }, tailMid: { y: [-0.12] }, tailOuter: { y: [-0.2] } } as const
const tailFlying = { tail: { x: [0.05] }, tailInner: { y: [-0.1] }, tailMid: { y: [-0.32] }, tailOuter: { y: [-0.55] } } as const
const tailFanned = { tail: { x: [1.5, 0.03, 0] }, tailInner: { y: [-0.25] }, tailMid: { y: [-0.78] }, tailOuter: { y: [-1.3] } } as const

export const capercaillieBehavior = {
  start: 'foraging',
  rangeM: 9,
  turnRadPerS: 2.2,
  blendS: 0.35,
  active: 'Daytime; males display at dawn in spring',
  habitats: ['pinewood'],
  clips: {
    peck: {
      cycleS: 1.7,
      root: { pitch: [0.3, 0.22, 0], lift: [-0.035] },
      legs: birdStand,
      joints: {
        neck: { x: [0.55, 0.45, 0] },
        head: { x: [0.25, 0.2, 0.05] },
        wing: wingFolded,
        ...tailLow,
      },
    },
    walk: {
      cycleS: 0.8,
      root: { lift: [-0.022, 0.004, 0, 2], roll: [0, 0.035, 0.25] },
      gait: { stepM: 0.2, duty: 0.6, liftM: 0.05 },
      legs: birdStand,
      joints: {
        neck: { x: [0.05, 0.1, 0.1, 2] },
        head: { x: [0, 0.08, 0.6, 2] },
        wing: wingFolded,
        ...tailLow,
      },
    },
    display: {
      cycleS: 2.6,
      root: { pitch: [-0.32, 0.02, 0], lift: [-0.008] },
      gait: { stepM: 0.07, duty: 0.7, liftM: 0.03 },
      legs: birdStand,
      joints: {
        neck: { x: [-0.2, 0.05, 0.2, 2] },
        head: { x: [-0.3, 0.08, 0.5, 2] },
        wing: { y: [1.25], z: [-0.35, 0.04, 0, 2], x: [-0.95] },
        ...tailFanned,
      },
    },
    alert: {
      cycleS: 2.2,
      root: { pitch: [-0.25] },
      legs: birdStand,
      joints: {
        neck: { x: [-0.25], y: [0, 0.3, 0] },
        head: { x: [0.2], y: [0, 0.3, 0.1] },
        wing: wingFolded,
        ...tailCocked,
      },
    },
    flush: {
      cycleS: 0.24,
      speedMps: 9,
      root: { lift: [0.75, 0.04, 0.3], pitch: [-0.15] },
      joints: {
        neck: { x: [0.45] },
        head: { x: [-0.3] },
        wing: { z: [-0.1, 0.85, 0], y: [0.05, 0.25, 0.25] },
        ...tailFlying,
        legUpper: { x: [1.1] },
        legLower: { x: [0.4] },
      },
    },
    roost: {
      cycleS: 4.5,
      root: { lift: [-0.15, 0.004, 0], pitch: [-0.05] },
      joints: {
        neck: { x: [-0.5] },
        head: { x: [0.55, 0.02, 0] },
        wing: wingFolded,
        ...tailLow,
        legUpper: { x: [-1.2] },
        legLower: { x: [2.2] },
      },
    },
  },
  states: {
    foraging: { label: 'Foraging', clip: 'peck', movement: 'still', dwellS: [5, 11], next: { walking: 4, displaying: 1 } },
    walking: { label: 'Walking', clip: 'walk', movement: 'wander', dwellS: [3, 7], next: { foraging: 4, displaying: 1 } },
    displaying: { label: 'Displaying', clip: 'display', movement: 'wander', dwellS: [6, 12], next: { walking: 1, foraging: 1 } },
    roosting: { label: 'Roosting', clip: 'roost', movement: 'still', dwellS: [20, 40], next: { foraging: 1 }, holdWhile: [{ daylight: false }, { rainAbove: 0.7 }] },
    alert: { label: 'Alert', clip: 'alert', movement: 'face', dwellS: [3, 5], next: { walking: 1 }, holdWhile: { threatWithinM: 25 } },
    flushing: { label: 'Flushing', clip: 'flush', movement: 'away', dwellS: [2, 3], next: { alert: 1 }, holdWhile: { threatWithinM: 30 } },
  },
  reactions: [
    { to: 'flushing', when: { threatWithinM: 10 }, cue: 'a walker within 10 m' },
    { to: 'alert', when: { threatWithinM: 25 }, from: ['foraging', 'walking', 'displaying', 'roosting'], cue: 'a walker within 25 m' },
    { to: 'roosting', when: { daylight: false }, from: ['foraging', 'walking', 'displaying'], cue: 'darkness' },
    { to: 'roosting', when: { rainAbove: 0.7 }, from: ['foraging', 'walking', 'displaying'], cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
