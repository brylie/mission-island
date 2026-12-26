export const harborRoadLayout = {
  rampStemZ: -10,
  inland: [{ x: 10, z: 12 }, { x: 64, z: 12 }, { x: 64, z: 62 }],
  trim: 9.5,
} as const

// A short street of private homes between Harbor Road and the south shore, ending
// in a turning loop. Keep the loop clear of the volleyball court on the beach.
export const closeRoadLayout = {
  x: 2,
  loop: { x: 4, z: -26.7, radius: 4.7, segments: 192, segmentsPerSample: 6 },
} as const

// Wren's evening walk to the shared lawn. It crosses Harbor Road square to the traffic,
// then keeps to the grass north of Blue's lot.
export const wrenLawnWalk = [{ x: -13.2, z: -6.6 }, { x: -18.6, z: 3 }, { x: -29, z: 4.6 }] as const

export const depotLaneStart = { x: -55, z: -11 }
export const shellglassPoint = { x: 43.2, z: -31.4 }
export const splitstone = { x: 53.5, z: -20.8 }

// The west side of the market leaves space to carry baskets all the way
// round to the kitchen. The barrow turns off on High Street instead.
export const marketWalk = [{ x: 33.6, z: -3.4 }, { x: 33.6, z: 12 }] as const

export const starterTrailLayout = {
  farm: {
    name: 'Island Farm lane',
    surface: 'gravel',
    width: 4.1,
    trim: 5.2,
    points: [
      { x: -86.38, z: 65.69 },
      { x: -85.8, z: 81.7 },
      { x: -81.2, z: 96.6 },
      { x: -72.6, z: 105 },
      { x: -61.5, z: 108 },
      { x: -36, z: 108 },
      { x: -36, z: 127.2 },
    ],
  },
  machinery: { name: 'Tractor bay', surface: 'gravel', width: 3.8, trim: 1, points: [{ x: -41.2, z: 108 }, { x: -23, z: 108 }] },
  bells: { name: 'Two bells track', surface: 'desire', width: 1.42, trim: 2, points: [{ x: -36.05, z: 127.2 }, { x: -42.04, z: 128.75 }, { x: -53.08, z: 128.1 }, { x: -62.81, z: 128.1 }] },
  playground: {
    name: 'Schoolyard short cut',
    surface: 'desire',
    width: 1.18,
    trim: 1.36,
    points: [{ x: 24, z: 15.76 }, { x: 23.4, z: 22 }, { x: 23.13, z: 27.1 }, { x: 21.18, z: 30.68 }],
  },
  bleachers: {
    name: 'Crossing to the court',
    surface: 'desire',
    width: 1.05,
    trim: 1.59,
    points: [{ x: 28.95, z: 46 }, { x: 23.3, z: 45.31 }, { x: 20.01, z: 43.03 }, { x: 19.31, z: 42.44 }],
  },
  meadow: { name: 'Meadow slope path', width: 1.35, surface: 'desire', start: { x: -27, z: 8 }, rise: { x: -26.6, z: 17 }, trim: 1.8 },
  beach: { name: 'Beach trail', width: 2.6, surface: 'pavement', approach: [{ x: 35, z: 12 }, { x: 33.1, z: 4 }, { x: 29.6, z: -24.7 }], trim: 4 },
  juniper: {
    name: 'Juniper trail',
    width: 1.2,
    surface: 'desire',
    trim: 2,
    points: [
      { x: -48.55, z: -10.9 },
      { x: -48.55, z: -0.8 },
      { x: -49, z: 9 },
      { x: -52, z: 21 },
      { x: -54, z: 33 },
      { x: -54.5, z: 52 },
      { x: -54.5, z: 65.9 },
      { x: -53.45, z: 68 },
      { x: -54.5, z: 70 },
      { x: -54.8, z: 73 },
      { x: -54.65, z: 75.9 },
    ],
  },
  lookout: { name: 'Lookout trail', surface: 'gravel', width: 3.2, approach: [{ x: 17, z: 12 }, { x: 20, z: 22 }], trim: 4 },
  harbor: { name: 'Harbor trail', surface: 'gravel', width: 3.1, start: { x: -46, z: -11 }, end: { x: -44, z: -30 }, trim: 3 },
  // Wren's way to work, and the way on foot from the close to the ferry.
  close: {
    name: 'Bench path',
    surface: 'desire',
    width: 1.2,
    trim: 2,
    points: [{ x: 2, z: -19.7 }, { x: -14.6, z: -19.7 }, { x: -20.4, z: -13.8 }, { x: -24.7, z: -13.6 }],
  },
  // From Wren's gate to the Bench path. Feet have worn it down over the years.
  gate: {
    name: 'Gate path',
    surface: 'desire',
    width: 0.9,
    trim: 0.5,
    points: [{ x: -8.5, z: -17 }, { x: -8.5, z: -19.7 }],
  },
  splitstone: {
    name: 'Splitstone strand',
    surface: 'desire',
    width: 0.85,
    trim: 1,
    points: [{ x: 43.9, z: -26.0 }, { x: 44.8, z: -27.3 }, { x: 45.85, z: -28.25 }],
  },
  driftwood: {
    name: 'Driftwood shore walk',
    surface: 'desire',
    width: 1.1,
    trim: 1.1,
    points: [{ x: 30.1, z: -24.7 }, { x: 33.7, z: -26.1 }, { x: 35.65, z: -27.05 }],
  },
} as const

const sidewalkWidth = 1.55
const northZ = 15.76
const southZ = 8.24
const northEdge = northZ + sidewalkWidth / 2
const southEdge = southZ - sidewalkWidth / 2
export const seabrookWalkLayout = {
  fixed: [
    { name: 'North Seabrook pavement', width: sidewalkWidth, points: [{ x: 24, z: northZ }, { x: 53, z: northZ }] },
    { name: 'South Seabrook pavement', width: sidewalkWidth, points: [{ x: 26.4, z: southZ }, { x: 53, z: southZ }] },
    { name: 'South house walk', width: 1.5, points: [{ x: 39, z: southEdge }, { x: 39, z: 5.28 }] },
    { name: 'East house walk', width: 1.4, points: [{ x: 52, z: southEdge }, { x: 52, z: 5.28 }] },
    { name: 'Coral house walk', width: 1.1, points: [{ x: 26.4, z: southEdge }, { x: 26.4, z: 5.28 }] },
  ],
  northHouses: { width: 1.1, firstZ: northEdge, doors: [{ x: 35, z: 19.32 }, { x: 51.5, z: 19.32 }] },
}

export const greenRoadLayout = {
  points: [{ x: 64, z: 34 }, { x: 32, z: 34 }, { x: 32, z: 58 }, { x: 64, z: 58 }],
  trim: 11,
}

export const greenWalks = [
  { name: 'Library cut', width: 1.65, points: [{ x: 43.6, z: 16.5 }, { x: 43.6, z: 29.9 }, { x: 49, z: 29.9 }, { x: 49, z: 31 }] },
  { name: 'Green south walk', width: 1.65, points: [{ x: 49, z: 37 }, { x: 49, z: 46 }, { x: 61, z: 46 }] },
  { name: 'Green west walk', width: 1.65, points: [{ x: 35, z: 46 }, { x: 48, z: 46 }, { x: 48, z: 55 }] },
  { name: 'Cottage row', width: 1.55, points: [{ x: 33.5, z: 63 }, { x: 60.5, z: 63 }] },
  { name: 'Garden path', width: 1.55, points: [{ x: 69.55, z: 29 }, { x: 69.55, z: 56 }] },
  { name: 'Tea room path', width: 1.55, points: [{ x: 53, z: 15.76 }, { x: 57, z: 15.76 }, { x: 57, z: 29.9 }, { x: 49, z: 29.9 }] },
  { name: 'School gate', width: 1.35, points: [{ x: 23.3, z: 45.31 }, { x: 21.5, z: 46.1 }, { x: 21.5, z: 47.5 }] },
]
