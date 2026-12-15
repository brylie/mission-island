// Pixel dimensions on two vertically repeating half-sheets. Relative albedos
// match the linear average of the island's bark recipe under vertex paint.
export const barkStudy = {
  size: 1024,
  seed: 414781,
  metre: 3.96,
  pad: 0.003,
  warp: { count: 21, stride: 24, bend: 18, flare: 12, segments: 9, steps: 4, phase: 0.65 },
  plate: { intervals: 84, depth: 0.34, chip: 7, jag: 4.7, feather: 3, lift: 0.15, split: 0.43 },
  silver: { flecks: 748, scars: 17, min: 2, length: 41, thick: 3.6, rise: 0.09, fibre: 0.42, depth: 0.52, scarsMin: 23, scarsRange: 76, knot: 0.25, shadow: 0.32 },
  pith: { light: 1.18, depth: 0.71, tip: 1.05, bark: [120, 93, 71], barkNoise: 0.12, base: 0.98 },
  freckle: { count: 4590, distance: 19, radius: 2.8, depth: 0.35, slope: 0.15 },
  eye: { count: 12, depth: 0.49, scale: 0.68, inner: 0.24, lip: 0.79, size: [4, 17], y: 1.66, flare: 2.31 },
  tone: { light: 0.9, shade: 0.67, lower: 0.79, band: 0.23 },
  half: 0.5,
  verge: { young: 4.3, old: 6.7, cycle: 3 },
} as const
