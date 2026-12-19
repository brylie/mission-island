// The catch basin is the actual drop inlet on the inside of the long bend.
// The roadside study and the host use the same two grips, in world metres.
export const headwaters = {
  reach: 1.94,
  lift: 0.19,
  branch: { x: -502.26, z: 385.54, yaw: -0.21 },
  grate: { x: -505, z: 386, yaw: -2.626 },
  pile: { x: -506.98, z: 386.94, yaw: -1.42 },
  bed: { x: -506.95, z: 386.65, yaw: 0.24 },
  start: { x: -501.5, z: 384.56 },
  pickup: { x: -513, z: 385, heading: 1.48 },
  partner: { x: -506.05, z: 384.73 },
  range: 48,
  motion: { turn: 1.32, sift: 0.78, rise: 0.34 },
} as const

export const roadside = {
  // A snapped alder. Knuckles, a weathered upper side and fresh pale breaks.
  limbs: [
    [[0.08, 0.124, -1.22], [-0.06, 0.081, -0.44], 0.104, 0.092],
    [[-0.06, 0.081, -0.44], [0.07, 0.084, 0.31], 0.094, 0.063],
    [[0.07, 0.084, 0.31], [-0.26, 0.19, 1.09], 0.064, 0.026],
    [[0.03, 0.083, 0.23], [0.38, 0.25, 0.61], 0.039, 0.024],
    [[0.38, 0.25, 0.61], [0.46, 0.36, 1.16], 0.026, 0.01],
    [[-0.06, 0.081, -0.44], [-0.47, 0.21, -0.27], 0.051, 0.025],
    [[-0.47, 0.21, -0.27], [-0.82, 0.17, 0.07], 0.025, 0.008],
    [[-0.16, 0.16, 0.87], [-0.67, 0.225, 1.12], 0.024, 0.008],
    [[0, 0.105, -0.81], [0.27, 0.28, -0.69], 0.037, 0.02],
  ],
  sprays: [[-0.82, 0.17, 0.07], [-0.67, 0.225, 1.12], [-0.26, 0.19, 1.09], [0.46, 0.36, 1.16]],
  bark: ['#593829', '#694a30'],
  pith: '#ebb875',
  growth: '#bf8244',
  sides: 8,
  scar: 0.016,
  seed: 1634,
  leaves: ['#a7541c', '#99532e', '#e7aa3e', '#a28b34', '#6a6e37', '#d07130'],
  // Along the stem, half breadth, ridge height, upward curl at the edge.
  blade: [[-0.114, 0.002, 0.005, 0], [-0.071, 0.033, 0, 0.009], [-0.03, 0.048, 0.003, 0.013], [0.025, 0.051, 0.009, 0.017], [0.058, 0.036, 0.014, 0.002], [0.109, 0, 0.026, 0]],
  scale: [0.68, 0.7],
  shade: 0.78,
  spine: 0.002,
  vein: [0.774, 0.566, 0.205],
  spray: { count: 11, radius: 0.18, depth: 0.095, turn: 0.42 },
  litter: { count: 106, radius: 0.53, depth: 0.095, turn: 0.55 },
  bedLift: 0.097,
  rail: { count: 7, pitch: 0.094, span: 0.744, w: 0.037, h: 0.024, iron: '#685951' },
  kerb: { at: 0.41, w: 0.93, h: 0.048, d: 0.22, stone: '#c4ae8a' },
  prints: [[-0.27, 0.8], [-0.086, 0.56], [0.14, 0.8], [0.31, 0.56]],
  paw: { pad: 0.104, toe: 0.038, shade: '#625146', depth: 0.009, offset: 0.024, toes: [[-0.061, 0.013], [-0.024, 0.054], [0.024, 0.054], [0.061, 0.013]] },
} as const
