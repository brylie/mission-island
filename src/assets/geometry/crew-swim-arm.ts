type ShoulderRing = readonly [y: number, x: number, z: number, halfWidth: number, halfDepth: number]

export const swimShoulder = {
  sides: 20,
  softness: 0.93,
  rings: [
    [-0.201, 0.034, -0.021, 0.081, 0.091],
    [-0.175, 0.018, -0.024, 0.086, 0.095],
    [-0.131, -0.004, -0.030, 0.087, 0.098],
    [-0.089, -0.026, -0.034, 0.089, 0.104],
    [-0.049, -0.057, -0.035, 0.090, 0.110],
    [-0.027, -0.072, -0.034, 0.092, 0.116],
    [-0.006, -0.086, -0.032, 0.091, 0.116],
    [0.011, -0.102, -0.031, 0.090, 0.113],
    [0.027, -0.121, -0.032, 0.088, 0.109],
    [0.042, -0.148, -0.033, 0.073, 0.093],
  ] satisfies readonly ShoulderRing[],
  canvas: { sideShift: 0.080, drop: 0.087, tangent: [0.435, -0.012, 0.01] },
  entry: { sideShift: 0.080, drop: 0.045, tangent: [0.432, -0.058, 0.007] },
  exitTangentY: -0.309,
} as const
