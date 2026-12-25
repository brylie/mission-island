export const ridgeViewpoint = { x: 36.5, z: 134 }
export const ridgeLichenSite = { x: 40.2, z: 131.1 }
export const ridgeLichenRocks = [[0, 0, 2.85], [-1.3, 0.78, 1.25], [0.95, 0.71, 0.83]] as const
export const mirrorPoolWillow = { x: 44.5, z: 106 }
export const shellglassStaff = { x: 44.65, z: -31.45 }
export const driftwoodWrack = { x: 42.6, z: -30.99 }
export const driftwoodFoxgloves = [
  { x: 40.4, z: -28.45 },
  { x: 39.9, z: -28.18 },
  { x: 40.78, z: -28.25 },
  { x: 40.25, z: -27.95 },
  { x: 41, z: -28.02 },
]
export const shellglassLimpets = [
  { x: 45.62, z: -31.27 },
  { x: 45.75, z: -31.34 },
  { x: 45.86, z: -31.25 },
]

// Coordinates in saves made before the move off the village strip.
export const formerFarm = {
  station: { x: 26.4, z: -8.6 },
  tractor: { x: 24, z: -7 },
  hedge: { x: 20.5, z: -17.5 },
  meadow: { x: 5, z: -6.5 },
} as const

// On the far side of Juniper Hollow. Workers approach from the west, animals
// from the east through the open back of each bay. Seabrook's kitchen
// faces south, leaving Ines's north counter and barrow approach clear.
export const farmyard = {
  beds: { x: -44, z: 120.2 },
  stand: { x: -39.2, z: 124.2 },
  pens: [
    { x: -31.98, z: 120.14 },
    { x: -31.98, z: 123.3 },
    { x: -31.98, z: 116.98 },
  ],
  pump: { x: -39.25, z: 119.1 },
  compost: { x: -39.3, z: 117.03 },
  // Line the bench up with the beds. Leave separate reaches for the
  // barrow and the packing bench after Ines unlocks the harvest order.
  bench: { x: -43.55, z: 126.9 },
  stall: { x: 36.83, z: -1.19 },
  kitchen: { x: 40.41, z: -1.19 },
  table: { x: 36.38, z: -5.47 },
  sign: { x: 34.93, z: 0.06 },
  // Beside the packing bench, where a crew arrives and plans the day.
  slate: { x: -47.6, z: 126.6 },
} as const

// Three spots for each odd job, so a pair can split any of them. The
// crew stands beside the spot, clear of the bed, bench and pen prompts.
// Fence jobs sit in the middle of a bay, between two posts.
export const oddJobSpots = {
  rail: [{ x: -30.58, z: 125.8 }, { x: -30.58, z: 127.64 }, { x: -30.58, z: 129.48 }],
  ruts: [{ x: -41.5, z: 108 }, { x: -37.6, z: 109 }, { x: -36, z: 114.5 }],
  stakes: [{ x: -46.3, z: 134.4 }, { x: -43.4, z: 133.3 }, { x: -54.3, z: 133.9 }],
  slab: [{ x: 42.8, z: -6.3 }, { x: 44.2, z: -4.1 }, { x: 44.2, z: -1.6 }],
  court: [{ x: 33.2, z: -8.4 }, { x: 44, z: -4.4 }, { x: 33.2, z: -2.9 }],
  weeds: [{ x: -50.2, z: 118.6 }, { x: -50.2, z: 121.4 }, { x: -48.6, z: 115.6 }],
  ditch: [{ x: -46, z: 110.5 }, { x: -43.6, z: 110.5 }, { x: -48.4, z: 110.8 }],
  gate: [{ x: -30.58, z: 111.55 }, { x: -30.58, z: 114.57 }, { x: -29.3, z: 112.92 }],
  posts: [{ x: 14.74, z: 16.77 }, { x: -82.6, z: 69.9 }, { x: -41.25, z: 112.42 }],
  boards: [{ x: -26.74, z: 130.4 }, { x: -24.19, z: 130.4 }, { x: -21.63, z: 130.4 }],
} as const

// Pumpkin posts at the Highwood turning, the last bend into the yard
// and the head of the fire road on High Street. Leave room to pass.
// The flatbed needs to start turning before the two road centrelines
// meet. Project this inside corner onto both roads for the freight lights.
export const freightTurn = { x: 1.08, z: 12.35 } as const

export const farmSigns = [
  // Approaching the fork from opposite sides, both turns head to
  // the east. Print the two destinations on opposite faces of one arrow.
  { x: -82.6, z: 69.9, heading: -0.18 },
  { x: -41.25, z: 112.42, heading: -1.32, returnHeading: 3.22 },
  { x: 14.74, z: 16.77, heading: -1.43, returnHeading: 0.81 },
] as const

// Leave the roadside open at the turning. A line of pines on the
// exposed side of the lane gives way to birch around the fields.
export const farmWindbreak = [
  { x: -82.27, z: 75.54, species: 'birch', seed: 1363 },
  { x: -90.6, z: 81.51, species: 'scots-pine', seed: 221 },
  { x: -92.22, z: 87.62, species: 'scots-pine', seed: 1985 },
  { x: -90.15, z: 91.25, species: 'birch', seed: 1786 },
  { x: -86.24, z: 98, species: 'scots-pine', seed: 4419 },
  { x: -85.52, z: 102.42, species: 'scots-pine', seed: 3865 },
  { x: -78.3, z: 106.58, species: 'scots-pine', seed: 5921 },
  { x: -74.11, z: 112.26, species: 'birch', seed: 991 },
  { x: -69.94, z: 114.88, species: 'birch', seed: 176 },
  { x: -63.09, z: 112.27, species: 'rowan', seed: 1329 },
  { x: -55.34, z: 134.73, species: 'birch', seed: 2127 },
  { x: -47.18, z: 135.51, species: 'rowan', seed: 8953 },
  { x: -42.54, z: 134.37, species: 'birch', seed: 7614 },
  { x: -33.63, z: 137.75, species: 'scots-pine', seed: 6851 },
  { x: -29.93, z: 135.13, species: 'birch', seed: 6119 },
] as const

export const stockField = {
  west: -30.58,
  east: -12.68,
  south: 111,
  north: 130.4,
  gate: 112.92,
  opening: 1.65,
  southDoor: 115.4,
  northDoor: 124.88,
} as const

// The same routes set stride lengths in the animal studies and in the host.
export const stockPaths = {
  // The paths fan out behind the open shed. Each has a separate
  // approach so the two hens can reach the same bay together.
  routes: [
    { pen: 0, space: 1.38, walk: 0.79, call: 1.59, pace: 1.27, turn: 1.72, pause: 7.8, spots: [[-24.09, 120.96], [-17.46, 118.79], [-14.93, 121.3], [-20.18, 122.29], [-26.27, 119.68]] },
    { pen: 1, space: 1.05, walk: 0.67, call: 1.71, pace: 0.83, turn: 2.44, pause: 6.46, spots: [[-22.4, 126.36], [-26.54, 124.9], [-18.33, 124.42], [-15.27, 127.24], [-23.94, 128.36]] },
    { pen: 2, space: 0.64, walk: 0.41, call: 1.14, pace: 0.291, turn: 4.12, pause: 3.9, spots: [[-25.13, 114.22], [-21.07, 112.4], [-16.01, 114.27], [-19.2, 114.78], [-27.33, 113.51]] },
    { pen: 2, space: 0.64, walk: 0.43, call: 1.23, pace: 0.302, turn: 4.2, pause: 3.26, spots: [[-23.81, 117.28], [-19.86, 116.53], [-15.65, 116.26], [-21.31, 117.45], [-26.31, 117.22]] },
  ],
  shelter: [
    { x: -0.24, z: -0.45, yaw: 1.14, phase: 1.7 },
    { x: 0.23, z: 0.49, yaw: 2.17, phase: 0.04 },
    { x: 0.52, z: 0.43, yaw: 2.22, phase: 0.98 },
    { x: 0.45, z: -0.51, yaw: 0.938, phase: 4.33 },
  ],
} as const

// Worn ground around the rails, packing station, barrels and market court.
export const marketPaving = { x: 38.56, z: -3.27, w: 8.53, d: 6.52 } as const
export const farmClearings = [
  { x: -32.67, z: 120.14, w: 4.61, d: 9.91 },
  { x: -43.62, z: 126.87, w: 3.48, d: 3.12 },
  { x: -39.23, z: 117.97, w: 2.85, d: 5.85 },
  marketPaving,
] as const

export const starterSiteProps = [
  { site: 'harbor', name: 'Depot freight stack', model: 'crates', color: '#d99752', x: -52.5, z: -17.8 },
  { site: 'amber-home', name: 'Amber cottage herb box', model: 'planter', color: '#f1b35a', x: -54.71, z: -5.15, heading: 1.57, scale: 0.86 },
  { site: 'blue-home', name: 'Blue cottage flower box', model: 'planter', color: '#8ed1c7', x: -42.28, z: -5.72, heading: -1.57, scale: 1.06 },
  { site: 'dock', name: 'Fishing net drying rack', model: 'rack', color: '#ef9856', x: -42.67, z: -30.9, heading: Math.PI / 2, scale: 0.8 },
  { site: 'town', name: 'Seabrook village bench', model: 'bench', color: '#53a197', x: 41, z: 17.65 },
  { site: 'market', name: 'Market clothing stall', model: 'crates', color: '#a4bd6a', x: 41.15, z: 5.86 },
  { site: 'farm', name: 'Farm water barrels', model: 'barrels', color: '#6b9b96', ...farmyard.pump },
  { site: 'lookout', name: 'Lookout viewing scope', model: 'scope', color: '#deb77b', x: 5.42, z: 32.6, heading: 0.7 },
  { site: 'juniper', name: 'Juniper trail cairn', model: 'cairn', color: '#658476', x: -55.5, z: 66 },
  { site: 'fernfall', name: 'Fernfall stream gauge', model: 'gauge', color: '#719caa', x: 8.5, z: 82 },
  { site: 'pool', name: 'Mirror Pool fallen willow', model: 'log', color: '#80705b', heading: Math.PI / 2, ...mirrorPoolWillow },
  { site: 'ridge', name: 'Windstone survey scope', model: 'scope', color: '#e9af62', heading: -0.8, ...ridgeViewpoint },
] as const

export const tideStaffFeature = { site: 'shellglass', name: 'Mended Shellglass tide staff', model: 'tide-staff', color: '#6caca6', heading: Math.PI, scale: 0.72, ...shellglassStaff } as const
export const splitstoneFeature = { site: 'splitstone', name: 'Splitstone sandstone cleft', model: 'splitstone', color: '#a78c6d' } as const
export const beachUmbrellaSites = [{ x: 26, z: -39.6 }, { x: 33, z: -37.7 }, { x: 38.1, z: -35.3 }]
export const lampPostSites = [{ x: -55, z: -7.1 }, { x: -39, z: -7.1 }, { x: 34, z: 17.45 }, { x: 46.5, z: 6.45 }]
export const shellRockSites = [[0.63, -0.98, 0.68, 0.9], [1.14, -1.55, 0.41, 1.6], [0.05, -1.36, 0.43, -1.1]] as const

export const starterDecorationOffsets = {
  wardrobeZ: 0.49,
  clothingCounterZ: -0.65,
  depotRoad: { markingEndX: -4 },
} as const

export const starterResidentSites = {
  tove: {
    porch: { x: 51.5, z: 18.5 },
    east: { x: 51.5, z: 15.76 },
    west: { x: 35, z: 15.76 },
    hatch: { x: 35.76, z: 18.06 },
  },
  bram: {
    officeDoor: { x: -50, z: -18.9 },
    depotLaneCorner: { x: -46, z: -17.8 },
    tallyOffset: { x: 2.5, z: -0.5 },
    stagingBay: { x: -52.5, z: -16 },
  },
  ines: {
    porch: { x: 26.4, z: 5.9 },
    squareCorner: { x: 28.4, z: 8.1 },
    stall: { x: 35.8, z: 7.2 },
  },
  mara: {
    porch: { x: -38.6, z: -24 },
    dock: { lateralInset: 0.7, landingZ: -28.4, fishingZ: -33.4 },
  },
}

export const starterHouseholdHours = {
  tove: { goesIn: 20, bedtime: 22, wakes: 6, stepsOut: 6.5 },
  mara: { goesIn: 19, bedtime: 21, wakes: 5.25 },
  wren: { goesIn: 18.75, bedtime: 21.5, wakes: 6.25, stepsOut: 6.6 },
  ines: { goesIn: 19.75, bedtime: 22.5, wakes: 6.5 },
  bram: { goesIn: 18, bedtime: 20.5, wakes: 5.75 },
} as const

// Small, marked pickups sit off the paths. The edging runs just outside the east shoulder of Harbor Depot road,
// between Wren's mending bench and the ferry freight yard.
export const materialSources = {
  timber: { x: -27.9, z: 12.5, name: 'Marked windfall', landmark: 'Meadow Slope Path' },
  stone: { x: 45.5, z: -27, name: 'Loose surface stone', landmark: 'Splitstone Strand' },
} as const

export const sampleTray = { x: -22.2, z: -18 }
export const repairSite = { x: -25.5, z: -17.6, name: 'Ferry Approach Edging' }
export const repairChoices = {
  timber: { x: -24.4, z: -18.6 },
  stone: { x: -24.4, z: -17.2 },
} as const
export const edgingSections = [{ x: -25.99, z: -18.24 }, { x: -25.86, z: -17 }] as const

export const ridgeCourseLayout = {
  launch: { x: 39, z: 128 },
  launchClearance: 0.65,
  meadow: { x: 61, z: 102 },
  returnTrail: { x: 48, z: 116 },
  windSpeed: -0.35,
  landingRadius: 6.6,
  approach: { halfWidth: 7, start: -17 },
  rack: { x: 2.85, z: 0.6 },
  windsock: { x: -2.9, z: 2.85 },
  landingSign: { x: 6, z: -7 },
  updraft: { x: -10.5, z: 20, radius: 8.5, ceiling: 36, lift: 10 },
} as const

export const starterLiftSites = {
  fernfall: { id: 'fernfall-ledges', name: 'Fernfall ledges', kind: 'thermal', x: 17, z: 93, radius: 8, ceiling: 32, lift: 7 },
  juniper: { id: 'juniper-slope', name: 'Juniper slope', kind: 'ridge', x: -38, z: 62, radius: 9, ceiling: 30, lift: 8 },
  lookout: { id: 'lookout-clearing', name: 'Lookout clearing', kind: 'thermal', x: 4, z: -3, radius: 8, ceiling: 30, lift: 7 },
  town: { id: 'seabrook-roofs', name: 'Seabrook rooftops', kind: 'thermal', x: -4, z: 4, radius: 8.5, ceiling: 30, lift: 7 },
  // Keep the last glide to Shellglass above the sunlit Beach Trail bend.
  beach: { id: 'beach-bend', name: 'Beach Trail bend', kind: 'thermal', x: 27, z: -10, radius: 8, ceiling: 28, lift: 7 },
  farm: { id: 'farm-fields', name: 'Island Farm fields', kind: 'thermal', x: 3, z: 2, radius: 8, ceiling: 28, lift: 7 },
} as const

export const juniperClearing = {
  groveOffset: { x: -5, z: 9 },
  footprint: { logs: 1.26, trees: 1.12, stones: 0.9, grass: 0.3, clover: 0.26, animal: 0.24 },
  sightline: { centreRadius: 4.8, nearTrailZ: 1, halfWidth: 3.4 },
  spacing: 0.12,
  radius: 6.9,
} as const

export const juniperStops = [
  { id: 'library', label: 'Library steps', point: { x: 35, z: 16.8 }, heading: 0 },
  { id: 'umbrella', label: 'Driftwood wading edge', point: { x: 33.5, z: -38.5 }, heading: Math.PI },
  { id: 'green', label: 'Ferry Green', point: { x: 49, z: 38 }, heading: 0 },
  { id: 'glade', label: 'Westfell edge', point: { x: -775.9, z: 405.16 }, heading: -0.88 },
  { id: 'ford', label: 'Alder ford', point: { x: -425.5, z: 232.6 }, heading: Math.PI },
] as const
