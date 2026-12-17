export const eyes = {
  round: { width: 0.047, top: 0.024, bottom: 0.019, tilt: 0.002, curve: 0.70, radius: 0.023 },
  narrow: { width: 0.049, top: 0.014, bottom: 0.011, tilt: 0.002, curve: 0.84, radius: 0.019 },
  almond: { width: 0.052, top: 0.020, bottom: 0.014, tilt: 0.004, curve: 0.91, radius: 0.021 },
  lifted: { width: 0.048, top: 0.021, bottom: 0.016, tilt: 0.009, curve: 0.84, radius: 0.021 },
  soft: { width: 0.046, top: 0.018, bottom: 0.017, tilt: -0.004, curve: 0.72, radius: 0.021 },
}

export const brows = {
  natural: { arch: 0.012, thickness: 0.008, slope: -0.004 },
  straight: { arch: 0.005, thickness: 0.007, slope: 0.002 },
  arch: { arch: 0.022, thickness: 0.0065, slope: -0.001 },
  full: { arch: 0.010, thickness: 0.012, slope: -0.003 },
}

export const mouths = {
  soft: { width: 0.078, top: 0.007, bottom: 0.009, bow: 0.002 },
  wide: { width: 0.096, top: 0.006, bottom: 0.008, bow: 0.001 },
  quiet: { width: 0.062, top: 0.004, bottom: 0.006, bow: 0.001 },
  full: { width: 0.081, top: 0.010, bottom: 0.013, bow: 0.003 },
  bow: { width: 0.070, top: 0.008, bottom: 0.009, bow: 0.006 },
}

export const fitting = {
  // Head-local limits from a dropped jaw to raised brows, including optical widening.
  bounds: { min: [-0.18, 0.055, 0.18], max: [0.18, 0.39, 0.30] },
  segments: 24,
  clearance: 0.0022,
  // At walking distance the lip seam would cover a fraction of a pixel.
  // Widen the existing ribbons along the skin, never away from the face.
  optical: {
    close: 120,
    distant: 20,
    seam: 0.018,
    lip: 0.22,
    lash: 0.011,
    brow: 0.007,
    raise: 0.004,
    opening: 0.005,
    iris: 0.14,
    width: 0.06,
    fold: 0.8,
  },
  eye: { inner: 0.005, rise: 0.001, close: 0.009, lower: 0.003, lash: 0.0075, dome: 0.006, skew: 0.14 },
  brow: { span: 0.064, height: 0.302, lift: 0.003, peak: 0.33, tail: 0.46, relief: 0.004, shade: 0.75, feather: 0.08 },
  lip: {
    height: 0.114,
    seam: 0.0029,
    smile: 0.021,
    ease: 0.004,
    uneven: 0.0025,
    drop: 0.026,
    lift: 0.004,
    pucker: 0.26,
    widen: 0.09,
    relief: 0.004,
    crest: 0.32,
    steepness: 22,
    upper: [0.80, 0.63, 0.61],
    lower: [0.98, 0.80, 0.78],
    line: [0.39, 0.27, 0.30],
  },
  palette: { lash: '#442c27', crease: '#261317', ivory: '#c2aca0', light: '#e9d8bd', shadow: '#a08879' },
  iris: { size: 128, extent: 3.8, pupil: 0.65, rim: 0.91, glintX: -0.31, glintY: 0.27, glint: 0.24, light: 1.05, shade: 0.36, aspect: 1.16, ink: '#211a1b' },
  scrunch: { brow: 0.74, lift: 0.007, squint: 0.56, lip: 0.007, effort: 0.38 },
  glare: { squint: 0.47, lift: 0.0045, pinch: 0.010, shade: 0.004 },
  gesture: { lag: 0.225, yaw: 0.098, tip: 0.032, listen: 0.069, rise: 0.022, divert: 2.8, notice: 0.32 },
  attention: { draw: 0.013, lift: 0.028, pinch: 0.018, alert: 0.30, narrow: 0.31, glance: 0.009, idle: 0.003, tilt: 0.004 },
  motion: { smile: 0.43, concern: -0.63, press: 0.38, inner: 0.016, wink: 0.72, squint: 0.16, animate: 0.25, response: 15 },
} as const

// Quadratic brush arcs in fitting space. Pulling a fold shortens its span
// toward the middle and tapers the stroke to a point at either end.
export const fold = {
  segments: 9,
  shade: [0.84, 0.76, 0.72],
  width: 0.0041,
  depth: 0.001,
  tilt: 0.21,
  cheek: { x: 0.130, y: 0.253, dx: 0.029, dy: 0.008, curve: -0.007 },
  bridge: { x: 0.008, y: 0.304, dx: 0.006, dy: 0.016, curve: -0.004 },
  // Relative to the selected nose wing and tip.
  nose: { contrast: 0.7, x: 0.006, y: 0.010, dx: 0.008, dy: 0.013, curve: 0.004 },
  strokes: [
    { area: 'bridge', side: 1 },
    { area: 'cheek', side: -1 },
    { area: 'cheek', side: 1 },
    { area: 'nose', side: -1 },
    { area: 'nose', side: 1 },
  ],
} as const
