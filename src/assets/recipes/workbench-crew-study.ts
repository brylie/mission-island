export const crewStudyStage = {
  duration: 2.4,
  headroom: 1.45,
  framing: {
    angle: 0.705,
    crateAngle: 0.256,
    crateLead: 0.34,
    beta: 1.425,
    radius: 3.24,
    height: 0.985,
    jumpAngle: 0.44,
    clearance: { width: 470, height: 350, limit: 1.19 },
    jumpRadius: 4.86,
    jumpHeight: 1.62,
    aspect: 0.76,
  },
  skiff: { y: 0.44, harborOffsetX: -6 },
  seabrook: { x: 39, z: 16 },
  glance: [0, -0.65, 0.65, 0.01],
  stride: [1, 0.2, 1.4, 0.05],
  extinguisher: { reach: 0.8, reachChange: 0.2, reachRate: 4 },
  throw: { release: 1.12, followThrough: 1.39 },
  jump: { launch: 0.6, airborneHeight: 0.08 },
  paddle: { beatsPerLoop: 4 },
} as const

export const crewTurnaroundReview = {
  angles: {
    turnaround: { alpha: Math.PI / 2, x: 0.209 },
    profile: { alpha: 0.015, x: 0.484 },
    back: { alpha: -Math.PI / 2, x: 0.788 },
  },
  camera: { beta: 1.51, radius: 2.85, target: [0, 0.93, 0] },
  time: 0.4,
} as const

// Narrow portrait lens keeps the outside faces close to the same projection
// as the middle one. The aspect ratios reserve space for hair and headwear.
export const portraitStage = {
  duration: 7,
  height: 1.59,
  radius: 4.1,
  fov: 0.135,
  single: 0.9,
  lineup: 2.98,
  spacing: 0.56,
  distances: {
    aspect: 2.45,
    positions: [0.333, -0.164, -0.478],
    nominalHead: 0.51,
    talking: 85,
    walking: 38,
    maxScale: 0.48,
    margin: 31,
    spacing: 61,
    bottom: 58,
  },
  lift: 0.054,
  crop: 1.374,
  soloLift: 0.014,
  fill: 0.08,
  captions: { maxTilt: 0.18, forward: 0.89, margin: 52, spacing: 106, bottom: 82 },
} as const
