// Sill, windscreen and steering columns are in the same +Z-local metres as
// the gameplay hull. The seat locates the rig origin, below its bent knees.
export const roadCabs = {
  flatbed: {
    width: 1.18,
    back: 0.27,
    sill: 1.50,
    front: 1.79,
    top: 2.20,
    brow: 1.63,
    seat: { x: 0.568, y: 0.289, z: 0.85 },
    trim: '#26625f',
  },
  pickup: {
    width: 0.92,
    back: -0.55,
    sill: 1.16,
    front: 0.95,
    top: 1.84,
    brow: 0.55,
    seat: { x: 0.427, y: -0.066, z: -0.063 },
    trim: '#3e5359',
  },
} as const

export type RoadCab = typeof roadCabs[keyof typeof roadCabs]

export const cabTrim = {
  pane: { depth: 0.009, tint: '#92bec0', opacity: 0.209, inset: 0.023, gloss: '#48696f', focus: 62 },
  wiper: { span: 0.63, pivot: 0.327, base: 0.018, up: 0.089, hub: 0.048, tongue: 0.031, rubber: 0.019, rod: 0.014, proud: 0.017 },
  pillar: { width: 0.094, back: 0.15, rake: 0.103, foot: 0.14 },
  brow: { height: 0.058, depth: 0.077, inset: 0.039 },
  seal: { height: 0.023, depth: 0.038 },
  backrest: { width: 0.716, lift: -0.084, height: 0.605, depth: 0.12, rear: 0.254, lean: -0.121, welting: 0.026 },
  floor: { drop: 0.43, depth: 0.216, trim: 0.049, rear: 0.083, cushion: 0.096, pad: 0.56, plank: 0.23 },
  rearview: { x: 0.019, drop: 0.126, strip: 0.037, breadth: 0.222, thickness: 0.043, tilt: 0.182, depth: 0.157, height: 0.083, rim: 0.012 },
  dash: { depth: 0.149, lift: 0.041, inset: 0.156 },
  wheel: { diameter: 0.37, thickness: 0.034, tessellation: 24, y: 1.238, z: 0.506, tilt: 1.097, hub: 0.084, spoke: 0.027, stem: 0.34, pitch: 0.45 },
  wheelGesture: { seatTravel: 0.59, curl: 0.82, turn: 0.308, watch: 0.434, look: 0.29, glance: 0.34, delay: 0.78, pace: 0.692, sway: 0.092, nod: 0.035 },
  operator: { x: 0, y: 0.484, z: -0.64 },
  wave: { lean: 0.21, far: 0.872, sweep: 0.044, side: 0.685, high: 1.518, reach: 0.164, flick: 0.055, pace: 7.24, bend: 0.018 },
  shade: {
    body: { edge: 0.91, dark: 0.42 },
    tyre: { edge: 0.263, dark: 0.74 },
    half: 0.5,
    belly: 0.62,
    sections: 4,
    run: 0.43,
    width: 0.108,
    length: 0.095,
    range: 88,
    lift: 0.018,
    step: 0.014,
    turn: 0.004,
  },
  tyre: { steps: 24, crown: 0.969, shoulder: 0.68, edge: 0.915, depth: 0.047, width: 0.403, step: 0.135, offset: 0.214, angle: 0.22, shade: '#34433b' },
  arch: { sections: 18, outer: 0.117, inside: 0.042, sweep: 1.374, trim: 0.024, lip: 0.088 },
} as const
