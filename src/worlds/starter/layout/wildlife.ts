export const starterWildflowerMeadows = {
  seed: 64286,
  patches: [[-31, 18], [-17, 29], [28, -25], [37, -23]],
  samplesPerPatch: 23,
  patchWidthM: 11,
  patchDepthM: 7,
  inlandLimit: 0.93,
} as const

export const starterUnderstorySites = {
  juniper: { groveOffsetX: 2, groveOffsetZ: 1, radiusM: 12 },
  mirrorPool: { radiusM: 16 },
  driftwood: { x: 39, z: -26.0, radiusM: 5.8, samples: 175, density: 0.52 },
  samplesPerSite: 105,
  ring: { innerRatio: 0.68, widthRatio: 0.5 },
} as const

export const coastalForagers = {
  seedOffset: 83271,
  home: { radius: 2.25, z: 2.4, phaseRange: 7 },
  separation: { range: 0.48, minimumDistance: 0.001, gain: 3 },
  roaming: { turnRate: 0.18, xDrift: 0.55, xDriftRate: 0.24, xOrbit: 0.38, zDrift: 0.36, zDriftRate: 0.20, zOrbit: 0.29 },
  limits: { maxStepSeconds: 0.12, seekGapSeconds: 0.5, stageRadius: 7.55 },
  walker: { offstage: 20, alertRange: 2.15 },
  gait: { minimumGap: 0.17, stepThreshold: 0.15, turnSpeed: 4, fleeSpeed: 0.94, walkSpeed: 0.34, phasePerMetre: 2.6 },
} as const

// Metres along a contour just above the wash. Cells nominate a feeding run,
// never a fence for the animals.
export const strand = {
  span: 32,
  inset: 4,
  step: 4,
  cache: 256,
  coastBand: 0.49,
  level: 0.135,
  clearance: 0.5,
  aimRadius: 0.34,
  minRise: 0.045,
  maxRise: 0.62,
  slopeProbe: 0.55,
  search: 2,
  refinements: 6,
  segments: 4,
  pace: 0.94,
  maxStep: 0.91,
  minimum: 0.018,
  maximum: 0.38,
  dockGap: 32,
  reach: 38,
  occupied: 0.53,
  pair: 0.62,
  seed: 782,
  cycle: 6.7,
  wait: 0.44,
  offset: 1.77,
  excursion: 1.18,
  nudge: 0.19,
  sidestep: 0.75,
  flightLight: 0.09,
  reluctance: 0.22,
  watch: 6.35,
  paceBias: 0.15,
  easterly: 0.46,
  seaward: 1.13,
  turns: 0.23,
  pause: 0.28,
  check: 1.5,
} as const

export const driftwoodSandpipers = {
  seed: 1806,
  count: 6,
  firstBearing: 5.296,
  bearingSpacing: 0.021,
  bearingWander: 0.008,
  inlandRadius: 0.986,
  crossShoreWander: 0.006,
  crossShoreSpacing: 0.003,
} as const

export const starterOffshoreSchools = {
  bearingsRad: [-2.17, 1.19],
  coastRelativeRadius: 1.06,
} as const

export const starterBatFlock = {
  center: { x: -13, y: 5, z: 24 },
  treeSearch: { westX: -14, eastX: -5, southZ: 13 },
  treeHeightRatio: 1.025,
  fallbackRoost: { x: -9, y: 1, z: 20 },
  range: 9,
  count: 3,
  color: '#6f677e',
} as const

export const tidalShelfView = { x: -434.3, z: 216 }
export const kelpCove = { x: 35, z: -43 }
export const alderMarsh = {
  shelf: { x: -434, z: 211 },
  outlet: { x: -428, z: 230 },
  reed: { x: -425.6, z: 227.3 },
  refuges: [{ x: -424, z: 227.5 }, { x: -429.7, z: 228.9 }, { x: -422.4, z: 227.4 }],
  quietBanks: [{ x: -441.45, z: 262.25 }, { x: -422, z: 258.1 }],
  seed: 782,
}

// Guarantors of a good listening place. Local trees decide the actual
// arrival points, including after a road edit. Other woods seed themselves.
export const listeningPlaces = [
  { id: 'westfell', x: -789, z: 416, seed: 45, deer: true },
  { id: 'alder', x: -448, z: 246, seed: 79, deer: false },
] as const

export const listeningViews = [
  { id: 'trunk-view', label: 'Westfell · south shoulder', point: { x: -781.5, z: 414.07 }, heading: -2.63 },
  { id: 'limb-view', label: 'Westfell · north shoulder', point: { x: -778.91, z: 423.18 }, heading: -0.89 },
] as const

// Distances in metres, time in simulation seconds. Only the admission roll
// looks at the survey lattice. A traveller keeps a position in world metres.
export const woodland = {
  ground: {
    side: 64,
    cell: 4,
    wake: 105,
    canopyRange: 25,
    maxTrees: 6,
    minSpacing: 4,
    maxSlope: 0.46,
    rockLimit: 0.6,
    seed: 18374,
    density: 0.76,
    margin: 135,
    step: 143,
    scatter: 65,
    west: -1090,
    east: -65,
    south: 157,
    north: 751,
    entryRange: 1.4,
    shelterFloor: 0.93,
    fallenReach: 4,
  },
  bark: { contact: 0.94, base: 1.4, climb: 1.33, tip: 0.48, branchWidth: 0.016, perchMin: 1.36, openBelow: 4.7 },
  roe: {
    radius: 0.39,
    shore: 0.5,
    maxGrade: 0.69,
    walk: 1.05,
    bound: 4.9,
    stride: 0.26,
    feel: 14,
    bolt: 5.6,
    hearing: 1.9,
    engine: 13,
    habituate: 5,
    noiseLimit: 6,
    turn: 1.68,
    look: 3.2,
    graze: 9,
    rest: 13,
    return: 24,
    caution: 2.4,
    minEscape: 2,
    angles: [0, 0.45, -0.45, 0.86, -0.86, 1.44, -1.44, 2.14, -2.14],
    hoofGap: 0.74,
    trackLimit: 24,
    trackSeconds: 65,
    quiet: 0.54,
    heavy: 0.67,
  },
  birds: {
    alert: 6,
    change: 19,
    flutter: 6.7,
    glide: 8.5,
    swoop: 2.8,
    jump: 0.155,
    hop: 1.48,
    ascent: 0.29,
    watch: 3.1,
    drum: 1.07,
    song: 1.55,
    pause: 4.3,
    rain: 0.62,
    approach: 1.3,
    chase: 0.23,
    owlHeight: 4.2,
    owlLift: 0.5,
    owlPace: 8.6,
    disturb: 6.3,
    shift: 0.38,
    beat: 33,
    bank: 0.23,
    peck: 24,
    stroke: 0.021,
    wingAngle: 1.26,
    trill: 27,
    gape: 0.34,
    aim: 0.53,
    wing: 0.81,
  },
  view: { near: 19, bird: 46, deer: 72, glide: 50, smooth: 15, fizzle: 0.01 },
} as const

export const woodlandNotes = {
  'sight:doe': { species: 'roe-deer', height: 0.53, radius: 0.87 },
  'sight:pecker': { species: 'woodpecker', height: 0.06, radius: 0.28 },
  'sight:jay': { species: 'jay', height: 0.09, radius: 0.31 },
  'sight:crest': { species: 'crested-tit', height: 0.036, radius: 0.22 },
  'sight:owl': { species: 'tawny-owl', height: 0.16, radius: 0.56 },
} as const

// Additional placed sites from the Travelling shoals study, in metres.
// The two older sites retain their coast-relative anchors.
export const placedShoals: readonly { x: number, z: number, roam: boolean }[] = []

// The survey tests both sides of the actual mouth, favouring a shelf
// with room for a school to turn and nearby shallower water for cover.
export const shoalSurvey = {
  seed: 96520,
  density: 0.65,
  step: 0.01,
  rollLimit: 99999,
  directions: 12,
  distances: [4, 8, 12, 16, 20],
  probes: 8,
  probeRadius: 2.8,
  edge: 0.52,
  minimum: 0.85,
  feeding: 1.25,
  maximum: 3.8,
  minimumClear: 0.75,
  spacing: 118,
  capacity: 4,
  placedLimit: 4,
  shelterBonus: 0.32,
  slopeWeight: 0.41,
  depthWeight: 0.34,
  returnGap: 16,
  travel: 0.39,
  bankProbe: 0.66,
  ramp: 7,
  limits: { min: -1320, max: 1000, step: 0.1 },
} as const

// Local pocket reefs in metres. The seed belongs to the island, not a save or a client.
export const seaGarden = {
  east: 73856093,
  north: 19349663,
  salt: 83492791,
  span: 18,
  radius: 2,
  samples: 19,
  wrack: 0.43,
  floor: 4.55,
  light: 3.76,
  openChance: 0.18,
  edge: 0.91,
  sand: 0.23,
  aisle: 15,
  probe: 0.53,
  slope: 0.81,
  swim: 1.12,
  leave: 19,
  merit: 0.49,
  wake: 36,
  perGuest: 2,
  retention: 9,
  cache: 192,
  slots: 4,
  altitude: 14,
  fronds: 6,
  blades: 3,
  segments: 10,
  spread: 2.45,
  low: 0.37,
  canopy: 1.85,
  tint: 0.6,
  shoal: 0.48,
} as const

// A browse run measured from a sheltered stand out towards its lighter edge.
export const browseRun = {
  // Original survey draw above Alder Ford, along the unoccupied track.
  fordBed: { x: -392.74, z: 389.56, seed: 50 },
  aligned: 0.999,
  reachLegs: 36,
  crossing: 12,
  through: 0.39,
  buffer: 8,
  foraging: { angles: [1.32, -1.32, 1.68, -1.68], maxRock: 0.45, mouth: 0.81, radius: 1.18, biteSeconds: 4, regrowHours: 3, limit: 6, tries: 5, spent: 0.48 },
  spacing: 76,
  sample: 0.5,
  steps: 6,
  legs: 16,
  minimum: 9,
  treeGap: 1.15,
  grade: 0.43,
  room: 54,
  bends: [0, 0.32, -0.32, 0.66, -0.66],
  attempts: 4,
  reach: 0.55,
  fox: 0.19,
  hare: 0.48,
  presence: 0.81,
  wake: 79,
  throat: 0.24,
  shoulder: 0.48,
  pressed: 0.12,
  width: 0.36,
  lift: 0.025,
  shade: 0.38,
  bed: 0.83,
  view: 84,
  refugeLegs: 5,
  turn: 4.1,
  turnBack: 0.24,
  pace: { 'roe-deer': 1.05, 'mountain-hare': 1.42, 'red-fox': 1.72 },
} as const

// A missing tree lets the upland run through the two old rows.
export const pearClose = {
  // Keep the original survey draw at the old pine south of the fruit.
  bed: { x: -519.66, z: 182.98, seed: 4701 },
  gate: { x: -530.32, z: 191.22 },
  centre: { x: -521, z: 193.55 },
  trees: [
    { x: -527.2, z: 190.44, seed: 56 },
    { x: -522.15, z: 190.6, seed: 72 },
    { x: -512.09, z: 190.36, seed: 28 },
    { x: -527.29, z: 196.12, seed: 42 },
    { x: -522.4, z: 196.29, seed: 83 },
    { x: -517.04, z: 196.03, seed: 14 },
  ],
  pears: [{ x: -515.18, z: 192.54 }, { x: -515.56, z: 192.37 }, { x: -516, z: 192.71 }, { x: -522.76, z: 191.54 }],
  postRadius: 0.145,
  trunkRadius: 0.25,
  postHeight: 1.07,
  trunkHeight: 3.2,
}

export const shoreEcho = { x: -151, z: 547, level: 5.1, modern: 0.41 }
