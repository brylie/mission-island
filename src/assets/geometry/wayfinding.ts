// Approached from the cottages. Headings are radians clockwise from north.
// The signed verges leave the unmarked path beyond the ford for explorers.
export const forks = [
  { x: -6, z: 10, heading: 0.81, out: '↰  FIRE ROAD', back: 'DEPOT  ↑' },
  { x: -261, z: 232, heading: -0.83, out: 'CAIRN  ↗', back: 'HARBOR  ↑' },
  { x: -277, z: 281, heading: -0.26, out: '↰  WEST TRACK', back: 'SEABROOK  ↑' },
  { x: -419, z: 239, heading: -1.72, out: 'ALDER FORD', back: 'FIRE ROAD  ↑' },
] as const

export const fingerpost = {
  reach: 71,
  post: [0.126, 2.63, 0.135],
  height: 1.15,
  cap: [0.18, 0.073, 0.172],
  crown: 2.465,
  wood: '#754631',
  cream: '#e2c693',
  strap: [0.139, 0.102, 0.15],
  stripe: 1.32,
  belt: 1.18,
  ochre: '#cb682f',
  paint: '#214641',
  board: [2.78, 0.621, 0.17],
  boardY: 1.945,
  print: {
    left: -1.351,
    right: 1.351,
    foot: 1.667,
    head: 2.223,
    depth: 0.088,
    indices: [0, 1, 2, 0, 2, 3],
    uv: [0, 0, 1, 0, 1, 1, 0, 1],
    width: 512,
    height: 128,
    base: 84,
    font: 'bold 61px sans-serif',
    white: '#fff2d6',
    glow: 0.17,
  },
} as const
