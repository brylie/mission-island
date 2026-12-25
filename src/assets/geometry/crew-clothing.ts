// Contour rows run from low to high. Their widths and depths are semiaxes.
// For limbs, lateral offsets describe the positive-X side before mirroring.
type Contour = readonly [height: number, x: number, z: number, halfWidth: number, halfDepth: number]

const lowerLegX = -0.032
// The stride solver uses both contact rings. Keep the highest toe and
// furthest heel on the second one, with the instep rising behind it.
const forefoot = [
  [-0.677, lowerLegX, 0.045, 0.085, 0.13],
  [-0.654, lowerLegX, 0.053, 0.10, 0.143],
  [-0.645, lowerLegX, 0.051, 0.099, 0.141],
  [-0.637, lowerLegX, 0.044, 0.095, 0.133],
  [-0.631, lowerLegX, 0.033, 0.092, 0.120],
  [-0.621, lowerLegX, 0.020, 0.087, 0.105],
] as const satisfies readonly Contour[]

// Continue below the shoe lining so the ankle stays seated during toe-off.
const ankle = [
  [-0.607, lowerLegX, 0.007, 0.080, 0.087],
  [-0.593, lowerLegX, 0, 0.074, 0.074],
  [-0.579, lowerLegX, -0.003, 0.071, 0.066],
  [-0.566, lowerLegX, -0.005, 0.070, 0.061],
  [-0.550, lowerLegX, -0.006, 0.066, 0.059],
  [-0.532, lowerLegX, -0.006, 0.066, 0.061],
] as const satisfies readonly Contour[]

export const barefoot = {
  sides: 36,
  pad: [-0.670, lowerLegX, 0.046, 0.094, 0.135],
  ankle: -0.55,
  arch: { center: 0.037, span: 0.068, low: 0.007, high: 0.023, taper: 0.18 },
  heelTaper: 0.23,
  toeSweep: 0.045,
  toe: {
    start: 0.100,
    length: 0.061,
    inside: -0.46,
    width: 0.32,
    crease: -0.22,
    creaseWidth: 0.185,
    rise: 0.009,
    slope: 0.015,
    lengthen: 0.008,
    cleft: 0.012,
    top: -0.624,
  },
  softness: 0.86,
} as const

const lowerCalf = [
  [-0.507, lowerLegX, -0.005, 0.070, 0.067],
  [-0.466, lowerLegX, -0.008, 0.079, 0.081],
] as const satisfies readonly Contour[]
const cuff = [...lowerCalf, [-0.427, lowerLegX, -0.004, 0.083, 0.082]] as const
const calf = [
  ...lowerCalf,
  [-0.426, lowerLegX, -0.015, 0.090, 0.096],
  [-0.409, lowerLegX, -0.016, 0.094, 0.100],
  [-0.393, lowerLegX, -0.015, 0.096, 0.102],
  [-0.379, lowerLegX, -0.012, 0.096, 0.102],
  [-0.365, lowerLegX, -0.009, 0.096, 0.101],
  [-0.343, lowerLegX, -0.003, 0.094, 0.099],
  [-0.326, lowerLegX, 0.003, 0.092, 0.098],
  [-0.313, lowerLegX, 0.008, 0.093, 0.099],
  [-0.302, lowerLegX, 0.010, 0.094, 0.101],
  [-0.289, lowerLegX, 0.011, 0.095, 0.102],
  [-0.272, lowerLegX, 0.010, 0.096, 0.102],
  [-0.249, lowerLegX, 0.009, 0.098, 0.102],
  [-0.214, lowerLegX, 0.008, 0.101, 0.106],
  [-0.174, lowerLegX, 0.009, 0.104, 0.111],
] as const satisfies readonly Contour[]

// Height of the hip joint above the soles.
// Source patterns share a waist. Lengthen only the inseam above the ankle.
export const patternHip = 0.68
export const rise = 0.106
export const crewHipHeight = patternHip + rise
export const cut = { width: 0.675, depth: 0.738, ankle: 0.112, patternKnee: 0.305, knee: 0.362, leg: 0.686, calf: 0.861, stance: 0.123 } as const

export const crewLegClothing = {
  pivot: { x: cut.stance, y: crewHipHeight, z: 0.02 },
  trouserLeg: [
    [-0.465, lowerLegX, 0, 0.108, 0.111],
    [-0.415, lowerLegX, -0.002, 0.114, 0.116],
    [-0.372, lowerLegX, -0.008, 0.116, 0.121],
    [-0.348, lowerLegX, -0.005, 0.114, 0.119],
    [-0.328, lowerLegX, 0, 0.110, 0.118],
    [-0.312, lowerLegX, 0.003, 0.106, 0.117],
    [-0.298, lowerLegX, 0.006, 0.106, 0.117],
    [-0.282, lowerLegX, 0.008, 0.108, 0.118],
    [-0.263, lowerLegX, 0.009, 0.112, 0.119],
    [-0.244, lowerLegX, 0.011, 0.117, 0.125],
    [-0.213, lowerLegX, 0.013, 0.124, 0.137],
  ],
  trouserHem: [
    [-0.475, lowerLegX, 0.001, 0.112, 0.116],
    [-0.469, lowerLegX, 0, 0.122, 0.125],
    [-0.406, lowerLegX, -0.001, 0.124, 0.126],
    [-0.402, lowerLegX, -0.001, 0.115, 0.118],
  ],
  deckShorts: [
    [-0.222, lowerLegX, 0.009, 0.119, 0.131],
    [-0.170, lowerLegX, 0.012, 0.125, 0.142],
  ],
  shortCuff: [
    [-0.237, lowerLegX, 0.008, 0.118, 0.132],
    [-0.230, lowerLegX, 0.009, 0.124, 0.138],
    [-0.193, lowerLegX, 0.011, 0.127, 0.143],
  ],
  boot: [
    [-0.646, lowerLegX, 0.044, 0.119, 0.174],
    [-0.624, lowerLegX, 0.05, 0.126, 0.181],
    [-0.585, lowerLegX, 0.058, 0.123, 0.177],
    [-0.554, lowerLegX, 0.038, 0.118, 0.159],
    [-0.521, lowerLegX, 0.007, 0.107, 0.124],
    [-0.445, lowerLegX, -0.005, 0.102, 0.103],
  ],
  bootOutsole: {
    contour: [
      [-0.678, lowerLegX, 0.044, 0.116, 0.171],
      [-0.67, lowerLegX, 0.044, 0.121, 0.178],
      [-0.645, lowerLegX, 0.044, 0.123, 0.177],
    ],
    softness: 0.71,
  },
  bareFoot: [...forefoot, ...ankle, ...cuff],
  shodAnkle: [...ankle, ...cuff],
  swimCalf: [...ankle, ...calf],
  swimBareFoot: [...forefoot, ...ankle, ...calf],
} as const

// Shared open section on the hand side of the sleeve.
const wristEdge = [-0.4715, 0.0567, -0.0015, 0.0348, 0.0445] as const

export const crewArmClothing = {
  pivot: { x: 0.36, y: 1.19, z: 0.03 },
  elbow: { x: 0.0351, y: -0.2637, z: -0.0103 },
  sleeve: [
    [-0.1816, 0.0243, -0.0148, 0.0587, 0.0723],
    [-0.1613, 0.0189, -0.0177, 0.0607, 0.0753],
    [-0.1391, 0.0101, -0.0192, 0.0601, 0.0745],
    [-0.1169, 0.0054, -0.0207, 0.0607, 0.0768],
    [-0.0918, -0.0027, -0.0236, 0.0614, 0.0782],
    [-0.0696, -0.0121, -0.0251, 0.0621, 0.0812],
    [-0.0473, -0.0243, -0.0266, 0.0628, 0.0841],
    [-0.0251, -0.0371, -0.0273, 0.0641, 0.0871],
    [-0.0039, -0.052, -0.0266, 0.0641, 0.0871],
    [0.0145, -0.0682, -0.0251, 0.0648, 0.0886],
    [0.0328, -0.0837, -0.0244, 0.0641, 0.0871],
    [0.0502, -0.0999, -0.0221, 0.056, 0.0716],
  ],
  cuff: [
    [-0.2135, 0.0277, -0.0133, 0.0554, 0.0664],
    [-0.2096, 0.0277, -0.0133, 0.0607, 0.0738],
    [-0.2009, 0.027, -0.014, 0.0635, 0.0768],
    [-0.17, 0.0223, -0.0162, 0.0648, 0.0797],
    [-0.1604, 0.0196, -0.0177, 0.0641, 0.079],
    [-0.1575, 0.0189, -0.0177, 0.0601, 0.0731],
  ],
  underCuff: -0.4226,
  forearm: [
    wristEdge,
    [-0.4376, 0.054, -0.003, 0.0386, 0.048],
    [-0.3968, 0.0513, -0.0044, 0.0429, 0.0516],
    [-0.3534, 0.0466, -0.0066, 0.0473, 0.0553],
    [-0.3222, 0.0432, -0.0081, 0.049, 0.0564],
    [-0.2922, 0.0392, -0.0096, 0.0493, 0.0561],
    [-0.2637, 0.0351, -0.0103, 0.0479, 0.0546],
    [-0.2425, 0.0317, -0.0118, 0.0493, 0.0576],
    [-0.2193, 0.0277, -0.0133, 0.052, 0.0627],
  ],
  underRoll: [-0.1855, 0.0223, -0.0162, 0.0527, 0.0642],
} as const

export const crewShirt = {
  torso: [
    [0.75, 0, 0.001, 0.290, 0.193],
    [0.777, 0, 0.001, 0.292, 0.197],
    [0.813, 0, 0, 0.286, 0.196],
    [0.889, 0, -0.006, 0.268, 0.187],
    [0.929, 0, -0.009, 0.263, 0.183],
    [1.061, 0, -0.012, 0.275, 0.19],
    [1.077, 0, -0.012, 0.276, 0.189],
    [1.084, 0, -0.012, 0.276, 0.189],
    [1.093, 0, -0.013, 0.277, 0.188],
    [1.17, 0, -0.015, 0.281, 0.182],
    [1.214, 0, -0.013, 0.303, 0.163],
    [1.246, 0, -0.012, 0.261, 0.155],
    [1.26, 0, -0.009, 0.217, 0.134],
    [1.281, 0, 0.002, 0.135, 0.111],
  ],
  yoke: { seam: 1.084, high: 1.093, crease: 0.85, shoulder: 0.953, breadth: 0.13 },
  neckband: [[1.211, 0, 0.002, 0.146, 0.121], [1.258, 0, -0.005, 0.147, 0.115], [1.299, 0, -0.004, 0.121, 0.11]],
  // The collar turns across the sloped shoulder into the neckband.
  // Rows give height, inner x/z, outer x/z and the roll of the folded cloth.
  collar: {
    sides: 16,
    rows: [
      [1.173, 0.111, 0.159, 0.119, 0.157, 0.004],
      [1.182, 0.097, 0.164, 0.125, 0.154, 0.007],
      [1.207, 0.062, 0.165, 0.143, 0.143, 0.011],
      [1.232, 0.034, 0.158, 0.157, 0.126, 0.013],
      [1.247, 0.028, 0.148, 0.161, 0.113, 0.014],
      [1.261, 0.032, 0.135, 0.154, 0.096, 0.014],
      [1.278, 0.045, 0.12, 0.14, 0.067, 0.014],
      [1.294, 0.055, 0.101, 0.125, 0.038, 0.013],
      [1.299, 0.069, 0.091, 0.112, 0.04, 0.006],
    ],
  },
  linenInset: {
    rows: [
      [1.215, 0, 0.148, 0.009, 0.005],
      [1.231, 0, 0.146, 0.033, 0.009],
      [1.245, 0, 0.14, 0.054, 0.011],
      [1.26, 0, 0.124, 0.059, 0.01],
      [1.275, 0, 0.113, 0.067, 0.01],
      [1.279, 0, 0.108, 0.065, 0.009],
    ],
    color: '#ecd6ac',
  },
  pocket: {
    contour: [[0.921, -0.136, 0.153, 0.043, 0.016], [0.94, -0.136, 0.150, 0.067, 0.025], [1.033, -0.136, 0.149, 0.068, 0.027]],
    z: 0.011,
    heading: -0.035,
  },
  placket: {
    path: [[0.033, 0.788, 0.197, 0.003, 0.002], [0.033, 0.878, 0.183, 0.004, 0.003], [0.033, 0.94, 0.174, 0.004, 0.003], [0.033, 1.056, 0.177, 0.004, 0.003], [0.033, 1.149, 0.169, 0.004, 0.003], [0.033, 1.199, 0.156, 0.002, 0.002]],
    normal: [0, 0, 1],
    sides: 6,
  },
  buttons: {
    placements: [[0.824, 0.198], [0.932, 0.179], [1.044, 0.181], [1.157, 0.170]],
    x: 0.004,
    diameter: 0.04,
    depth: 0.018,
    segments: 10,
  },
} as const

// Body-space cross sections. The throat rounds forward into the underside
// of the chin, while the nape rises behind it into the base of the skull.
export const crewExposedSkin = {
  collar: [
    [1.250, 0, -0.003, 0.145, 0.104],
    [1.273, 0, -0.003, 0.134, 0.104],
  ],
  swimCollarbone: [
    [1.154, 0, -0.013, 0.247, 0.138],
    [1.199, 0, -0.017, 0.286, 0.141],
    [1.230, 0, -0.017, 0.283, 0.126],
    [1.252, 0, -0.013, 0.261, 0.116],
    [1.269, 0, -0.008, 0.226, 0.105],
    [1.280, 0, -0.004, 0.177, 0.098],
  ],
  neck: [
    [1.293, 0, -0.004, 0.116, 0.100],
    [1.305, 0, -0.004, 0.100, 0.092],
    [1.318, 0, -0.002, 0.090, 0.088],
    [1.330, 0, 0.000, 0.085, 0.084],
    [1.340, 0, 0.004, 0.084, 0.083],
    [1.348, 0, 0.009, 0.085, 0.084],
    [1.355, 0, 0.015, 0.087, 0.088],
    [1.361, 0, 0.026, 0.091, 0.098],
    [1.369, 0, 0.037, 0.097, 0.111],
    [1.380, 0, 0.042, 0.107, 0.118],
    [1.394, 0, 0.041, 0.118, 0.121],
    [1.413, 0, 0.039, 0.128, 0.122],
    [1.433, 0, 0.036, 0.132, 0.121],
    [1.452, 0, 0.034, 0.124, 0.109],
  ],
  softness: 0.97,
  sides: 36,
  bend: { collar: 1.296, skull: 1.402 },
  shade: { start: 1.310, end: 1.367, occlusion: 0.18, warmth: 0.026, nape: 0.085, front: 0.070 },
} as const
