// Close Foley. Two taps on the feet, a cloth edge, a second little rim
// answering the first, and a joint under load. Modes in Hz and seconds.
export const shelfSounds = {
  reach: 14,
  hush: 0.53,
  length: 0.92,
  variants: [1, 0.952, 1.058],
  seed: 24193,
  joint: { dip: 0.048, pitch: 415, slow: 9, fast: 42, grit: 0.134, rasp: 0.27, lift: 0.09, release: 0.097, start: 0.04 },
  // Sticky leaves slide across iron. Keep the two high ticks close to
  // the release, then throw little bursts of noise into the tail.
  litter: {
    gain: 0.33,
    knock: [142, 106, 0.031, 0.12],
    grain: [743, 5810, 0.037, 0.115, 0.43],
    modes: [[838, 0.035, 0.098, 0.056], [1564, 0.042, 0.05, 0.062], [677, 0.047, 0.092, 0.194], [1104, 0.029, 0.078, 0.198]],
    drag: { flecks: 23, span: 0.531, crack: 0.38, step: 0.54, fall: 0.007, width: 0.032, scrape: 0.009 },
  },
  // Wet soil damps the body of the branch. Its fine tips catch up later.
  bough: {
    gain: 0.37,
    knock: [123, 61, 0.046, 0.79],
    grain: [104, 1820, 0.009, 0.057, 0.65],
    modes: [[172, 0.04, 0.31, 0.001], [369, 0.025, 0.13, 0.008], [710, 0.018, 0.097, 0.049], [244, 0.042, 0.142, 0.092]],
    drag: { flecks: 10, span: 0.339, crack: 0.25, step: 0.27, fall: 0.007, width: 0.024, scrape: 0.008 },
  },
  brush: {
    drag: { flecks: 11, span: 0.561, crack: 0.37, step: 0.23, fall: 0.012, width: 0.065, scrape: 0.029 },
    gain: 0.36,
    knock: [213, 94, 0.082, 0.43],
    grain: [158, 1808, 0.038, 0.079, 0.57],
    modes: [[198, 0.065, 0.34, 0.064], [424, 0.024, 0.22, 0.152], [167, 0.072, 0.39, 0.32], [776, 0.013, 0.12, 0.35]],
  },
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
  // Tea falling into a cup. The hollow notes climb as the cup fills.
  pour: {
    gain: 0.41,
    knock: [168, 121, 0.021, 0.08],
    grain: [612, 4180, 0.072, 0.31, 0.24],
    modes: [[402, 0.058, 0.062, 0.071], [447, 0.052, 0.074, 0.168], [506, 0.055, 0.071, 0.259], [571, 0.047, 0.079, 0.352], [652, 0.044, 0.073, 0.438], [748, 0.041, 0.06, 0.519]],
    drag: { flecks: 34, span: 0.583, crack: 0.16, step: 0.19, fall: 0.011, width: 0.029, scrape: 0.006 },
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
