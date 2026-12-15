// Gull calls and woodland song: short generated phrases with a recognizable shape and bounded variation.
export const birdRecipe = {
  owl: { seconds: 2.92, voice: [[0, 0.53, 439, 414], [1.32, 0.153, 473, 488], [1.58, 0.86, 508, 392]], harmonics: [1, 0.184, 0.061], breath: 0.085, vibrato: 11.6, bend: 0.019, jitter: 0.059, shape: 0.54 },
  night: { owlSeconds: 16.3, delay: 0.21, spread: 0.5, start: 17.95, dawn: 5.85, wind: 0.79, call: 0.54, away: 44, banks: 8.67, answer: 1.37, chirrup: 0.58, span: 21, high: 0.074, voice: 0.64, hush: 0.056, shift: 0.61, chance: 0.94 },
  kitten: { seconds: 0.63, turn: 0.165, fromHz: 532, highHz: 785, toHz: 497, harmonics: [1, 0.61, 0.63, 0.54, 0.134], breath: 0.031, wobbleHz: 9, wobbleDepth: 0.016, pitchJitter: 0.04 },
  jay: { seconds: 0.41, fromHz: 1960, toHz: 1030, harmonics: [1, 0.4, 0.39], breath: 0.62, wobbleHz: 86, wobbleDepth: 0.62, pitchJitter: 0.08 },
  bark: { spacing: 0.176, impacts: [0.09, 0.29, 0.442, 0.607, 0.797], pitchJitter: 0.057, irregular: 0.29, scrape: [540, 3250], tip: [0.0007, 0.0021], wood: [[316, 0.022, 0.31], [427, 0.011, 0.19], [1412, 0.005, 0.18]], tail: 0.34 },
  croak: { seconds: 0.42, fromHz: 196, toHz: 142, harmonics: [1, 0.65, 0.43, 0.21], breath: 0.13, wobbleHz: 24, wobbleDepth: 0.88, pitchJitter: 0.11 },
  bell: { seconds: 1.16, fromHz: 523, toHz: 522, harmonics: [1, 0.31, 0.05, 0.1], breath: 0.006 },

  // The throat opens, pinches, then breaks off in a shorter second syllable.
  kek: {
    notes: [2, 3],
    noteSeconds: 0.211,
    gapSeconds: [0.063, 0.132],
    skip: 0.19,
    fromHz: 914,
    crestHz: 1189,
    toHz: 625,
    onset: 0.174,
    variation: 0.073,
    harmonics: [1, 0.78, 0.26, 0.15],
    modulationHz: 75,
    modulationDepth: 0.61,
    breath: 0.54,
    pitchJitter: 0.11,
  },
  // A long, descending mew from a gliding gull.
  mew: { seconds: 0.62, fromHz: 1450, toHz: 820, harmonics: [1, 0.4, 0.18], vibratoHz: 7, vibratoDepth: 0.04, breath: 0.12, pitchJitter: 0.1 },
  // A little claw slip on the cap. Downstrokes follow the animation clock.
  flap: {
    length: 1.36,
    lift: 0.41,
    return: 0.23,
    tail: 0.38,
    variation: 0.095,
    touch: [0.021, 0.052],
    click: [0.002, 0.009],
    grain: [420, 2370],
    scuff: 0.55,
    plane: [143, 618],
    vane: [903, 2820],
    rustle: 0.16,
    drop: [0.078, 0.057],
    eddy: [0.046, 0.079],
    fold: 0.45,
    rasp: 32,
    depth: 0.27,
  },
  // A small songbird phrase of quick, high, sweeping notes.
  song: { notes: [4, 8], noteSeconds: [0.04, 0.12], gapSeconds: [0.02, 0.08], lowHz: 2600, highHz: 6200, harmonics: [1, 0.2], breath: 0.05 },
  attackSeconds: 0.008,
  releaseSeconds: 0.03,
} as const

export const birdLife = {
  harbor: {
    earshotMetres: 70,
    level: 0.22,
    flapLevel: 0.49,
    overlapS: 0.71,
    restingCallSlotSeconds: 9,
    restingCallChance: 0.22,
    takeoffCallChance: 0.45,
    landingCallChance: 0.37,
  },
  thermal: { earshotMetres: 160, level: 0.17, callSlotSeconds: 14, callChance: 0.3 },
  // Songbirds in the wooded regions during the day; they fall quiet in heavy rain.
  song: {
    earshotMetres: 60,
    level: 0.26,
    firstHour: 5.5,
    lastHour: 19.5,
    maxRain: 0.6,
    singersPerRegion: 2,
    spreadShare: 0.6,
    perchHeightMetres: 4,
    slotSeconds: 6,
    chance: 0.45,
  },
  quietAfter: 0.71,
  variants: 4,
} as const
