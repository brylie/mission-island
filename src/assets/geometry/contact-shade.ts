// Half extents and the outward falloff in metres. Diffuse contact survives Low
// and overcast skies, so the sun can move freely without lifting the scenery.
export const groundContact = {
  hoof: { range: 17, width: 0.063, body: 0.31, blur: 0.3, dim: 0.57, dark: 0.64, split: 0.014, depth: 0.016, edge: 0.019, turn: 0.14 },
  lift: 0.012,
  land: 0.55,
  boulder: { fill: 0.245, dark: 0.55, edge: 0.43, steps: 4, breathe: 0.019 },
  wall: { edge: 0.83, dark: 0.41 },
  trunk: { half: 0.14, edge: 0.64, dark: 0.46 },
  crown: { radius: 0.18, depth: 0.77, edge: 1.15, dark: 0.18 },
  flower: { half: 0.29, edge: 0.44, dark: 0.28 },
  station: { half: 0.27, edge: 0.39, dark: 0.43 },
  runner: { edge: 0.161, dark: 0.58 },
  fitting: { edge: 0.55, dark: 0.35 },
  walk: { lift: 0.011, fade: 0.41, range: 48, step: 0.16, heel: 0.071, toe: 0.138, edge: 0.127, body: 0.38, soft: 0.34, dark: 0.5, shade: 0.32 },
} as const
