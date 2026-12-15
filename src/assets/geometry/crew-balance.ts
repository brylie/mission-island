// Joint angles in radians. All travel remains in the host's walk cycle.
// Body offsets are relative to the hip so the boots and interaction origin stay put.
export const balance = {
  dip: 0.051,
  lean: 0.22,
  twist: 0.196,
  roll: 0.09,
  idle: { twist: 0.061, beat: 0.84, roll: 0.026, shift: 0.011, glance: 0.012, phase: 1.94 },
  travel: { pitch: 0.056, step: 0.79, elbow: 0.72, side: 0.062, trail: 0.032, speed: 1.64 },
  bench: { bend: 1.445, thigh: -1.395, hip: 0.134, lean: 0.063, elbow: 1.028, arm: -0.253, side: -0.498, curl: 0.134, gesture: 0.31, glance: 0.17, listen: 0.569, soft: 0.092, swing: 0.108, pace: 2.12, angle: -0.142, gather: 0.016, lift: 0.83 },
  rest: { elbow: 0.431, arm: 0.183, side: -0.176, easy: 0.106, change: 0.181, angle: 0.022 },
  air: { bend: 0.66, hip: 0.39, arm: -0.72, elbow: 0.27, side: 0.46 },
  box: { crouch: 0.078, settle: -0.093, pitch: 0.168, counter: -0.095, elbow: 0.58, arm: -0.985, wind: 0.495, follow: -1.96, side: 0.138, shift: 0.007 },
  trace: { crouch: 0.079, lean: 0.39, roll: 0.10, elbow: 0.35, arm: 1.23, side: 0.205, other: -0.37, reach: 0.185 },
  tool: { elbow: 0.42, arm: -1.13, inward: -0.03 },
  palm: { arm: -0.317, elbow: 1.08, side: -0.264 },
  lift: { elbow: 0.49, arm: -1.55, side: 0.21 },
  chat: { pause: 2.45, space: 0.39, arm: -0.49, side: 0.16, elbow: 0.71, vary: 0.22, artist: 4, show: 1.18, open: -0.82 },
  water: { rotation: 0.108, curl: 0.51, bend: 0.61, turn: 0.34, shift: 0.16, rest: 0.43, skim: 0.28, stroke: 0.11, hand: 0.29, glance: 0.51, calm: 0.31, trail: 0.24 },
  crank: { elbow: 0.64, arm: -0.71, side: -0.16, spin: 0.36, lean: 0.343 },
  stoop: { low: 0.222, arm: -1.32, lean: 0.78, elbow: 0.224, side: -0.221, to: 1.51, aside: 0.215, roll: -0.09, face: 0.139 },
  barrow: -1.15,
  look: { walk: 0.62, spot: 0.65, air: -0.06, rope: -0.14, cargo: 0.07 },
} as const
