// One entry for each evening, unchanged across midnight. A double circuit
// alternates pearl and rose. Angles in radians, hours on the island clock.
export const almanac = {
  phases: ['Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent', 'New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous'],
  cycles: 2,
  east: 0.391,
  tilt: 0.452,
  veil: 0.88,
  firstLight: 0.13,
  ground: 0.15,
  direct: 0.48,
  darkness: 0.25,
  fill: 0.09,
  haze: 0.082,
  rose: [1, 0.559, 0.478],
  pearl: [0.821, 0.914, 1],
  ambient: [0.445, 0.578, 0.884],
} as const
