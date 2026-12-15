export const canopyDappleGrid = { width: 10, depth: 8, divisions: 28, studioLift: 0.025, islandLift: 0.04 } as const
export const reedStudyModel = {
  seed: 19335,
  blades: 32,
  width: 2.6,
  depth: 1.7,
  length: { base: 0.56, spread: 0.97 },
  bladeWidth: { base: 0.044, spread: 0.068, edges: 0.25, belly: 0.81, point: 0.92 },
  sections: 5,
  bend: 0.45,
  bendDrop: 0.3,
} as const
export const foldingFlowers = {
  seed: 8765,
  count: 15,
  width: 3.5,
  depth: 2.4,
  height: { min: 0.21, spread: 0.224 },
  stalk: { top: 0.007, bottom: 0.014, sides: 5, color: '#578044' },
  center: { size: [0.049, 0.032, 0.049], sides: 6, color: '#c98235' },
  leaf: { skew: 1.314, rise: 0.078, turn: 0.11, mid: 0.43, offset: 0.088, span: [0.058, 0.0045, 0.024], edges: 6 },
  petals: { count: 6, angleJitter: 0.14, mid: 0.047, span: [0.046, 0.0058, 0.032], rise: 0.022, turn: -0.024, lip: 0.009, edges: 9, cream: [1, 0.91, 0.56] },
} as const
export const footprintModel = { width: 0.31, length: 0.48, halfTrack: 0.117, toeOut: 0.59 } as const

export const rainCanvas = {
  grid: { width: 3.35, depth: 2.1, divisions: 28, height: 2.18, slope: 0.19 },
  posts: { x: [-1.66, 1.66], z: 1.04, lowY: 0.98, highY: 1.18, width: 0.069, lowHeight: 1.98, highHeight: 2.38, color: '#566457' },
  rail: { z: [-1.05, 1.05], height: 2.176, size: [3.46, 0.061, 0.068], color: '#756854' },
} as const
export const parallaxWindow = {
  pane: { width: 0.958, height: 0.766 },
  upright: { x: [-0.56, 0.56], z: 0.028, size: [0.14, 0.96, 0.12], color: '#e7cda1' },
  crossbar: { y: [-0.475, 0.475], z: 0.022, size: [1.25, 0.11, 0.14], color: '#dfc89e' },
  mullion: { z: -0.013, size: [0.04, 0.85, 0.04], color: '#d4bf97' },
  walls: { x: [-0.93, 0.93], z: 0.18, size: [0.65, 2.1, 0.24], color: '#71958e' },
} as const
export const roadsideReflectors = {
  x: [-1.2, -0.15, 0.9, 1.95],
  heading: 1.52,
  body: { y: 0.028, size: [0.162, 0.046, 0.113], color: '#827a5a' },
  lens: { xInset: 0.058, y: 0.033, z: -0.003, width: 0.14, height: 0.026 },
} as const
export const ropeCoil = {
  lengthSegments: 132,
  sides: 12,
  turns: 3,
  radius: 0.67,
  taper: 0.21,
  strandRadius: 0.075,
  floor: 0.095,
  rise: 0.36,
} as const
