// Dedicated seeds keep a change to the fine foliage separate from the
// branches that support the birds. All dimensions in metres.
export const leafFringe = {
  key: 612_013,
  juniper: { fill: 0.77 },
  branch: { tint: '#745542', stain: [0.09, 0.45, 0.61, 0.82], bend: 0.048, arc: 0.058 },
  elbow: { offset: 0.37, angle: -0.084, lift: 0.089, girth: 0.052, sag: 0.052, bud: 0.09, stub: 0.044, base: 0.017, end: 0.006, curl: 0.061, shade: 0.82, twig: 3 },
  snag: { key: 7122, sides: 6, minimum: 5.2, height: 2.45, jitter: 0.65, reach: 1.24, bend: 0.16, fork: 0.11, thickness: 0.065, seat: 0.034, end: 0.009 },
} as const
