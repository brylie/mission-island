// Gull calls and woodland song: short generated phrases with a recognizable shape and bounded variation.
export const birdRecipe = {
  kitten: { seconds: 0.63, turn: 0.165, fromHz: 532, highHz: 785, toHz: 497, harmonics: [1, 0.61, 0.63, 0.54, 0.134], breath: 0.031, wobbleHz: 9, wobbleDepth: 0.016, pitchJitter: 0.04 },
  jay: { seconds: 0.41, fromHz: 1960, toHz: 1030, harmonics: [1, 0.4, 0.39], breath: 0.62, wobbleHz: 86, wobbleDepth: 0.62, pitchJitter: 0.08 },
  bark: { seconds: 0.044, fromHz: 780, toHz: 370, harmonics: [1, 0.29, 0.22], breath: 0.37, spacing: 0.262, knocks: 4, pitchJitter: 0.12 },
  croak: { seconds: 0.42, fromHz: 196, toHz: 142, harmonics: [1, 0.65, 0.43, 0.21], breath: 0.13, wobbleHz: 24, wobbleDepth: 0.88, pitchJitter: 0.11 },
  bell: { seconds: 1.16, fromHz: 523, toHz: 522, harmonics: [1, 0.31, 0.05, 0.1], breath: 0.006 },

  // A harsh, falling "kek", repeated two to four times.
  kek: { notes: [2, 4], noteSeconds: 0.11, gapSeconds: 0.07, fromHz: 1750, toHz: 1050, harmonics: [1, 0.55, 0.3], modulationHz: 95, modulationDepth: 0.25, breath: 0.18, pitchJitter: 0.08 },
  // A long, descending mew from a gliding gull.
  mew: { seconds: 0.62, fromHz: 1450, toHz: 820, harmonics: [1, 0.4, 0.18], vibratoHz: 7, vibratoDepth: 0.04, breath: 0.12, pitchJitter: 0.1 },
  // Wing beats as a gull pushes off: soft, low feather thumps.
  flap: { beats: [3, 5], spacingSeconds: 0.085, bandHz: [280, 1700], envelopeSeconds: [0.006, 0.035], gain: 1 },
  // A small songbird phrase of quick, high, sweeping notes.
  song: { notes: [4, 8], noteSeconds: [0.04, 0.12], gapSeconds: [0.02, 0.08], lowHz: 2600, highHz: 6200, harmonics: [1, 0.2], breath: 0.05 },
  attackSeconds: 0.008,
  releaseSeconds: 0.03,
} as const

export const birdLife = {
  harbor: {
    earshotMetres: 70,
    level: 0.5,
    flapLevel: 0.4,
    restingCallSlotSeconds: 9,
    restingCallChance: 0.35,
    takeoffCallChance: 0.45,
    landingCallChance: 0.6,
  },
  thermal: { earshotMetres: 160, level: 0.42, callSlotSeconds: 14, callChance: 0.3 },
  // Songbirds in the wooded regions during the day; they fall quiet in heavy rain.
  song: {
    earshotMetres: 60,
    level: 0.34,
    firstHour: 5.5,
    lastHour: 19.5,
    maxRain: 0.6,
    singersPerRegion: 2,
    spreadShare: 0.6,
    perchHeightMetres: 4,
    slotSeconds: 6,
    chance: 0.45,
  },
  variants: 4,
} as const
