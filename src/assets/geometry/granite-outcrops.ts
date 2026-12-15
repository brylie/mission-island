// Shapes of Highwood's granite outcrops and clitter boulders (highwood-outcrops.ts lays
// them out, granite-blocks.ts shapes them). An outcrop is a stack of woolsacks: joint
// blocks whose corners weathered round first, long along the joint grain, stacked
// off-centre and sometimes topped by a perched boulder. Clitter is a single rounder
// boulder. Sizes are metres; ranges are [least, most].

export const graniteOutcropShape = {
  // A weathered block is not a box: a rock is left out if more than `maxUprightShare` of a block's
  // surface stands as upright wall (facets whose normal rises less than `uprightNormalY`), as
  // when a boulder comes to rest on a lip and its foot hangs down the drop.
  weathering: { maxUprightShare: 0.07, uprightNormalY: 0.005 },
  outcrop: {
    slabs: [1, 3],
    widthM: [1.2, 2.7],
    // A lone block is no wider than this, so its downhill face never reads as a pillar.
    loneWidthM: 2.4,
    // Length along the joint grain, as a multiple of the width.
    lengthRatio: [1.1, 1.6],
    // A block's height is this share of its mean width and length, so blocks read as thick
    // pillows like those in the Great Staple Tor reference photo (an art choice, unsourced).
    // It is kept within `heightM` so each step up stays one a walker can jump. The same rule
    // holds for a steep face's crags.
    heightRatio: [0.36, 0.5],
    heightM: [0.45, 1.3],
    // Each block up is this share of the one below in width and, separately, in length:
    // some grow, so a stack never tapers like a pyramid. It slips `slip` of the lower
    // block's length along the grain, either way, and up to `slipAcross` of its width across.
    resize: [0.65, 1.15],
    slip: [0.2, 0.4],
    slipAcross: 0.12,
    // Turn from the joint grain, either way, in radians.
    twistRad: 0.16,
  },
  // A block's centre stays within this share of the lower block's half length and half
  // width, so it rests on it, though its far end may overhang.
  supportShare: 0.8,
  // Upper blocks sit this share of their height down into the block below, closing the
  // gap between a rounded top and a rounded underside into a horizontal joint.
  sinkShare: 0.14,
  // A boulder left perched on an outcrop of fewer than `belowSlabs` blocks, at `chance` per
  // outcrop on crests and `slopeChance` elsewhere. It rests toward one end of the top
  // block, `alongShare` of its half length from the middle, never centred like a finial.
  // Its width is a share of the top block's, up to `maxWidthM` so it stays a step a walker
  // can still climb, its length a multiple of its width and its height a share of its width.
  perch: { chance: 0.45, slopeChance: 0.15, belowSlabs: 3, alongShare: [0.25, 0.45], widthShare: [0.38, 0.62], maxWidthM: 1.5, lengthRatio: [1, 1.35], heightRatio: [0.55, 0.8] },
  clitter: {
    widthM: [0.35, 1.3],
    lengthRatio: [1, 1.5],
    heightRatio: [0.45, 0.8],
  },
  // Each block leans by up to this much rise per metre either way, along and across it, so
  // blocks don't all lie dead level; boulders, loose or perched, lean further.
  tilt: { block: 0.06, boulder: 0.11 },
  // An outcrop stands this share of the way from the lowest to the highest ground under
  // it, so its uphill side is buried and its downhill face isn't a tall wall, but never
  // with more than `1 - shoulderShare` of its foot block's height below the highest ground.
  standShare: 0.42,
  shoulderShare: 0.3,
  embedM: { outcrop: 0.4, clitter: 0.15 },
  // Walkers meet each block as its footprint rectangle with corners rounded by this share of
  // its half width, which holds the squarest woolsack's worn corners (highwood-solids.ts).
  solidCornerShare: 0.5,
} as const

// How a woolsack is built (granite-blocks.ts): rings from the foot up, each a superellipse
// in plan, bent by a few slow waves and a little jitter, then capped by a low dome.
// A `block` is a joint block; a `boulder` is rounder, for clitter and perched stones.
export const graniteBlockForm = {
  // Points round each ring.
  sides: { block: 10, boulder: 8 },
  // Rings as [share of the height, share of the half length and half width]. The block
  // bulges at mid height and rounds off above and below; the crown dome closes the top.
  rings: {
    block: [[0, 0.66], [0.12, 0.86], [0.32, 0.95], [0.6, 1], [0.82, 0.92], [0.95, 0.72]],
    boulder: [[0, 0.62], [0.28, 0.95], [0.6, 0.96], [0.84, 0.7], [0.95, 0.38]],
  },
  // Superellipse exponent in plan: 2 is an ellipse, higher is squarer with rounded corners.
  squareness: { block: [3.2, 4.2], boulder: [2, 2.6] },
  // Each ring's size varies up to this share either way.
  ringJitter: 0.02,
  // Slow waves round each ring: `lobes` bumps per turn, `share` of the radius, their phase
  // drifting up to `driftRad` from foot to crown so the bumps twist rather than extrude.
  waves: [
    { lobes: 2, share: 0.06, driftRad: 1.2 },
    { lobes: 3, share: 0.045, driftRad: 1.8 },
  ],
  // Each point moves up to this share of its radius either way.
  jitter: 0.04,
  // The crown sags up to this share of the height toward one side, unevenly.
  crownSag: 0.1,
  // A lowest block skips its pinched first ring, and a lowest block or boulder spreads from
  // its lowest ring to this share of its half size where it meets the ground. A block's
  // foot reaches past its widest ring, so a downhill face slopes out into the hill instead
  // of standing as a stem under a cap.
  footRadius: { block: 1.04, boulder: 0.8 },
  // Below a lowest block the face down to the ground is cut into a step every `stepM`
  // metres, at most `maxSteps`. Each step's ring holds back up to `jitter` of its share
  // of the flare, so the steps are uneven but each still reaches out past the one above.
  skirt: { stepM: 0.6, maxSteps: 4, jitter: 0.8 },
} as const

// Colour multipliers over the granite recipe, matched to the terrain's granite
// (highwoodGranite.tint): weathered tops carry lichen, sides stay buff-grey.
export const graniteOutcropFinish = {
  rind: { sample: 0.39, patch: 0.28, cuts: 2, toe: 0.13, rim: 0.85, lean: 0.39, cells: 0.76, seed: 20152, scale: 2.4, stain: 0.47, lichen: 0.75, main: 0.67, shade: 0.61, dark: 0.84, tone: 0.26, spark: 0.53, red: 0.37, green: 0.06, blue: 0.32 },
  top: [0.95, 0.93, 0.78],
  // Sides a little darker than the terrain's granite, so a block stands off the hill.
  side: [0.81, 0.75, 0.63],
  // A facet whose upward normal is at least this share of its length is lit as a top.
  topNormalY: 0.62,
  // Each block's brightness varies up to this share either way.
  toneSpread: 0.07,
  // Crystals at the same size as the terrain's granite.
  repeatsPerMetre: 2.6,
  // Highwood's tile size: one merged mesh per tile, so off-screen tiles are culled.
  tileM: 64,
} as const

// Lowland stones keep the same overall width, depth and summit height.
export const tideProfile = {
  // Radii reach the walking width just as the long shoulder enters the soil.
  shoulders: [[0, 0.88], [0.334, 1], [0.601, 0.9], [0.825, 0.72], [0.945, 0.44], [0.988, 0.22]],
  crown: [[0, 0.87], [0.31, 1], [0.49, 0.92], [0.73, 0.703], [0.928, 0.414], [0.986, 0.224]],
  radius: 1.046,
  lean: 0.206,
  sheer: 0.245,
  worn: 1.81,
  joint: 2.754,
  tooth: 0.149,
  cap: 0.42,
  cheeks: 0.35,
  side: [0.81, 0.797, 0.71],
  top: [0.917, 0.888, 0.775],
} as const

export const strandFinish = {
  slip: 0.096,
  low: 0.13,
  mark: 0.156,
  day: 0.927,
  green: 0.959,
  blue: 0.973,
  seam: 0.27,
  stone: ['#a39c90', '#918f88'],
} as const
