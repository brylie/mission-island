type Ellipsoid = readonly [x: number, y: number, z: number, diameterX: number, diameterY: number, diameterZ: number]

export const hareGeometry = {
  segments: 6,
  torso: [0, 0.05, 0, 0.33, 0.25, 0.78] satisfies Ellipsoid,
  head: [0, 0.18, 0.23, 0.29, 0.35, 0.35] satisfies Ellipsoid,
  ears: {
    x: 0.071,
    pitchRad: -0.24,
    base: { y: 0.39, z: 0.19, size: [0.08, 0.28, 0.095] },
    tip: { y: 0.484, z: 0.167, size: [0.061, 0.095, 0.071], color: '#494039' },
  },
} as const
