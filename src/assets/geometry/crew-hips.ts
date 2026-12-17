// The last row of each trouser leg meets the upper pattern at this cut.
// The final weight on each row blends from the thigh to the shared waist.
export const thighJoin = [-0.147, -0.032, 0.009, 0.133, 0.146] as const
const upper = [
  [-0.142, -0.031, 0.009, 0.136, 0.15, 0.1],
  [-0.130, -0.030, 0.006, 0.140, 0.156, 0.23],
  [-0.119, -0.029, 0.003, 0.143, 0.160, 0.40],
  [-0.109, -0.028, -0.001, 0.145, 0.162, 0.60],
  [-0.102, -0.027, -0.004, 0.145, 0.164, 0.80],
] as const

export const crewHips = {
  sides: 24,
  softness: 0.90,
  hip: { y: 0.752, z: -0.006, width: 0.273, depth: 0.172, drop: 0.142, curve: 0.71, sitting: 1.4, seat: 0.045, sweep: 0.082 },
  twill: [
    [-0.153, -0.032, 0.009, 0.129, 0.142, 0],
    [...thighJoin, 0],
    ...upper,
  ],
  suit: [
    [-0.199, -0.032, 0.009, 0.097, 0.105, 0],
    [-0.201, -0.032, 0.009, 0.112, 0.123, 0],
    [-0.197, -0.032, 0.009, 0.118, 0.131, 0],
    [-0.178, -0.032, 0.009, 0.123, 0.136, 0],
    [...thighJoin, 0],
    ...upper,
  ],
  waist: [
    [0.778, 0.268, 0.167, -0.004],
    [0.818, 0.249, 0.148, -0.006],
    [0.841, 0.234, 0.137, -0.006],
  ],
} as const
