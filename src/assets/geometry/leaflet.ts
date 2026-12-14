// Fringe faceting and UV frequency. A spray is an overlapping group of
// leaflets with two faces, trimmed to each template's remaining budget.
export const leafFringe = {
  key: 612_013,
  juniper: { fill: 0.77, padRings: 2, padSegments: 4, reach: 2.4, rise: 0.76 },
  crownRepeat: 1.28,
  barkRepeat: 0.83,
  snag: { key: 7122, sides: 4, minimum: 5.2, height: 2.45, jitter: 0.65, reach: 1.24, bend: 0.16, fork: 0.11, thickness: 0.065, seat: 0.034, end: 0.009 },
  branchlets: 27,
  low: -0.62,
  high: 0.71,
  root: 0.79,
  length: [0.34, 0.654],
  turn: 0.41,
  lean: 0.16,
  tip: 0.29,
  width: 0.86,
  reach: 0.82,
  shadow: 0.53,
  light: 1.48,
  conifer: { tip: 0.078, width: 0.43, fall: 0.31 },
} as const
