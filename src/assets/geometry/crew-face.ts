// The cheek mesh uses the skull sections in crew-scalp. This fitting space also
// carries the eyes, hair, and both everyday and purchased hats.
export const crewHeadFit = {
  position: [0, 1.354, 0.027],
  scale: [0.467, 0.524, 0.542],
} as const

export const crewFace = {
  base: '#dfac83',
  // Warm bounce light, strongest when a face turns away from low sun.
  bounce: { dusk: 0.33, studio: 0.64, candle: 0.12, sky: 0.36, value: 0.26, warm: [1, 0.94, 0.91] },
  skull: { softness: 0.9, sides: 88, frontQuarter: 32, rearQuarter: 12 },
  eye: { position: { x: 0.107, y: 0.257, z: 0.215 } },
  features: { normal: [0, 0, 1] },
  // Intermediate parallels keep the small planes of the nose and lids in the same skin.
  parallels: [0.015, 0.025, 0.041, 0.065, 0.103, 0.119, 0.129, 0.148, 0.154, 0.159, 0.164, 0.172, 0.176, 0.180, 0.184, 0.192, 0.196, 0.200, 0.213, 0.231, 0.254, 0.278],
  faces: {
    oval: { jaw: -0.003, chin: -0.005, cheek: 0.009 },
    round: { jaw: 0.012, chin: -0.003, cheek: 0.015 },
    long: { jaw: -0.007, chin: 0.004, cheek: 0.005 },
    angular: { jaw: 0.024, chin: 0.010, cheek: 0.010 },
  },
  jaw: { height: 0.093, spread: 0.062 },
  chin: { height: 0.037, spread: 0.033 },
  // Horizontal and vertical falloff from each paired landmark, then depth.
  planes: [
    [0.105, 0.257, 0.069, 0.034, -0.008],
    [0.090, 0.308, 0.078, 0.031, 0.008],
    [0.022, 0.295, 0.041, 0.033, 0.003],
    [0.042, 0.125, 0.074, 0.046, 0.006],
    [0.020, 0.053, 0.067, 0.032, 0.008],
  ],
  cheek: [0.137, 0.200, 0.083, 0.047],
  noses: {
    round: { y: 0.192, tip: 0.036, width: 0.036, bridge: 0.020, wing: 0.032 },
    small: { y: 0.196, tip: 0.027, width: 0.027, bridge: 0.015, wing: 0.026 },
    broad: { y: 0.188, tip: 0.030, width: 0.041, bridge: 0.017, wing: 0.043 },
    high: { y: 0.184, tip: 0.039, width: 0.029, bridge: 0.036, wing: 0.030 },
    straight: { y: 0.188, tip: 0.030, width: 0.027, bridge: 0.030, wing: 0.029 },
  },
  bridge: { y: 0.223, width: 0.029, rise: 0.061 },
  tip: { above: 0.033, below: 0.024 },
  wing: { drop: 0.010, width: 0.015, radius: 0.014, depth: 0.010 },
  nostril: { inset: 0.007, drop: 0.017, width: 0.012, radius: 0.005, shade: 0.36 },
  noseLight: { drop: 0.018, width: 0.060, height: 0.028, soften: 0.88, lateral: 0.34, warmth: 0.18 },
  // The throat meets the chin low in front and rises under the ears.
  nape: {
    rise: 0.06,
    slope: 0.306,
    curve: 0.14,
    seam: 0.027,
    feather: 0.038,
    jaw: 0.145,
    chin: 0.195,
    shadow: 0.115,
    warmth: 0.017,
    down: 0.72,
    turn: 4.3,
    wide: 0.007,
    back: 0.009,
    root: 1.301,
    arc: 1.37,
    band: 0.036,
    path: 0.057,
    muscle: 0.005,
  },
  blush: {
    x: 0.139,
    y: 0.18,
    spread: 0.084,
    height: 0.046,
    slope: 0.17,
    nose: 0.18,
    // At low albedo bring up the reds. On light skin there is less headroom.
    light: [0.043, -0.20, -0.102],
    deep: [0.39, -0.13, 0.041],
    fair: 193,
    dark: 80,
  },
  shy: {
    glance: [0, 0.23, 0.82, 1.36],
    dip: [0.13, 0.56, 1.04, 1.71],
    grin: [0.06, 0.44, 1.42, 2.12],
    warmth: [0.18, 0.93, 1.27, 2.34],
    pause: 3.5,
    delay: 0.11,
    yaw: 0.074,
    pitch: 0.108,
    cant: 0.058,
    gazeX: 0.009,
    gazeY: -0.008,
    lids: 0.31,
    smile: 0.62,
    brow: 0.012,
    lift: 0.005,
  },
  complexion: {
    cheek: [0.153, 0.189, 0.092, 0.056],
    noseWidth: 0.055,
    noseHeight: 0.037,
    green: 0.066,
    blue: 0.078,
    base: 0.86,
    rise: 0.165,
  },
} as const

export const crewEar = {
  contour: [
    [0.132, 0.258, 0.013, 0.006, 0.007],
    [0.136, 0.261, 0.014, 0.018, 0.016],
    [0.146, 0.263, 0.014, 0.026, 0.023],
    [0.157, 0.263, 0.012, 0.028, 0.024],
    [0.167, 0.264, 0.010, 0.028, 0.024],
    [0.177, 0.266, 0.009, 0.031, 0.029],
    [0.187, 0.269, 0.007, 0.034, 0.032],
    [0.201, 0.272, 0.003, 0.038, 0.036],
    [0.214, 0.274, 0.000, 0.039, 0.036],
    [0.225, 0.276, -0.003, 0.038, 0.034],
    [0.236, 0.276, -0.006, 0.036, 0.032],
    [0.246, 0.274, -0.008, 0.031, 0.029],
    [0.254, 0.271, -0.009, 0.022, 0.020],
    [0.258, 0.269, -0.010, 0.009, 0.010],
  ],
  center: [0.265, 0.195, 0.008],
  shapes: {
    regular: { width: 1, height: 1, sweep: 0 },
    large: { width: 1.24, height: 1.13, sweep: 0.04 },
    small: { width: 0.81, height: 0.80, sweep: 0 },
    swept: { width: 1, height: 1.07, sweep: 0.28 },
  },
  hollow: { y: 0.205, height: 0.031, angle: 0.78, spread: 0.73, depth: 0.021, shadow: 0.17 },
  helix: { radius: 1.14, width: 0.32, relief: 0.005 },
  sides: 32,
} as const

export const crewCanvasCap = {
  crown: {
    contour: [
      [0.374, 0, 0.002, 0.280, 0.233],
      [0.383, 0, 0.003, 0.290, 0.245],
      [0.404, 0, 0.001, 0.292, 0.245],
      [0.414, -0.002, 0, 0.292, 0.244],
      [0.461, -0.006, -0.010, 0.276, 0.233],
      [0.513, -0.012, -0.018, 0.245, 0.210],
      [0.551, -0.016, -0.023, 0.182, 0.160],
      [0.576, -0.020, -0.020, 0.086, 0.081],
      [0.580, -0.020, -0.020, 0.028, 0.025],
    ],
    softness: 0.96,
    sides: 48,
    color: '#658775',
    seams: {
      meridianOffsetX: 0.006,
      meridianOffsetZ: 0.008,
      pairs: 3,
      sharpness: 28,
      darkening: 0.12,
    },
    band: { top: 0.405, tone: 0.85 },
  },
  brim: {
    center: [0, 0.379, 0.202],
    size: [0.466, 0.034, 0.307],
    color: '#c4b189',
    tilt: 0.085,
    segments: 24,
  },
  strap: {
    color: '#73614b',
    normal: [0, 0, -1],
    path: [
      [-0.116, 0.400, -0.216, 0.008, 0.004],
      [-0.076, 0.397, -0.237, 0.014, 0.006],
      [0, 0.395, -0.247, 0.015, 0.006],
      [0.071, 0.396, -0.239, 0.014, 0.006],
      [0.104, 0.397, -0.227, 0.009, 0.004],
    ],
  },
  keeper: {
    color: '#ab895b',
    contour: [
      [0.379, 0.047, -0.244, 0.010, 0.006],
      [0.383, 0.047, -0.245, 0.011, 0.007],
      [0.406, 0.047, -0.245, 0.011, 0.007],
      [0.411, 0.047, -0.244, 0.009, 0.005],
    ],
    softness: 0.7,
    sides: 12,
  },
} as const

// Short changes of focus, pauses and half-blinks keep a visitor responsive
// while they listen. Offsets are in the local head fitting.
export const expressions = {
  breath: { speed: 1.65, phase: 2.1, travel: 0.005, nod: 0.013, look: 0.81 },
  blink: { offset: 4.1, phase: 1.59, interval: 5.8, change: 0.17, half: 0.113, closed: 0.19 },
  focus: { rest: 0.78, rate: 1.86, wake: 0.092, squint: 0.185, curiosity: 0.098, lift: 0.007, knit: 0.014 },
  glance: { rate: 0.99, rateOfTurn: 7.6, shift: 0.0048, limit: 0.01, follow: 0.021, strain: 0.003, tilt: 0.008 },
  voice: { pause: 2.52, beat: 11.6, nod: 0.051, listen: 0.027 },
} as const

// Small satellites gather near a few larger marks, leaving open patches.
// Head-space x/y, horizontal and vertical radii, shear and pigment strength.
const freckles = [
  [0.087, 0.190, 0.0028, 0.0022, 0.28, 0.17],
  [0.111, 0.183, 0.0043, 0.0039, -0.12, 0.29],
  [0.129, 0.201, 0.0021, 0.0024, -0.23, 0.12],
  [0.136, 0.188, 0.0025, 0.0020, 0.09, 0.18],
  [0.155, 0.195, 0.0052, 0.0035, -0.26, 0.25],
  [0.168, 0.176, 0.0034, 0.0025, 0.21, 0.14],
  [-0.079, 0.181, 0.0023, 0.0026, 0.11, 0.16],
  [-0.097, 0.197, 0.0048, 0.0037, 0.22, 0.27],
  [-0.113, 0.193, 0.0024, 0.0019, -0.29, 0.13],
  [-0.139, 0.174, 0.0040, 0.0031, 0.14, 0.21],
  [-0.166, 0.191, 0.0033, 0.0029, -0.17, 0.15],
] as const
export const faceDetails = {
  sides: 10,
  clearance: 0.0016,
  edge: 0.16,
  red: 0.84,
  patterns: {
    freckles,
    dusting: [
      ...freckles,
      [-0.178, 0.182, 0.0021, 0.0024, 0.08, 0.14],
      [-0.147, 0.201, 0.0036, 0.0022, -0.17, 0.22],
      [-0.106, 0.168, 0.0023, 0.0019, 0.13, 0.12],
      [-0.063, 0.203, 0.0039, 0.0034, 0.23, 0.24],
      [-0.051, 0.196, 0.0022, 0.0024, 0.09, 0.15],
      [-0.031, 0.217, 0.0024, 0.0028, -0.18, 0.18],
      [-0.009, 0.207, 0.0032, 0.0024, -0.25, 0.16],
      [0.019, 0.221, 0.0023, 0.0020, 0.12, 0.11],
      [0.044, 0.201, 0.0041, 0.0034, 0.16, 0.26],
      [0.065, 0.205, 0.0028, 0.0019, 0.35, 0.14],
      [0.072, 0.181, 0.0036, 0.0030, -0.11, 0.23],
      [0.099, 0.205, 0.0020, 0.0023, 0.14, 0.13],
      [0.121, 0.169, 0.0023, 0.0021, -0.32, 0.16],
      [0.183, 0.191, 0.0033, 0.0022, 0.24, 0.19],
    ],
    beauty: [[-0.134, 0.151, 0.007, 0.0065, 0.06, 0.83]],
  },
} as const
