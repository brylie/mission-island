// Approached from the cottages. Headings are radians clockwise from north.
// The signed verges leave the unmarked path beyond the ford for explorers.
export const highRoadPosts = [
  { x: -311, z: 303, heading: -1.93, out: 'WESTFELL  ↱', back: '↰  WESTFELL' },
  { x: -325, z: 347, heading: 0.35, out: '↰  WESTFELL', back: 'WESTFELL  ↱' },
  { x: -768.5, z: 448.75, heading: -0.85, out: '↖  LOOKOUT', back: 'LOOKOUT  ↗' },
  { x: -340.5, z: 359.25, heading: 2.4, out: 'HARBOR  ↱', back: 'HEADWATERS' },
  { x: -324.75, z: 308, heading: 3, out: '↰  HARBOR', back: 'HEADWATERS' },
] as const

export const forks = [
  ...highRoadPosts,
  { x: -6.5, z: 10.6, heading: 0.81, out: '↰  FIRE ROAD', back: 'DEPOT  ↑' },
  { x: -261, z: 232, heading: -0.83, out: 'CAIRN  ↗', back: 'HARBOR  ↑' },
  { x: -277, z: 281, heading: -0.26, out: '↰  WEST TRACK', back: 'SEABROOK  ↑' },
  { x: -419, z: 239, heading: -1.72, out: 'ALDER FORD', back: 'FIRE ROAD  ↑' },
] as const

export const fingerpost = {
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
    borderX: 7,
    borderY: 7,
    width: 512,
    height: 128,
    base: 84,
    font: 'bold 61px sans-serif',
    white: '#fff2d6',
    glow: 0.17,
  },
} as const
