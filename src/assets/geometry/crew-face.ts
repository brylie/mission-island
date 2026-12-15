export type FaceLinePoint = readonly [x: number, y: number, halfWidth: number, relief: number]

// The cheek mesh uses the skull sections in crew-scalp. This fitting space also
// carries the eye pivots, hair, and both everyday and purchased hats.
export const crewHeadFit = {
  position: [0, 1.354, 0.027],
  scale: [0.467, 0.524, 0.542],
} as const

const skinBase = '#dfac83'
const forward = [0, 0, 1] as const
const noseSections: [z: number, centerY: number, halfWidth: number, halfHeight: number][] = [
  [-0.025, 0.039, 0.03, 0.091],
  [-0.002, 0.028, 0.030, 0.075],
  [0.012, 0.02, 0.032, 0.061],
  [0.026, -0.003, 0.042, 0.035],
  [0.037, -0.01, 0.04, 0.027],
  [0.049, -0.014, 0.028, 0.022],
  [0.060, -0.013, 0.019, 0.015],
  [0.064, -0.012, 0.007, 0.009],
]

export const crewFace = {
  base: skinBase,
  // Warm bounce light, strongest when a face turns away from low sun.
  bounce: { dusk: 0.33, studio: 0.64, candle: 0.12, sky: 0.36, value: 0.26, warm: [1, 0.94, 0.91] },
  skull: { softness: 0.9, sides: 64 },
  // Anchor, horizontal spread, vertical spread and relief on the front plane.
  planes: [
    [0.105, 0.258, 0.071, 0.034, -0.006],
    [0.138, 0.19, 0.081, 0.042, 0.01],
    [0.088, 0.31, 0.09, 0.028, 0.006],
    [0, 0.237, 0.036, 0.068, 0.016],
    [0.053, 0.13, 0.06, 0.043, 0.006],
    [0.028, 0.094, 0.042, 0.012, 0.006],
    [0.027, 0.034, 0.068, 0.026, 0.006],
  ],
  complexion: {
    cheek: {
      center: { x: 0.161, y: 0.198, z: 0.2 },
      spread: { x: 0.091, y: 0.053, z: 0.109 },
      greenAttenuation: 0.103,
      blueAttenuation: 0.112,
    },
    baseTone: 0.79,
    heightBlend: 0.21,
    toneRiseHeight: 0.16,
  },
  nose: { sections: noseSections, position: [0, 0.203, 0.224], sides: 24 },
  eye: {
    position: { x: 0.107, y: 0.257, z: 0.215 },
    heading: 0.335,
    gazeOffsetX: -0.003,
    white: { center: [0, 0, 0.002], size: [0.113, 0.065, 0.023], color: '#ecdabc', segments: 20 },
    iris: { y: 0, z: 0.013, size: [0.057, 0.056, 0.014], color: '#844927', segments: 18 },
    pupil: { y: 0.003, z: 0.019, size: [0.037, 0.044, 0.010], color: '#271c1a', segments: 16 },
    glint: { center: [-0.009, 0.012, 0.022], size: [0.014, 0.015, 0.004], color: '#fff6e6', segments: 9 },
    upperLid: {
      color: '#543a30',
      normal: forward,
      path: [
        [-0.055, -0.003, 0.004, 0.002, 0.003],
        [-0.039, 0.018, 0.010, 0.006, 0.004],
        [0, 0.029, 0.015, 0.007, 0.006],
        [0.041, 0.019, 0.009, 0.006, 0.005],
        [0.057, -0.001, 0.004, 0.002, 0.003],
      ],
    },
  },
  features: {
    normal: forward,
    brow: {
      color: '#49362e',
      rightSideLift: 0.005,
      path: [
        [0.047, 0.319, 0.008, 0.007],
        [0.079, 0.328, 0.012, 0.008],
        [0.120, 0.333, 0.012, 0.008],
        [0.158, 0.325, 0.011, 0.007],
        [0.188, 0.307, 0.003, 0.003],
      ] satisfies readonly FaceLinePoint[],
    },
    mouth: {
      color: '#824d3e',
      softSmile: [
        [-0.095, 0.113, 0.002, 0.002],
        [-0.072, 0.108, 0.006, 0.005],
        [-0.014, 0.104, 0.004, 0.005],
        [0.046, 0.107, 0.006, 0.005],
        [0.083, 0.120, 0.005, 0.004],
        [0.098, 0.126, 0.002, 0.002],
      ] satisfies readonly FaceLinePoint[],
      wideSmile: [
        [-0.122, 0.140, 0.002, 0.002],
        [-0.088, 0.119, 0.007, 0.004],
        [-0.032, 0.101, 0.009, 0.005],
        [0.040, 0.105, 0.009, 0.005],
        [0.093, 0.124, 0.007, 0.004],
        [0.121, 0.150, 0.003, 0.002],
      ] satisfies readonly FaceLinePoint[],
    },
  },
} as const

export const crewEar = {
  contour: [
    [0.133, 0.250, 0.021, 0.008, 0.011],
    [0.142, 0.256, 0.020, 0.023, 0.025],
    [0.158, 0.262, 0.016, 0.031, 0.033],
    [0.186, 0.266, 0.008, 0.035, 0.039],
    [0.212, 0.268, -0.001, 0.035, 0.041],
    [0.232, 0.267, -0.007, 0.029, 0.036],
    [0.245, 0.263, -0.010, 0.019, 0.025],
    [0.252, 0.260, -0.011, 0.007, 0.010],
  ],
  softness: 1,
  sides: 16,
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
  breath: { speed: 1.65, phase: 2.1, travel: 0.005, nod: 0.013, yaw: 0.056, look: 0.81 },
  blink: { offset: 4.1, phase: 1.59, interval: 5.8, change: 0.17, half: 0.113, closed: 0.19 },
  focus: { rest: 0.78, rate: 1.86, wake: 0.092, squint: 0.185, curiosity: 0.098, narrow: 0.748, lift: 0.007, knit: 0.014, fall: 0.101 },
  glance: { rate: 0.99, rateOfTurn: 7.6, shift: 0.0048, limit: 0.01, follow: 0.021, strain: 0.003, tilt: 0.008 },
  voice: { pause: 2.52, beat: 11.6, smile: 0.14, hold: 0.22, open: 0.11, anchor: 0.11, threshold: 0.13, nod: 0.051, listen: 0.027 },
  lip: { center: [0, 0.102, 0.234], size: [0.105, 0.021, 0.008], color: '#592b23', segments: 14 },
} as const
