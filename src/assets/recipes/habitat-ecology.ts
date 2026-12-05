// The living habitat's ecology tables (docs/design/living-habitats.md). What each habitat offers,
// what grows back, and how each species uses it. Who eats what and where each animal lives come
// from the field guide (docs/field-guide/highwood-animals.md). Every rate, range, density and
// capacity here is game tuning, chosen so a 96 m patch shows its cycles within a few island days.

// What a habitat offers, each from 0 to 1. `canopy` is the share of sky closed overhead and
// `cover` the ground shelter that hides a small animal. `seeds` and `nectar` are how much of each
// food a full cell holds.
export const habitatStructure = {
  pinewood: { canopy: 0.7, cover: 0.45, seeds: 0.5, nectar: 0.05 },
  edge: { canopy: 0.25, cover: 0.6, seeds: 0.8, nectar: 0.8 },
  heath: { canopy: 0.05, cover: 0.7, seeds: 0.4, nectar: 0.4 },
  ridge: { canopy: 0.1, cover: 0.3, seeds: 0.15, nectar: 0.1 },
  wet: { canopy: 0.5, cover: 0.65, seeds: 0.5, nectar: 0.3 },
  bracken: { canopy: 0.15, cover: 0.9, seeds: 0.6, nectar: 0.7 },
  birch: { canopy: 0.55, cover: 0.5, seeds: 0.8, nectar: 0.3 },
  shore: { canopy: 0, cover: 0.1, seeds: 0.05, nectar: 0.1 },
} as const

// Food that grows back. `regrowPerDay` is the share of a full cell regrown in one island day of
// full light on wet ground; `nightShare` is how much of that continues in the dark, and `dryShare`
// how much the driest ground manages.
export const habitatResources = {
  seeds: { label: 'Seeds, berries and buds', regrowPerDay: 0.3, nightShare: 0.3, dryShare: 0.5 },
  nectar: { label: 'Nectar', regrowPerDay: 1, nightShare: 0, dryShare: 0.6 },
} as const

// One row per species the simulation runs. The key is the animal kit's id, and `poses` names the
// kit state shown for each thing the simulation decides the animal is doing.
//
// suits          how well each habitat suits it, 0 to 1 (habitats not listed do not suit it)
// perHectare     how many a hectare of perfect habitat carries; `fewest` is kept when any suits
// active         when it is up: always, at night, or on warm dry days (`warmRainBelow`)
// hungerPerDay   energy (0 to 1) spent in an island day; `restShare` is the share spent at rest
// hungryBelow    it looks for food below this energy
// rangeM         how far from its home it looks for food and wanders
// shelter        what it rests under, and how much of it; rain at or above `shelterRain` sends it there
// eats           a food it grazes: seconds of feeding to fill up, and the stock a second takes
// hunts          a species it hunts (see below)
// refugeM        a hunted or startled animal runs this far, toward the best cover away from the threat
// noticeM        how near a hunter gets before it may notice; `noticePerS` is the chance each second
// spacingM       it prefers ground this far from others of its kind
// recruit        arrivals: the most in a day when none are left, and where they appear
// staysDays      how long one stays, on average, before it moves on
export const habitatSpecies = {
  'bank-vole': {
    name: 'Bank vole',
    suits: { bracken: 1, birch: 0.8, edge: 0.8, pinewood: 0.5, wet: 0.4, heath: 0.3 },
    perHectare: 14,
    fewest: 0,
    active: 'always',
    warmRainBelow: 1,
    hungerPerDay: 4,
    restShare: 0.5,
    hungryBelow: 0.55,
    rangeM: 18,
    shelter: { of: 'cover', atLeast: 0.4 },
    shelterRain: 0.7,
    eats: { resource: 'seeds', mealS: 16, bitePerS: 0.03, leastStock: 0.05, coverPull: 0.7 },
    refugeM: 8,
    noticeM: 3,
    noticePerS: 0.6,
    spacingM: 4,
    recruit: { perDay: 8, from: 'nest' },
    staysDays: 6,
    poses: { resting: 'resting', sheltering: 'sheltering', idle: 'foraging', listening: 'foraging', travelling: 'scurrying', feeding: 'nibbling', hunting: 'scurrying', alert: 'alert', fleeing: 'fleeing', leaving: 'scurrying' },
  },
  'tawny-owl': {
    name: 'Tawny owl',
    suits: { birch: 1, pinewood: 0.8, edge: 0.7, wet: 0.5, bracken: 0.3 },
    perHectare: 0.5,
    fewest: 1,
    active: 'night',
    warmRainBelow: 1,
    hungerPerDay: 0.6,
    restShare: 0.4,
    hungryBelow: 0.8,
    rangeM: 60,
    shelter: { of: 'canopy', atLeast: 0.4 },
    // Above 1, so rain never sends it to roost: in the kit the owl takes no notice of rain. Rain only dulls its hearing.
    shelterRain: 2,
    // It listens from a perch, flies at what it hears and strikes within `strikeM`. Cover saves the
    // prey: a full-cover cell saves `coverSaves` of the time. `rainDeafens` is the share of its
    // hearing that heavy rain takes. A catch gives `mealEnergy`; either way it rests `restS`.
    hunts: { prey: 'bank-vole', hearM: 24, detectPerS: 0.09, strikeM: 0.5, coverSaves: 0.7, rainDeafens: 0.8, mealEnergy: 0.5, chaseS: 8, restS: 24, perchS: 30, preyEach: 4 },
    refugeM: 0,
    noticeM: 0,
    noticePerS: 0,
    spacingM: 0,
    recruit: { perDay: 2, from: 'edge' },
    staysDays: 30,
    poses: { resting: 'roosting', sheltering: 'roosting', idle: 'watching', listening: 'peering', travelling: 'gliding', feeding: 'watching', hunting: 'gliding', alert: 'alert', fleeing: 'fleeing', leaving: 'gliding' },
  },
  'pearl-bordered-fritillary': {
    name: 'Pearl-bordered fritillary',
    suits: { bracken: 1, edge: 0.9, heath: 0.3, birch: 0.2 },
    perHectare: 12,
    fewest: 0,
    active: 'warm',
    warmRainBelow: 0.2,
    hungerPerDay: 2,
    restShare: 0.3,
    hungryBelow: 0.6,
    rangeM: 26,
    shelterRain: 0.2,
    eats: { resource: 'nectar', mealS: 12, bitePerS: 0.08, leastStock: 0.08, coverPull: 0 },
    refugeM: 0,
    noticeM: 0,
    noticePerS: 0,
    spacingM: 2,
    recruit: { perDay: 10, from: 'anywhere' },
    staysDays: 2,
    poses: { resting: 'roosting', sheltering: 'roosting', idle: 'basking', listening: 'basking', travelling: 'fluttering', feeding: 'feeding', hunting: 'fluttering', alert: 'alert', fleeing: 'fleeing', leaving: 'fluttering' },
  },
} as const

// How loud each activity is to a listening hunter, from 0 (silent) to 1.
export const habitatNoise = { resting: 0.05, sheltering: 0.05, idle: 0.35, listening: 0.35, travelling: 1, feeding: 0.6, hunting: 1, alert: 0.02, fleeing: 1, leaving: 1 } as const

export const habitatSim = {
  // Animals decide and move in steps of `stepS`; food regrows and populations turn over in coarser steps.
  stepS: 0.1,
  stockStepS: 1,
  recruitStepS: 10,
  // The most simulated time one call may catch up on, so a stalled tab cannot freeze the page.
  maxCatchUpS: 960,
  squareMetresPerHectare: 10000,
  // A new patch starts with animals between these energies and food at this share of what it can hold.
  startEnergy: [0.5, 1],
  startStock: 0.8,
  fullEnergy: 0.96,
  starvingBelow: 0.2,
  // An animal with no energy left heads for the edge of the patch and moves on.
  leavingBelow: 0.01,
  // A leaving animal stopped by water tries another side for this long, then goes all the same.
  leaveLimitS: 300,
  // Idle animals stand for a time in `pauseS`, then move on with this chance.
  pauseS: [2, 7],
  moveShare: 0.45,
  // A well-fed animal with shelter rests instead with this chance.
  restShare: 0.3,
  restS: [8, 20],
  fleeRunM: 9,
  // How much cover toward a threat counts, against cover away from it.
  towardThreat: 0.05,
  alertS: 4,
  // After watching a walker who keeps their distance, an animal ignores them for this long.
  calmS: 30,
  escapeDirections: 8,
  goalReachedM: 0.35,
  // Travel plans are dropped after this long, so a blocked animal thinks again.
  travelLimitS: 40,
  // How strongly distance counts against a patch of food, as metres at which its pull halves.
  nearM: 6,
  // The share of a choice left to chance, so two animals side by side choose differently.
  whim: 0.35,
  homeDriftPerS: 0.01,
  // Arrivals and births scale with the food on offer; below this share nothing comes.
  leanCondition: 0.15,
  bornNearM: 3,
  wellFed: 0.7,
  logLength: 40,
  half: 0.5,
} as const

// Walkers the sandbox can send through the patch, and the views it can draw over the ground.
export const habitatSandbox = {
  durationS: 480,
  areaM: 96,
  cellM: 8,
  maxSeed: 9999,
  camera: { radiusM: 150, beta: 0.75 },
  speeds: { 1: 'Real time', 8: '8× (a day a minute)', 60: '60× (a day in 8 s)', 240: '240× (a day in 2 s)' },
  // Named Highwood ground the sandbox can open on, in world metres.
  sites: {
    brackenSlope: { name: 'the bracken slope above Alder Creek', x: -255, z: 330 },
    birchFlats: { name: 'Birch Flats', x: -435, z: 306 },
    pineDraw: { name: 'Pine Draw', x: -219, z: 457 },
    heath: { name: 'the heath on Fallow Ridge', x: -185, z: 380 },
    westCove: { name: 'the wet woodland above West Cove', x: -340, z: 260 },
  },
  hours: { dawn: 6.5, noon: 12, dusk: 17.5, night: 23 },
  rainPercent: 100,
  // Ground-driver edits: each slider shifts one driver by up to this much across the whole patch.
  edit: { min: -0.4, max: 0.4, step: 0.05 },
  // The walker's pin is `pinScale` times an animal's, so it stands out from them.
  walker: { circuitS: 80, radiusShare: 0.3, heightM: 1.7, widthM: 0.45, color: '#f2c14e', pinScale: 1.6 },
  tile: { liftM: 0.03, depthOffset: -4, stripM: 1, gapShare: 0.06, alpha: 1, fieldAlpha: 0.6, refreshS: 0.5 },
  // A pin over each animal, so a 10 cm vole can be found on a 96 m patch. Its sizes are per metre
  // of camera distance, so it looks the same from the whole patch and from beside one vole. It
  // starts above the animal so it never hides it, and its head is a different shape for each species.
  pin: { perMetreAway: 1, baseM: 0.012, heightM: 0.07, widthM: 0.0012, headM: 0.014, alarmScale: 1.7, diamondTurn: 0.785, hunting: '#ff3b30', shapes: { 'bank-vole': 'ball', 'tawny-owl': 'block', 'pearl-bordered-fritillary': 'diamond' } },
  // Hues no ground view uses.
  speciesColors: { 'bank-vole': '#35e6f2', 'tawny-owl': '#ffffff', 'pearl-bordered-fritillary': '#ff5cd6' },
  // How close the camera sits when it follows one animal, in metres.
  followRadiusM: { 'bank-vole': 1.6, 'tawny-owl': 5, 'pearl-bordered-fritillary': 1.2 },
  closestRadiusM: 0.4,
  sea: '#27506b',
  // What the habitat view's colours are called, for the readout.
  habitatColors: { pinewood: 'dark green', edge: 'lime', heath: 'purple', ridge: 'grey', wet: 'blue', bracken: 'orange', birch: 'white', shore: 'yellow' },
  // Ramps for scalar views, each from dark (none) to bright (most), in hues the pins do not use.
  ramps: {
    cover: ['#221a2e', '#c9a6ff'],
    canopy: ['#2b2118', '#7be07b'],
    wetness: ['#3a2f1e', '#4da3ff'],
    seeds: ['#2f2a25', '#f4a261'],
    nectar: ['#2a2433', '#b8f24a'],
    suits: ['#22252b', '#fde047'],
  },
  turnSmoothingS: 0.12,
  minutesPerHour: 60,
  percent: 100,
} as const
