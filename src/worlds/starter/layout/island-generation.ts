// Parameters for the Highwood generator. Each layer follows an era in
// docs/design/island-story.md; the method is docs/design/island-generation.md.
// Distances are metres, heights are metres on the island's datum, and bearings
// are the original coast's angles in degrees, counterclockwise from east.

// Named places the generator pins or carves. Cairn carries the highest Fire Watch.
export const highwoodPlaces = {
  // The summit pin's centre, and the crown the bake raises there (the pin is warped with the land).
  cairnSummit: { x: -95, z: 215 },
  cairnCrown: { x: -92, z: 219 },
  fallowRidge: { x: -220, z: 380 },
  bracken: { x: -175, z: 285 },
  birchFlats: { x: -420, z: 300 },
  pineDraw: { x: -225, z: 445 },
  // The head of Alder Creek's east fork, under Fallow Ridge.
  creekHead: { x: -255, z: 345 },
  westCove: { x: -350, z: 255 },
  // The head of Alder Creek's main stem on the western block, and Westfell's highest crest.
  alderSource: { x: -815, z: 335 },
  westfell: { x: -794, z: 436 },
} as const

// Region names shown on the island view and the map, at a point in each.
export const highwoodLabels = [
  { name: 'Highwood', at: { x: -250, z: 300 } },
  { name: 'Cairn Summit', at: highwoodPlaces.cairnCrown },
  { name: 'Fallow Ridge', at: highwoodPlaces.fallowRidge },
  { name: 'Pine Draw', at: highwoodPlaces.pineDraw },
  { name: 'Westfell', at: highwoodPlaces.westfell },
  { name: 'Alder Creek', at: { x: -600, z: 300 } },
] as const

export const highwoodGeneration = {
  seed: 9137,
  // The baked grid. Everything outside it is open sea.
  grid: { west: -1320, south: -120, cell: 1, columns: 1460, rows: 1040 },
  // The baked asset keeps every `storeStep`th node, and its layers every
  // `layerStep`th stored node; finer storage would grow a 1.4 MB asset.
  storeStep: 2,
  layerStep: 2,
  seaLevel: -0.115,
  seabed: -4.3,
  // Underwater, the generated field falls this many metres per metre below zero.
  shelf: 0.55,
  // Where the new land may replace the old shore: the original island's north-west,
  // between Windstone's seaward flank and the old west shoulder. Inside `innerRadius` of the
  // old coast the authored island is kept exactly.
  // `landFade` is how many degrees inside the sector the land's likelihood fades
  // in, so the noise, not the sector's edge, draws the coast there. Far from the old island the
  // sector opens: from `spreadFrom` metres out it widens by `spread` degrees over `spreadOver` metres.
  join: { fromBearing: 86, toBearing: 165, fade: 5, landFade: 18, innerRadius: 0.865, outerRadius: 1.0, spread: 25, spreadFrom: 320, spreadOver: 200 },

  // Era 1: the granite and sandstone block. Each mass is a soft likelihood of
  // land, from 1 at its centre to 0 at its rim; `weight` scales it. Land stands
  // where the combined influence beats `threshold`, shifted by the fractal noise,
  // so the noise, not these ellipses, draws the coast.
  masses: [
    { x: -235, z: 365, rx: 330, rz: 330, weight: 1 },
    { x: -150, z: 540, rx: 190, rz: 150, weight: 0.85 },
    { x: -410, z: 320, rx: 160, rz: 230, weight: 0.85 },
    { x: -100, z: 190, rx: 160, rz: 150, weight: 0.95 },
    // Highwood's southern flank wraps the old island's north-west shore.
    { x: -170, z: 115, rx: 160, rz: 120, weight: 0.8 },
    // The western block: Westfell, Birch Flats and Alder Creek's basin between them. Its weight
    // above 1 carries the land out past the join sector's fade, to the west and south-west.
    { x: -720, z: 345, rx: 600, rz: 440, weight: 1.25 },
    // The northern block beyond Pine Draw, and the neck joining it to Fallow Ridge.
    { x: -380, z: 640, rx: 300, rz: 220, weight: 0.95 },
    { x: -340, z: 520, rx: 170, rz: 130, weight: 0.9 },
  ],
  continent: { relief: 34, threshold: 0.4 },
  warp: { wavelength: 360, amplitude: 70, octaves: 3, lacunarity: 2, gain: 0.5 },
  // Broad fractal shape: big bays and headlands.
  detail: { wavelength: 300, octaves: 3, lacunarity: 2, gain: 0.6, amplitude: 11 },
  // Fine fractal roughness. A gain near 0.7 roughens the coastline toward a
  // fractal dimension above 1.1; it is strongest within `coastBand` metres of
  // sea level and on hard rock, so the interior stays walkable.
  roughness: { wavelength: 37, octaves: 5, lacunarity: 2, gain: 0.6, amplitude: 3.6, coastBand: 5, interior: 0.25 },
  // The grid's outer margin is always open sea, sinking by up to `edgeSink` metres.
  edgeMargin: 80,
  edgeSink: 30,

  // Hard granite cores that the ice could not wear down: ridged crests, rock
  // bands and the summit. Strength fades over each core's radius.
  uplift: {
    cores: [
      // Cairn Summit's granite crown and its north-east crest. It stays first: the granite ground's
      // joints take their bearing from it. The ridge running north-west is set below, under `ridges`.
      { from: { x: -100, z: 216 }, to: { x: -72, z: 238 }, radius: 44, strength: 1 },
      { from: { x: -320, z: 330 }, to: { x: -120, z: 415 }, radius: 70, strength: 0.9 },
      { from: { x: -215, z: 540 }, to: { x: -110, z: 480 }, radius: 55, strength: 0.6 },
      { from: { x: -430, z: 520 }, to: { x: -380, z: 500 }, radius: 60, strength: 0.6 },
      // Westfell's granite, and the northern block's.
      { from: { x: -800, z: 430 }, to: { x: -480, z: 480 }, radius: 95, strength: 1 },
      { from: { x: -560, z: 640 }, to: { x: -440, z: 700 }, radius: 70, strength: 0.7 },
    ],
    ridged: { wavelength: 210, octaves: 6, lacunarity: 2.1, gain: 0.6 },
    height: 22,
  },
  // Cairn Summit's crown is pinned so the Fire Watch sees over Fallow Ridge, and high enough to
  // read as the island's mountain from the village. The crag is lopsided: a steep face toward the
  // north-east sea (`faceRadius`), a shorter shoulder the other way (`shoulderRadius`) where it
  // meets its ridge, and `radius` across. `plateau` is the share of the crag that stays near the
  // top. `shield` is how much of the crown erosion leaves alone.
  pins: [{ ...highwoodPlaces.cairnSummit, height: 80, toward: { x: -45, z: 265 }, faceRadius: 39, shoulderRadius: 72, radius: 34, plateau: 0.23, shield: 0.2 }],

  // Granite ridges: each crest runs through its points at their heights, and its flanks fall to
  // the land around over each point's `leftWidth` and `rightWidth` (left and right looking along
  // the crest), so a flank can be narrow in one place and broad in another. `round` turns an even
  // flank (0) into a rounded one (1). `shield` is how much of the ridge erosion leaves alone.
  ridges: [
    // Cairn's ridge runs north-west from the crown toward Fallow Ridge, falling in steps. Its
    // south-west flank is narrow by the crown, clear of the village, and broadens into the even
    // face the summit road switches back up; the north-east flank is steep.
    {
      crest: [
        { x: -95, z: 215, height: 68, leftWidth: 70, rightWidth: 60 },
        { x: -140, z: 265, height: 54, leftWidth: 150, rightWidth: 70 },
        { x: -185, z: 315, height: 40, leftWidth: 160, rightWidth: 75 },
        { x: -215, z: 360, height: 32, leftWidth: 120, rightWidth: 60 },
      ],
      round: 0.3,
      shield: 0.4,
    },
    // From Ferry Green the main ridge is end-on. Two weathered ribs run
    // across it, separated by a saddle. Leave the switchback to the north.
    {
      crest: [
        { x: -204, z: 191, height: 25, leftWidth: 46, rightWidth: 43 },
        { x: -175, z: 198, height: 47, leftWidth: 65, rightWidth: 55 },
        { x: -161, z: 192, height: 43, leftWidth: 58, rightWidth: 49 },
        { x: -139, z: 204, height: 61, leftWidth: 60, rightWidth: 51 },
        { x: -114, z: 210, height: 58, leftWidth: 47, rightWidth: 58 },
        { x: -92, z: 224, height: 71, leftWidth: 56, rightWidth: 49 },
        { x: -72, z: 238, height: 62, leftWidth: 49, rightWidth: 55 },
        { x: -61, z: 254, height: 53, leftWidth: 58, rightWidth: 37 },
        { x: -52, z: 255, height: 34, leftWidth: 41, rightWidth: 31 },
      ],
      round: 0.57,
      shield: 0.26,
    },
    // The granite neck joining Westfell to Fallow Ridge: the divide between Alder Creek and Pine Draw.
    {
      crest: [
        { x: -520, z: 520, height: 30, leftWidth: 60, rightWidth: 70 },
        { x: -450, z: 490, height: 30, leftWidth: 60, rightWidth: 80 },
        { x: -385, z: 425, height: 24, leftWidth: 60, rightWidth: 80 },
        { x: -340, z: 362, height: 24, leftWidth: 40, rightWidth: 50 },
      ],
      round: 0.45,
      shield: 0.9,
    },
  ] as readonly { crest: readonly { x: number, z: number, height: number, leftWidth: number, rightWidth: number }[], round: number, shield: number }[],

  // Resistant ribs and worn cuts on the village-facing crag. Heights
  // are residuals in metres. Bearings here are clockwise from north.
  scarp: {
    ribs: [
      { x: -152, z: 204, width: 28, reach: 45, turn: 0.13, rise: 22 },
      { x: -166, z: 208, width: 27, reach: 42, turn: -0.33, rise: 6 },
      { x: -132, z: 206, width: 13, reach: 51, turn: -0.82, rise: -17 },
      { x: -117, z: 195, width: 16, reach: 42, turn: -0.75, rise: -9 },
      { x: -65, z: 229, width: 13, reach: 47, turn: -0.53, rise: -22 },
      { x: -69, z: 207, width: 14, reach: 32, turn: -0.57, rise: -13 },
      { x: -38, z: 206, width: 26, reach: 58, turn: -0.42, rise: 29 },
      { x: -25, z: 208, width: 24, reach: 56, turn: -0.43, rise: 14 },
      { x: -41, z: 241, width: 18, reach: 27, turn: 0.19, rise: 19 },
      { x: -34, z: 244, width: 16, reach: 35, turn: 0.28, rise: 28 },
      { x: -28, z: 249, width: 12, reach: 22, turn: 0.25, rise: 18 },
      { x: -35, z: 228, width: 12, reach: 25, turn: -0.13, rise: 14 },
      { x: -81, z: 202, width: 12, reach: 47, turn: -0.5, rise: 6 },
      { x: -110, z: 208, width: 11, reach: 36, turn: -0.45, rise: -6 },
      { x: -35, z: 201, width: 21, reach: 38, turn: -0.31, rise: 8 },
    ],
    west: -171,
    east: -5,
    south: 185,
    north: 268,
    eastSkirt: 12,
    westSkirt: 16,
    southSkirt: 14,
    northSkirt: 24,
    shore: 3,
    bench: 8,
    crown: 77,
    shoulder: 11,
    summitClear: 7,
    summitSkirt: 5,
    crinkle: { wavelength: 14, octaves: 3, lacunarity: 2.2, gain: 0.53 },
    rough: 3.75,
  },

  // Era 2: glaciers carved broad U-shaped valleys toward the sea. Each valley has
  // a flat floor of `floorWidth` and walls rising over `wallWidth`. A valley cuts `depth` metres
  // into the land, or, with `floors`, down to its own floor height at each point, with the
  // stream's own channel (`thalweg`, metres deep) cut down the middle of the floor.
  valleys: [
    // Alder Creek's east fork, from Fallow Ridge's west flank, joining it at the cove.
    {
      points: [highwoodPlaces.creekHead, { x: -290, z: 318 }, { x: -325, z: 292 }, { x: -372, z: 258 }],
      floors: [21, 14, 9, 2],
      thalweg: 1,
      floorWidth: 16,
      wallWidth: 46,
      depth: 0,
    },
    // Pine Draw, between Fallow Ridge and the northern strait.
    {
      points: [{ x: -140, z: 440 }, highwoodPlaces.pineDraw, { x: -305, z: 438 }],
      floorWidth: 20,
      wallWidth: 50,
      depth: 13,
    },
  ] as readonly { points: readonly { x: number, z: number }[], floorWidth: number, wallWidth: number, depth: number, floors?: readonly number[], thalweg?: number }[],

  // Era 3: rivers. The stream-power law (E = K A^m S) and soil creep run on a `cellM` grid for
  // `steps` steps over the ground in `regions`, so its drainage organises into a branching
  // network instead of being drawn. Erodibility runs from `soft` ground to `hard` granite. Units
  // are the solver's own steps. Alder Creek's basin grows from the plain and the course set below;
  // short coastal streams drain the block's seaward fringe.
  fluvial: {
    cellM: 4,
    steps: 230,
    dt: 4,
    areaExponent: 0.5,
    // Soil creep against incision spaces the channels: about the square root of their ratio.
    diffusion: 0.45,
    lakeSpill: 0.004,
    // The random share of each step's routing, which keeps valleys off the grid's axes.
    routingSeed: 4127,
    // Metres per unit time the region rises, so ground stands highest where rivers cut slowest.
    rise: 0.035,
    erodibility: { soft: 0.008, hard: 0.003 },
    // Uneven rock: how far noise shifts the erodibility, as a power of two.
    patches: { wavelength: 90, octaves: 4, lacunarity: 2, gain: 0.55, strength: 2 },
    // The ground the rivers rework: the western and northern blocks, fading out over `fade` of
    // each ellipse's radius.
    regions: [
      { x: -800, z: 350, rx: 470, rz: 450, fade: 0.12 },
      { x: -440, z: 290, rx: 110, rz: 100, fade: 0.3 },
      { x: -390, z: 690, rx: 330, rz: 210, fade: 0.2 },
    ],
    // How much of the rain's gullying the graded ground is spared.
    rillCut: 0.97,
    // The share of its height above the sea the block keeps when the rivers begin: a worn-down plain.
    plain: 0.1,
    // Low uneven swells on that plain, which the side streams wander between.
    hummocks: { wavelength: 140, octaves: 3, lacunarity: 2, gain: 0.55, height: 5 },
    // Alder Creek's course across that plain, from its cove: the plain rose `along` metres per metre
    // up the course and `across` metres per metre away from it.
    course: {
      points: [{ x: -449, z: 256 }, { x: -478, z: 318 }, { x: -520, z: 345 }, { x: -575, z: 330 }, { x: -625, z: 352 }, { x: -660, z: 402 }, { x: -715, z: 425 }, { x: -775, z: 405 }, { x: -820, z: 360 }, { x: -900, z: 350 }],
      along: 0.008,
      across: 0.06,
    },
    // The western block's old rivers ran to a shore the waves have since cut back, so its coast
    // stands as cliffs, about `height` metres and uneven by noise, and its streams hang above the
    // sea. Only the coves let a river down to the tide.
    cliff: {
      height: 20,
      // The least the noise leaves of the cliff's height.
      least: 0.5,
      unevenness: { wavelength: 130, octaves: 3, lacunarity: 2, gain: 0.5 },
      coves: [
        { x: -420, z: 252, radius: 80, fade: 90 },
        { x: -540, z: 590, radius: 30, fade: 60 },
        { x: -330, z: 690, radius: 270, fade: 100 },
      ],
    },
  },
  // Rain carves the drainage and drops sediment into fans and flats.
  erosion: {
    droplets: 600000,
    lifetime: 70,
    inertia: 0.15,
    capacity: 4,
    minimumCapacity: 0.01,
    erosion: 0.12,
    deposition: 0.2,
    evaporation: 0.011,
    gravity: 4,
    radius: 3,
    floor: 0.5,
    maxSpeed: 6,
    deltaShare: 0.25,
  },
  // Frost: steepest stable rise per metre on soft ground and on granite.
  // Soft ground rests near a 35° scree slope; granite holds cliffs.
  // Granite weathers in layers `strataMetres` thick, so hard ground breaks into
  // benches and rock bands rather than even slopes.
  thermal: { iterations: 36, rate: 0.5, softTalus: 0.7, hardTalus: 2.4, strataMetres: 6, strataContrast: 0.5 },

  // Era 4: waves cut exposed headlands and leave sand in sheltered bays.
  // Exposure is compared with the shore within `compareRadius`: a cell that stands
  // out by `headlandAbove` is a headland, one that falls short by `bayBelow` a bay.
  coast: { rays: 16, reach: 150, reachInland: 14, compareRadius: 70, headlandAbove: 0.07, bayBelow: 0.015, hardRock: 0.45, cliffSlope: 0.9, beachRise: 1.5, beachFlatten: 0.55, rockReach: 7 },
  // The spill slope outlasts the asset's height rounding, so the baked grid drains too.
  drainage: { spill: 0.002, wetFlow: 400 },
  // How the generated island is measured: box sizes in cells for the coastline's
  // fractal dimension, slope bands as rise per metre, and what counts as steep.
  metrics: { boxSizes: [8, 16, 32, 64], slopeBands: [0.15, 0.3, 0.6, 1], steepRise: 0.6 },
} as const
