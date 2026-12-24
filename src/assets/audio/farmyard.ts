// Brief replies to care and sounds of work. All times are in seconds,
// frequencies in Hz and levels before the effects bus.
export const farmSounds = {
  variants: 4,
  reach: 18,
  pitchSpread: 0.051,
  causes: {
    cow: { height: 1.33, gain: 0.19, label: 'Clover at the hay rack' },
    goat: { height: 1.04, gain: 0.145, label: 'Bramble at the rail' },
    hen: { height: 0.41, gain: 0.128, label: 'Hens at the feeder' },
    repair: { height: 0.87, gain: 0.148, label: 'Mending a slat' },
    pump: { height: 1.25, gain: 0.151, label: 'Water pump' },
    clear: { height: 0.9, gain: 0.085, label: 'Clearing the dishes' },
    chop: { height: 0.91, gain: 0.119, label: 'Chopping board' },
    stir: { height: 1.41, gain: 0.094, label: 'Stirring the pot' },
    deliver: { height: 0.92, gain: 0.132, label: 'Basket on the counter' },
    bottle: { height: 0.94, gain: 0.094, label: 'Milk bottle' },
    sweep: { height: 0.25, gain: 0.134, label: 'Sweeping leaves' },
  },
  // Start, duration, relative level per syllable. The vocal tract
  // opens near the crest, then closes before the sound dies away.
  voices: {
    cow: { pulses: [[0, 1.67, 1]], hz: 105, bend: 36, fall: 24, slope: 0.73, shimmer: 3.8, tremor: 0.014, levels: [0.83, 0.71, 0.314, 0.19, 0.096, 0.191, 0.233, 0.18, 0.162, 0.062, 0.031, 0.017, 0.011], air: 0.36 },
    goat: { pulses: [[0, 0.43, 1], [0.48, 0.21, 0.5]], hz: 252, bend: 93, fall: 63, slope: 0.65, shimmer: 9.1, tremor: 0.067, levels: [0.3, 0.41, 0.86, 0.62, 0.29, 0.42, 0.19, 0.134, 0.173, 0.1, 0.025], air: 0.51 },
  },
  // Three dry clucks. A little click precedes the throat sound.
  clucks: {
    pulses: [[0, 0.084, 312, 0.61], [0.18, 0.107, 401, 1], [0.414, 0.091, 309, 0.63]],
    air: [520, 3113],
    rasp: 1.27,
    sweep: 0.48,
    slide: 0.12,
    flutter: 0.17,
    levels: [0.51, 0.73, 0.68, 0.37, 0.18, 0.113],
    attack: 0.064,
    decay: 0.36,
    tick: [1388, 0.009, 0.178],
  },
  // Small and large air pockets in a short pour into the trough.
  water: {
    streams: [[0.123, 0.366, 88, 0.26], [0.575, 0.562, 108, 0.19]],
    hz: [321, 2406],
    decay: 0.011,
    fade: 3.2,
    tail: 0.23,
    rise: 0.22,
    size: 2.71,
    scatter: 0.69,
  },
  lowing: { closed: 196, open: 1360, span: 0.76, onset: 0.14, bloom: 1.36 },
  breath: { low: 226, high: 2350, rasp: 0.13, attack: 0.14, decay: 0.3, jitter: 0.024, flutter: 0.38, close: 0.153, drift: 0.066 },
  // Pitch, decay, gain and onset of the main resonances. The little
  // band-limited bursts are contact, water and friction respectively.
  work: {
    repair: { duration: 0.51, modes: [[273, 0.063, 0.46, 0], [531, 0.033, 0.27, 0], [258, 0.039, 0.53, 0.208], [1171, 0.025, 0.24, 0.207]], band: [580, 2550], hits: [[0, 0.002, 0.022, 0.84], [0.21, 0.001, 0.033, 0.9]] },
    chop: { duration: 0.47, modes: [[422, 0.026, 0.46, 0], [314, 0.028, 0.32, 0.132], [389, 0.025, 0.52, 0.291]], band: [610, 2783], hits: [[0, 0.002, 0.017, 1], [0.134, 0.002, 0.02, 0.73], [0.291, 0.002, 0.012, 0.86]] },
    pump: { duration: 1.36, modes: [[122, 0.045, 0.37, 0], [259, 0.039, 0.32, 0], [726, 0.016, 0.124, 0], [191, 0.033, 0.21, 0.027], [112, 0.055, 0.39, 0.437], [384, 0.029, 0.23, 0.444], [668, 0.053, 0.087, 0.444]], band: [153, 3189], hits: [[0, 0.007, 0.042, 0.61], [0.115, 0.102, 0.167, 0.32], [0.433, 0.009, 0.053, 0.53], [0.534, 0.148, 0.176, 0.354]] },
    clear: { duration: 0.73, modes: [[932, 0.067, 0.36, 0], [2136, 0.071, 0.175, 0], [738, 0.097, 0.25, 0.234], [981, 0.083, 0.166, 0.307]], band: [150, 2140], hits: [[0.012, 0.001, 0.018, 0.8], [0.21, 0.021, 0.075, 0.52]] },
    stir: { duration: 0.88, modes: [[742, 0.087, 0.27, 0.175], [1067, 0.105, 0.153, 0.521]], band: [182, 1910], hits: [[0.021, 0.122, 0.068, 1], [0.323, 0.15, 0.107, 0.92]] },
    deliver: { duration: 0.44, modes: [[138, 0.081, 0.49, 0], [293, 0.061, 0.31, 0.023], [510, 0.038, 0.12, 0.069]], band: [163, 1380], hits: [[0.007, 0.012, 0.058, 0.99], [0.08, 0.083, 0.062, 0.411]] },
    bottle: { duration: 0.45, modes: [[1177, 0.061, 0.46, 0], [2586, 0.065, 0.11, 0], [721, 0.047, 0.253, 0.092]], band: [510, 2100], hits: [[0, 0.007, 0.037, 0.59]] },
    sweep: { duration: 1.12, modes: [], band: [757, 3530], hits: [[0, 0.082, 0.079, 0.981], [0.31, 0.13, 0.081, 0.753], [0.655, 0.096, 0.073, 0.63]] },
  },
} as const
