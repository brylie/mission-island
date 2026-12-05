import { smallBound, type AnimalBehavior } from './animal-motion.ts'

// Red squirrel clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
export const redSquirrelBehavior = {
  start: 'foraging',
  rangeM: 6,
  turnRadPerS: 5,
  blendS: 0.22,
  active: 'Morning and late afternoon',
  habitats: ['pinewood'],
  clips: {
    // Sitting up on its haunches with food in its forepaws, tail curled up the back.
    nibble: {
      cycleS: 0.5,
      root: { pitch: [-0.95, 0.02, 0], lift: [0.012] },
      legs: { hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.035 } },
      joints: {
        head: { x: [0.75, 0.05, 0, 2] },
        foreUpper: { x: [-0.2] },
        foreLower: { x: [-1.5, 0.08, 0.2, 2] },
        tailBase: { x: [3.0, 0.03, 0, 0.5] },
        tailTip: { x: [-1.0, 0.06, 0.3, 0.5] },
      },
    },
    scurry: {
      cycleS: 0.24,
      root: { lift: [-0.019, 0.011, 0.5, 2], pitch: [0, 0.05, 0.2] },
      gait: { stepM: 0.07, duty: 0.25, liftM: 0.02 },
      legs: smallBound,
      joints: {
        head: { x: [-0.1] },
        tailBase: { x: [0.25, 0.12, 0.6] },
        tailTip: { x: [0.2, 0.2, 0.4] },
      },
    },
    dash: {
      cycleS: 0.16,
      root: { lift: [-0.019, 0.011, 0.5, 2], pitch: [0, 0.06, 0.2] },
      gait: { stepM: 0.07, duty: 0.25, liftM: 0.025 },
      legs: smallBound,
      joints: {
        head: { x: [-0.15] },
        tailBase: { x: [0.05, 0.1, 0.6] },
        tailTip: { x: [0.05, 0.15, 0.4] },
      },
    },
    // Head down, forepaws scrabbling: burying a cone for winter.
    dig: {
      cycleS: 0.3,
      root: { pitch: [0.3, 0.03, 0], lift: [-0.022] },
      legs: { hind: { phaseTurns: 0, sidePhaseTurns: 0 } },
      joints: {
        head: { x: [0.4, 0.08, 0.1] },
        foreUpper: { x: [-0.5, 0.45, 0], sidePhaseTurns: 0.5 },
        foreLower: { x: [-0.3, 0.3, 0.2], sidePhaseTurns: 0.5 },
        tailBase: { x: [1.3, 0.05, 0, 0.5] },
        tailTip: { x: [-0.5, 0.1, 0.3, 0.5] },
      },
    },
    upright: {
      cycleS: 0.7,
      root: { pitch: [-1.15], lift: [0.02] },
      legs: { hind: { phaseTurns: 0, sidePhaseTurns: 0, restZM: 0.04 } },
      joints: {
        head: { x: [1.05] },
        foreUpper: { x: [0.5] },
        foreLower: { x: [-1.6] },
        tailBase: { x: [2.8] },
        tailTip: { x: [-0.3, 0.45, 0, 2] },
      },
    },
    curled: {
      cycleS: 3,
      root: { lift: [-0.03, 0.002, 0] },
      joints: {
        head: { x: [0.5] },
        foreUpper: { x: [-1.2] },
        foreLower: { x: [2.3] },
        hindUpper: { x: [-1.3] },
        hindLower: { x: [1.4] },
        tailBase: { x: [2.7] },
        tailTip: { x: [0.5] },
      },
    },
  },
  states: {
    foraging: { label: 'Nibbling a cone', clip: 'nibble', movement: 'still', dwellS: [4, 9], next: { scurrying: 4, caching: 2 } },
    scurrying: { label: 'Scurrying', clip: 'scurry', movement: 'wander', dwellS: [1, 3], next: { foraging: 3, caching: 1, watching: 1 } },
    caching: { label: 'Burying a cone', clip: 'dig', movement: 'still', dwellS: [2.5, 5], next: { scurrying: 2, watching: 1 } },
    watching: { label: 'Standing tall', clip: 'upright', movement: 'still', dwellS: [1.5, 3], next: { scurrying: 2, foraging: 1 } },
    resting: { label: 'Curled up', clip: 'curled', movement: 'still', dwellS: [15, 30], next: { watching: 1 }, holdWhile: [{ daylight: false }, { rainAbove: 0.7 }] },
    alert: { label: 'Alert, tail flicking', clip: 'upright', movement: 'face', dwellS: [2, 4], next: { scurrying: 1 }, holdWhile: { threatWithinM: 14 } },
    fleeing: { label: 'Dashing for cover', clip: 'dash', movement: 'away', dwellS: [1, 2], next: { alert: 1 }, holdWhile: { threatWithinM: 10 } },
  },
  reactions: [
    { to: 'fleeing', when: { threatWithinM: 6 }, cue: 'a walker within 6 m' },
    { to: 'alert', when: { threatWithinM: 14 }, from: ['foraging', 'scurrying', 'caching', 'watching', 'resting'], cue: 'a walker within 14 m' },
    { to: 'resting', when: { daylight: false }, from: ['foraging', 'scurrying', 'caching', 'watching'], cue: 'darkness' },
    { to: 'resting', when: { rainAbove: 0.7 }, from: ['foraging', 'scurrying', 'caching', 'watching'], cue: 'heavy rain' },
  ],
} as const satisfies AnimalBehavior
