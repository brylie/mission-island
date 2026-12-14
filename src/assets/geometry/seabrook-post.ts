// The narrow brass pockets mount on the fronts of existing buildings. Facing
// measures quarter turns from a wall looking south. No new solid on a walk.
export const brassPockets = {
  post: { x: 37.23, z: 19.23, facing: 0, name: 'the clock hall' },
  school: { x: 23.61, z: 15.73, facing: 0, name: 'the schoolhouse west of the clock' },
  clinic: { x: 49.48, z: 5.37, facing: 2, name: 'the clinic across the street' },
  tea: { x: 51.38, z: 19.13, facing: 0, name: 'the tea room east of the clock' },
  keeper: { x: 71.23, z: 53.55, facing: 1, name: 'the tower house on the east walk' },
  baker: { x: 71.23, z: 36.55, facing: 1, name: 'the red-roofed bakery on the east walk' },
  weaver: { x: 45.18, z: 65.73, facing: 0, name: 'the twin dormers on Cottage Row' },
  gardener: { x: 38.76, z: 65.23, facing: 0, name: 'the green veranda on Cottage Row' },
} as const

export const brassModel = {
  y: 1.33,
  slot: [0.63, 0.3, 0.26],
  lid: [0.71, 0.075, 0.36],
  flap: [0.43, 0.064, 0.062],
  handle: [0.12, 0.13, 0.079],
  opening: 0.038,
  projection: 0.14,
  sill: 0.19,
  angle: -0.18,
  paint: '#236275',
  letter: '#efdbb2',
  brass: '#d99d4e',
  card: [0.38, 0.27, 0.043],
  delivery: 0.37,
  tilt: 0.18,
} as const
