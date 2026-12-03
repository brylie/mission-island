import { deerStand, smallBound, type AnimalBehavior } from './animal-motion.ts'

// Pine marten clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// It is a night animal: by day it is curled up, and darkness is what gets it moving.
export const pineMartenBehavior = {
  start: 'foraging',
  rangeM: 14,
  turnRadPerS: 4,
  blendS: 0.3,
  active: 'Dusk and night',
  habitats: ['pinewood'],
  clips: {
    // Nose to the ground, working along a scent.
    sniff: {
      cycleS: 0.7,
      root: { lift: [-0.016], pitch: [0.05] },
      gait: { stepM: 0.08, duty: 0.65, liftM: 0.02 },
      legs: deerStand,
      joints: {
        neck: { x: [0.75, 0.05, 0, 2], y: [0, 0.3, 0, 0.5] },
        head: { x: [0.25, 0.08, 0.2, 4] },
        tailBase: { x: [-0.25, 0.04, 0] },
        tailTip: { x: [0.15] },
      },
    },
    // The marten's travelling gait: a bound, back arched, fore feet then hind feet.
    lope: {
      cycleS: 0.32,
      root: { lift: [-0.032, 0.014, 0.5, 2], pitch: [0, 0.1, 0.2] },
      gait: { stepM: 0.1, duty: 0.25, liftM: 0.03 },
      legs: smallBound,
      joints: {
        neck: { x: [0.1, 0.06, 0.5] },
        head: { x: [0.1] },
        tailBase: { x: [0.1, 0.15, 0.6] },
        tailTip: { x: [0.1, 0.2, 0.4] },
      },
    },
    dash: {
      cycleS: 0.22,
      root: { lift: [-0.028, 0.014, 0.5, 2], pitch: [0, 0.1, 0.2] },
      gait: { stepM: 0.1, duty: 0.25, liftM: 0.035 },
      legs: smallBound,
      joints: {
        neck: { x: [0.2, 0.06, 0.5] },
        head: { x: [0.05] },
        tailBase: { x: [0, 0.12, 0.6] },
        tailTip: { x: [0.05, 0.15, 0.4] },
      },
    },
    // Up on its hind legs to look over the blaeberry, bib showing.
    upright: {
      cycleS: 2.4,
      root: { pitch: [-1.05], lift: [0.03] },
      legs: { hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.05 } },
      joints: {
        neck: { x: [0.6], y: [0, 0.35, 0] },
        head: { x: [0.55], y: [0, 0.3, 0.1] },
        foreUpper: { x: [0.4] },
        foreLower: { x: [-1.2] },
        tailBase: { x: [1.25] },
        tailTip: { x: [-0.1] },
      },
    },
    // The body is one rigid piece, so it cannot curl: it lies flat with its head and tail tucked round.
    curled: {
      cycleS: 4,
      root: { lift: [-0.075, 0.003, 0] },
      joints: {
        neck: { x: [0.6], y: [1.2] },
        head: { x: [0.4], y: [0.7] },
        foreUpper: { x: [-1.2] },
        foreLower: { x: [2.4] },
        hindUpper: { x: [-1.3] },
        hindLower: { x: [2.4] },
        tailBase: { y: [1.8] },
        tailTip: { y: [1.4] },
      },
    },
  },
  states: {
    foraging: { label: 'Nosing along a scent', clip: 'sniff', movement: 'wander', dwellS: [4, 9], next: { loping: 3, watching: 1 } },
    loping: { label: 'Loping', clip: 'lope', movement: 'wander', dwellS: [3, 7], next: { foraging: 3, watching: 1 } },
    watching: { label: 'Standing up to look', clip: 'upright', movement: 'still', dwellS: [2, 4], next: { loping: 2, foraging: 2 } },
    resting: { label: 'Lying up', clip: 'curled', movement: 'still', dwellS: [20, 40], next: { watching: 1 }, holdWhile: [{ daylight: true }, { rainAbove: 0.7 }] },
    alert: { label: 'Alert', clip: 'upright', movement: 'face', dwellS: [2, 4], next: { loping: 1 }, holdWhile: { threatWithinM: 20 } },
    fleeing: { label: 'Dashing away', clip: 'dash', movement: 'away', dwellS: [1.5, 2.5], next: { alert: 1 }, holdWhile: { threatWithinM: 14 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 8 }, cue: 'a walker within 8 m' },
    { to: 'alert', when: { threatWithinM: 20 }, from: ['foraging', 'loping', 'watching'], cue: 'a walker within 20 m' },
    { to: 'resting', when: { daylight: true }, from: ['foraging', 'loping', 'watching'], cue: 'daylight' },
    { to: 'resting', when: { rainAbove: 0.7 }, from: ['foraging', 'loping', 'watching'], cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
