import { juniperViews } from './juniper-views.ts'

// Named camera presets for `npm run capture`. Eye and look points are map metres with heights above the ground.
// Landscape presets open the Workbench landscape view; specimen presets open a Workbench subject and can sweep seeds and angles.
// +z is north and +x is east, as on the island map.

export const captureViewport = { width: 1280, height: 720 } as const

// The Workbench and the game render weather as a rain level. Each named sky is a fixed level.
export const captureWeather = { clear: 0, mist: 0.03, overcast: 0.08, rain: 0.85 } as const

export const captureSettle = { firstFrameTimeoutMs: 60000, settleMs: 800, perfSampleMs: 1200 } as const

export const turntableAngles = 8

export const contactSheet = {
  thumbWidth: 320,
  gap: 6,
  labelHeight: 22,
  labelInset: 6,
  background: '#1b1f24',
  label: '#e9ecef',
  compareColumns: 3,
} as const

// Pixel difference heatmap: a channel change above the threshold counts as changed; gain brightens the red.
export const differenceHeatmap = { changeThreshold: 24, gain: 3, channelMax: 255, rgbaStride: 4, rgbChannels: 3, backgroundShade: 0.25, decimals: 4 } as const

export const capturePresets = {
  ...juniperViews,
  'tower-dawn-north': {
    label: 'Fire Watch deck looking north at dawn',
    kind: 'landscape',
    eye: { x: -100, z: 228.6, height: 15.94 },
    look: { x: -100, z: 321, height: 18 },
    fov: 0.9,
    hour: 6.7,
    weather: 'mist',
  },
  'forest-edge-threshold': {
    label: 'Meadow into the Pinewoods edge',
    kind: 'landscape',
    eye: { x: -13, z: 17, height: 1.7 },
    look: { x: -30, z: 26, height: 2.2 },
    fov: 0.85,
    hour: 10,
    weather: 'clear',
  },
  'fernfall-crossing': {
    label: 'Fernfall crossing below the falls',
    kind: 'landscape',
    eye: { x: 22, z: 78, height: 7 },
    look: { x: 11, z: 86, height: 0.5 },
    fov: 0.85,
    hour: 13,
    weather: 'overcast',
  },
  'pale-grove-evening': {
    label: 'Juniper grove trunks at evening',
    kind: 'landscape',
    eye: { x: -36, z: 60, height: 3 },
    look: { x: -50, z: 72, height: 1.2 },
    fov: 0.85,
    hour: 17.2,
    weather: 'clear',
  },
  'ridge-to-harbor': {
    label: 'Windstone Ridge looking back at the harbor',
    kind: 'landscape',
    eye: { x: 36.5, z: 134, height: 4.5 },
    look: { x: -40, z: -14, height: 0 },
    fov: 0.6,
    hour: 17.9,
    weather: 'clear',
  },
  'fire-watch-overview': {
    label: 'Fire Watch and the meadow fire sites from above',
    kind: 'landscape',
    eye: { x: 20, z: 5, height: 38 },
    look: { x: -10, z: 40, height: 0 },
    fov: 0.9,
    hour: 11,
    weather: 'clear',
    overlays: ['sightlines', 'wildfire', 'protected'],
  },
  // Road junctions, from a few metres up, to check the network joins without seams: the
  // trailhead off the harbor road, the summit spur leaving the fire road, and the ridge road
  // leaving the Pine Draw road.
  'road-trailhead': {
    label: 'Fire road trailhead off the harbor road',
    kind: 'landscape',
    eye: { x: 26, z: 2, height: 6 },
    look: { x: 4, z: 18, height: 0 },
    fov: 0.8,
    hour: 11,
    weather: 'clear',
  },
  'road-spur-junction': {
    label: 'Summit spur leaving the fire road',
    kind: 'landscape',
    eye: { x: -238, z: 218, height: 7 },
    look: { x: -258, z: 238, height: 0 },
    fov: 0.8,
    hour: 11,
    weather: 'clear',
  },
  // The two branch mouths at walking height, where a lip or crack once showed (#282).
  'road-ridge-mouth-low': {
    label: 'The Cairn ridge road\'s mouth on the Pine Draw road at walking height',
    kind: 'landscape',
    eye: { x: -300.8, z: 334.9, height: 1.7 },
    look: { x: -310, z: 331, height: 0 },
    fov: 0.9,
    hour: 11,
    weather: 'clear',
  },
  'road-spur-mouth-low': {
    label: 'The summit spur\'s mouth on the fire road at walking height',
    kind: 'landscape',
    eye: { x: -254.1, z: 228.8, height: 1.7 },
    look: { x: -258, z: 238, height: 0 },
    fov: 0.9,
    hour: 11,
    weather: 'clear',
  },
  'road-ridge-junction': {
    label: 'Cairn ridge road leaving the Pine Draw road',
    kind: 'landscape',
    eye: { x: -292, z: 311, height: 7 },
    look: { x: -310, z: 331, height: 0 },
    fov: 0.8,
    hour: 11,
    weather: 'clear',
  },
  // Below the summit spur's deepest fill, looking up at the road's edge: the road must meet the
  // bank, with no underside showing.
  'road-spur-downhill': {
    label: 'Summit spur from the slope below its fill',
    kind: 'landscape',
    eye: { x: -253, z: 299, height: 1.2 },
    look: { x: -248, z: 296.5, height: 0.4 },
    fov: 0.8,
    hour: 11,
    weather: 'clear',
  },
  // The outlet of the culvert under the Pine Draw road's hairpin fill, from downstream.
  'road-culvert': {
    label: 'Culvert outlet below the Pine Draw hairpin',
    kind: 'landscape',
    eye: { x: -347.4, z: 364.7, height: 1.4 },
    look: { x: -343.9, z: 362.9, height: 0.3 },
    fov: 0.8,
    hour: 11,
    weather: 'clear',
  },
  // Cairn from the village: the landmark has to read as a mountain from home.
  'landmark-cairn-from-village': {
    label: 'Cairn Summit from the village',
    kind: 'landscape',
    eye: { x: -20, z: 30, height: 2 },
    look: { x: -110, z: 225, height: 30 },
    fov: 0.8,
    hour: 16.5,
    weather: 'clear',
  },
  // Highwood's hero views (docs/backcountry.md#hero-views), captured at every phase to compare like for like.
  'highwood-tower-north': {
    label: 'Cairn Summit looking north at dawn',
    kind: 'landscape',
    eye: { x: -99, z: 228.4, height: 15.94 },
    look: { x: -215, z: 385, height: 12 },
    fov: 0.8,
    hour: 6.4,
    weather: 'mist',
  },
  'highwood-fire-road': {
    label: 'Into the Highwood forest at midday',
    kind: 'landscape',
    // On the fire road in the last of the meadow, looking up it to where it enters the trees.
    eye: { x: -73, z: 56, height: 1.7 },
    look: { x: -114, z: 110, height: 5 },
    fov: 0.8,
    hour: 12,
    weather: 'clear',
  },
  'highwood-creek-ford': {
    label: 'Alder Creek after rain',
    kind: 'landscape',
    // From the west track on the east bank, across the ford where the track dips through the creek.
    eye: { x: -420, z: 236.3, height: 1.7 },
    look: { x: -431, z: 235, height: 0.2 },
    fov: 0.8,
    hour: 11,
    weather: 'overcast',
  },
  'alder-ford-above': {
    label: 'Alder Creek ford from above',
    kind: 'landscape',
    // Looking down on the ford and the creek's mouth below it, for the stream
    // ribbon and the watershed overlays.
    eye: { x: -416, z: 206, height: 22 },
    look: { x: -431, z: 240, height: 0 },
    fov: 0.8,
    hour: 11,
    weather: 'rain',
  },
  'highwood-birch-flats': {
    label: 'Birch Flats in evening sun',
    kind: 'landscape',
    eye: { x: -402, z: 291, height: 1.8 },
    look: { x: -436, z: 318, height: 3 },
    fov: 0.8,
    hour: 17.4,
    weather: 'clear',
  },
  // From Cairn Summit, beside the Fire Watch's site, south over the massif's flank to the settled south.
  'highwood-summit-home': {
    label: 'Home from Cairn Summit',
    kind: 'landscape',
    eye: { x: -95, z: 210, height: 1.7 },
    look: { x: -35, z: -5, height: 2 },
    fov: 0.8,
    hour: 16.5,
    weather: 'clear',
  },
  // The landmark from the side: Cairn Summit's crag on its ridge, whose broad south-west flank carries the summit road.
  'highwood-cairn-southwest': {
    label: 'Cairn Summit from the south-west shore',
    kind: 'landscape',
    eye: { x: -212, z: 129, height: 1.7 },
    look: { x: -92, z: 219, height: 12 },
    fov: 0.8,
    hour: 15,
    weather: 'clear',
  },
  // Ground texture checks: the summit overlook down Cairn's rocky north-east face, the same face at walking height, and the face from the ridge foot below.
  'ground-cairn-summit': {
    label: 'Overlook of Cairn Summit\'s rocky north-east face from above the ridge foot',
    kind: 'landscape',
    eye: { x: -52, z: 292, height: 32 },
    look: { x: -104, z: 238, height: 0 },
    fov: 0.85,
    hour: 15,
    weather: 'clear',
  },
  'ground-cairn-slope': {
    label: 'Bare granite and crags on Cairn\'s north-east face at walking height',
    kind: 'landscape',
    eye: { x: -104, z: 252, height: 1.7 },
    look: { x: -122, z: 240, height: 2 },
    fov: 0.85,
    hour: 15,
    weather: 'clear',
  },
  'ground-cairn-midrange': {
    label: 'Cairn\'s bare north-east granite 25 to 45 m off, where joint cracks fade out',
    kind: 'landscape',
    eye: { x: -90, z: 272, height: 12 },
    look: { x: -114, z: 246, height: 0 },
    fov: 0.6,
    hour: 15,
    weather: 'clear',
  },
  'ground-cairn-northeast': {
    label: 'Cairn Summit\'s steep north-east face, crags and clitter above the ridge foot',
    kind: 'landscape',
    eye: { x: -84, z: 288, height: 1.7 },
    look: { x: -102, z: 256, height: 4 },
    fov: 0.85,
    hour: 15,
    weather: 'clear',
  },
  'ground-cairn-outcrop': {
    label: 'A three-block granite outcrop and its clitter on Cairn\'s western flank, close up at walking height',
    kind: 'landscape',
    eye: { x: -223.5, z: 380.5, height: 1.7 },
    look: { x: -229, z: 385, height: 1.2 },
    fov: 0.85,
    hour: 15,
    weather: 'clear',
  },
  'ground-cairn-crag': {
    label: 'A two-block granite crag stepping out of Cairn\'s steep north-east face, from just below at walking height',
    kind: 'landscape',
    eye: { x: -68.8, z: 256.8, height: 1.7 },
    look: { x: -77.5, z: 254.1, height: 0.8 },
    fov: 0.85,
    hour: 15,
    weather: 'clear',
  },
  'specimen-cow': { label: 'Clover', kind: 'specimen', subject: 'farm-clover', target: { x: 0, y: 0.81, z: 0.22 }, radius: 3.16, beta: 1.36, fov: 0.87, options: { mood: 'quiet' }, seeds: 1 },
  'specimen-goat': { label: 'Bramble', kind: 'specimen', subject: 'farm-bramble', target: { x: 0, y: 0.59, z: 0.18 }, radius: 2.19, beta: 1.36, fov: 0.88, options: { mood: 'quiet' }, seeds: 1 },
  'specimen-hen': { label: 'Poppy', kind: 'specimen', subject: 'farm-poppy', target: { x: 0, y: 0.26, z: 0 }, radius: 0.86, beta: 1.35, fov: 0.89, options: { mood: 'quiet' }, seeds: 1 },
  'specimen-dot': { label: 'Dot', kind: 'specimen', subject: 'farm-dot', target: { x: 0, y: 0.26, z: 0 }, radius: 0.86, beta: 1.35, fov: 0.89, options: { mood: 'quiet' }, seeds: 1 },
  'specimen-farm': { label: 'Harvest beds', kind: 'specimen', subject: 'farm', target: { x: -44, y: 0.39, z: 120.2 }, radius: 7.83, beta: 0.88, fov: 1.04, options: { plot: 'ripe', crop: 'mixed', dressing: 'compost' }, seeds: 1 },
  'specimen-tussock': {
    label: 'Grass tussock specimen',
    kind: 'specimen',
    subject: 'tussock',
    target: { x: 0, y: 0.25, z: 0 },
    radius: 1.2,
    beta: 1.15,
    fov: 0.8,
    options: { growth: 100 },
    seeds: 4,
  },
} as const
