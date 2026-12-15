// Close Foley. Two taps on the feet, a cloth edge, a second little rim
// answering the first, and a joint under load. Modes in Hz and seconds.
export const shelfSounds = {
  reach: 14,
  hush: 0.53,
  length: 0.92,
  variants: [1, 0.952, 1.058],
  seed: 24193,
  joint: { dip: 0.048, pitch: 415, slow: 9, fast: 42, grit: 0.134, rasp: 0.27, lift: 0.09, release: 0.097, start: 0.04 },
  wood: {
    gain: 0.474,
    knock: [132, 78, 0.048, 0.7],
    grain: [271, 2250, 0.004, 0.031, 0.23],
    modes: [[273, 0.061, 0.33, 0.003], [477, 0.044, 0.19, 0.012], [151, 0.066, 0.52, 0.073], [640, 0.044, 0.25, 0.076]],
  },
  cups: {
    gain: 0.56,
    knock: [141, 107, 0.073, 0.66],
    grain: [187, 1612, 0.005, 0.037, 0.32],
    modes: [[339, 0.063, 0.49, 0], [1274, 0.098, 0.173, 0.041], [1964, 0.012, 0.088, 0.043], [1692, 0.067, 0.148, 0.124], [1282, 0.061, 0.113, 0.133]],
  },
  linen: {
    gain: 0.344,
    knock: [152, 74, 0.075, 0.66],
    grain: [119, 1345, 0.039, 0.083, 0.96],
    modes: [[174, 0.062, 0.26, 0.147], [364, 0.042, 0.17, 0.153]],
  },
  settle: {
    gain: 0.459,
    knock: [190, 62, 0.053, 0.7],
    grain: [152, 1170, 0.022, 0.058, 0.37],
    modes: [[123, 0.068, 0.63, 0], [288, 0.061, 0.26, 0], [184, 0.057, 0.28, 0.184]],
  },
} as const
