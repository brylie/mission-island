// Pixel dimensions on two vertically repeating half-sheets. Relative albedos
// match the linear average of the island's bark recipe under vertex paint.
export const barkStudy = {
  size: 1024,
  seed: 414781,
  metre: 1.86,
  // The sleeve holds one stable width along a branch, even as it tapers.
  trunkCircumference: 1.24,
  grainFloor: 0.116,
  pad: 0.003,
  warp: { count: 42, stride: 12, bend: 4.7, segments: 14, steps: 7, phase: 0.65, tilt: 0.18 },
  plate: { depth: 0.48, chip: 3.2, jag: 2.4, feather: 1.2, lift: 0.18, split: 0.72 },
  silver: { flecks: 748, scars: 17, min: 2, length: 41, thick: 3.6, rise: 0.09, fibre: 0.42, depth: 0.52, scarsMin: 23, scarsRange: 76, knot: 0.25, shadow: 0.32 },
  pith: { light: 1.18, depth: 0.78, tip: 1.05, bark: [120, 93, 71], barkNoise: 0.09, base: 0.98 },
  freckle: { count: 11940, distance: 14, radius: 1.74, depth: 0.43, slope: 0.15 },
  eye: { count: 9, depth: 0.67, scale: 0.62, inner: 0.21, lip: 0.82, size: [3, 8], y: 2.36 },
  tone: { light: 0.9, shade: 0.67, lower: 0.79, band: 0.23 },
  half: 0.5,
  verge: { young: 4.3, old: 6.7, cycle: 3 },
} as const
