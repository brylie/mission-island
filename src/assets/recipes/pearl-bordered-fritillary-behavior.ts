import type { AnimalBehavior } from './animal-motion.ts'

// It cannot fly until the sun has warmed it, so it is out only on bright, dry days.
const tooCold = [{ daylight: false }, { rainAbove: 0.2 }] as const
const everyday = ['basking', 'feeding', 'fluttering'] as const
const anything = [...everyday, 'alert', 'fleeing'] as const
// Warm enough to fly: daylight and no rain.
const warm = { daylight: true, rainBelow: 0.2 } as const

// Pearl-bordered fritillary clips, states and reactions for the animal kit (docs/craft/animal-kit.md).
// A wing angle of 0 is flat open; the wings meet above the back near 1.5.
export const pearlBorderedFritillaryBehavior = {
  start: 'basking',
  rangeM: 6,
  turnRadPerS: 6,
  blendS: 0.2,
  active: 'Sunny days',
  habitats: ['bracken', 'edge'],
  clips: {
    // Wings spread flat to the sun, opening and closing a little.
    bask: {
      cycleS: 3,
      joints: { wing: { z: [0.14, 0.12, 0] } },
    },
    // Wings half raised and pumping while it drinks.
    sip: {
      cycleS: 1.1,
      root: { pitch: [0.12] },
      joints: { wing: { z: [0.8, 0.35, 0] } },
    },
    // A few quick beats, then a glide on flat wings, low over the ground.
    flutter: {
      cycleS: 0.11,
      speedMps: 2,
      root: { lift: [0.1, 0.03, 0, 0.13], roll: [0, 0.18, 0, 0.21], pitch: [-0.15] },
      joints: { wing: { z: [0.25, 0.95, 0] } },
    },
    // Wings shut above the back, showing the pearls.
    shut: {
      cycleS: 4,
      joints: { wing: { z: [1.47, 0.01, 0] } },
    },
  },
  states: {
    basking: { label: 'Basking with wings open', clip: 'bask', movement: 'still', dwellS: [5, 12], next: { fluttering: 4, feeding: 2 } },
    feeding: { label: 'Drinking nectar', clip: 'sip', movement: 'still', dwellS: [3, 7], next: { fluttering: 3, basking: 1 } },
    fluttering: { label: 'Flying low', clip: 'flutter', movement: 'wander', dwellS: [2, 5], next: { basking: 3, feeding: 2 } },
    roosting: { label: 'Roosting with wings shut', clip: 'shut', movement: 'still', dwellS: [20, 40], next: { basking: 1 }, holdWhile: tooCold },
    alert: { label: 'Wings snapped shut', clip: 'shut', movement: 'still', dwellS: [2, 4], next: { basking: 1 }, holdWhile: { threatWithinM: 3 } },
    fleeing: { label: 'Up and away', clip: 'flutter', movement: 'away', dwellS: [2, 3], next: { alert: 1 }, holdWhile: { threatWithinM: 3 } },
  },
  reactions: [
    // Too cold to fly, a butterfly stays where it is whoever comes near, and one caught out by dusk or rain settles.
    { to: 'fleeing', when: { threatWithinM: 1.5, ...warm }, from: anything, cue: 'a walker within 1.5 m' },
    { to: 'alert', when: { threatWithinM: 3, ...warm }, from: everyday, cue: 'a walker within 3 m' },
    { to: 'roosting', when: { daylight: false }, from: anything, cue: 'darkness' },
    { to: 'roosting', when: { rainAbove: 0.2 }, from: anything, cue: 'cloud and rain' },
  ],
} as const satisfies AnimalBehavior
