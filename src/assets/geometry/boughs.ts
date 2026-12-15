// The atlas grows from the foot of a shoot (v=0) toward its tip (v=1).
// The first row clothes the inner crown. Three rows of outer sprays follow.
export const leafTiles = {
  crown: 0,
  pine: 1,
  bloom: 2,
  solid: 3,
  needle: 4,
  leaf: 7,
  pendant: 10,
  heath: 12,
  bracken: 14,
  bud: 15,
} as const

export const atlas = {
  columns: 4,
  resolution: 256,
  inset: 0.012,
  seed: 93439,
  cut: 0.45,
  // Neutral linen. The plant's own colours and baked ambient shade tint these strokes.
  mean: 170,
  ceiling: 220,
  stem: 96,
  edge: 13,
  vein: 18,
  core: { reach: 0.34, scale: 0.76, height: 0.96, bias: 0.56 },
  shoot: { bend: 0.085, taper: 0.027, length: 0.91, branches: 17, span: 0.4, fork: 0.34, spread: 0.15, start: 0.13, end: 0.918 },
  leaf: { count: 12, side: 0.043, slender: 0.029, angle: 1.02, height: 0.089, fall: 0.17, ripples: 0.165, stroke: 0.0028 },
  spray: { count: 61, side: 0.107, height: 0.112, width: 0.0083, stroke: 0.0065 },
  frond: { count: 31, branches: 24, tip: 0.043, rise: 0.081, side: 0.055, root: 0.12, pixel: 0.014 },
  heather: { length: 0.079, radius: 0.023, clusters: 15 },
  pen: { mid: 0.5, maxV: 0.965, root: 0.035, outer: 0.76, pivot: 0.26, width: 0.012, curve: 0.055 },
  value: { cold: 0.9, shadow: 0.73, light: 1.23, base: 0.84, tip: 0.25, noise: 0.34 },
} as const

export const boughs = {
  branch: {
    main: 40,
    shrub: 26,
    width: 0.91,
    volume: 1.46,
    shoulder: 0.53,
    distant: 10,
    far: 0.88,
    spread: 0.85,
    fold: 1.65,
    jitter: 0.21,
    roll: 1.15,
    spin: 2.39996,
    spokes: [0.24, -0.75, 0.51, 0.89, -0.42, 0.38, -0.06, -0.53, 0.12, -0.31],
    rolls: [0.68, -0.11, -0.76, 0.31, -0.54, 1.08, 0.36, -0.79, 0.59, 0.84],
  },
  pine: { span: 1.34, arc: 0.21, lift: 0.11, lean: 0.5 },
  birch: { span: 1.38, arc: 0.21, lift: -0.07, lean: 0.76 },
  willow: { span: 1.26, arc: 0.15, lift: -0.31, lean: 0.89 },
  hedge: { span: 1.21, arc: 0.081, lift: 0.38, lean: 0.51 },
  shrub: { span: 1.51, arc: 0.19, lift: 0.17, lean: 0.6 },
  color: { inner: 0.84, shoulder: 0.91, sun: 1.31, lift: 0.42, green: 1.05, shadow: 0.58, dusk: 0.68 },
  fruit: { stem: 0.188, tip: 0.098, sides: 3, hue: '#7d652c', size: 0.47, spread: 0.969, fall: [0.71, 1.07], lift: 0.58, rings: 2 },
  fern: { side: 0.24, clear: 0.78, bend: 0.21, thickness: 0.58, sides: 3, sink: 0.028 },
  collar: { key: 3295, rise: 0.059, depth: 1.22, roots: 6, sides: 5, rough: 0.074, reach: [2.41, 3.18], stem: 0.43, grip: 0.41, splay: 0.28, foot: 0.09, taper: 0.06, bend: 0.28, flare: 1.29, rake: 0.47, moss: '#434929', stain: 0.52, shadow: 0.54 },
} as const

// Branch character. Clearings have a low, broad shoulder, stands grow
// toward the light. The same seed selects a habit at both distances.
export const woodHabit = {
  key: 718244,
  open: 0.53,
  broad: { spread: [1.32, 1.64], branch: [0.46, 0.70], draw: 0.78, crown: [1.14, 1.33], climb: 0.04 },
  pine: { spread: [1.02, 1.21], branch: [0.73, 1], draw: 0.84, crown: [1.34, 1.57], climb: -0.04 },
  thicket: { spread: [1, 1.04], branch: [0.96, 1], draw: 0.91, crown: [1.09, 1.15], climb: 0 },
  river: { spread: [1.04, 1.13], branch: [0.91, 1], draw: 0.92, crown: [1.04, 1.14], climb: 0.04 },
  silver: { limbs: 7, rise: 0.14, heft: 1.27, bend: 0.071, sweep: 0.21, pendants: 1.12 },
  bend: 0.039,
  elbow: 0.18,
  shoulder: 1.23,
  taper: 1.33,
  stub: { key: 94148, sides: 3, length: [1.28, 3.64], angle: [0.22, 1.14], t: [0.2, 0.54], thickness: 0.27, fork: 0.34, crown: 0.47, count: 4, cut: 0.36, shade: 0.48 },
} as const
