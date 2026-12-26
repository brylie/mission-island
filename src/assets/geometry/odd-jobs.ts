// Small things that odd jobs and callouts set down on the island. Every model is a short list of
// parts in metres, standing on y = 0. `turn` is [x, y, z] in radians.
export interface PropPart {
  shape: 'box' | 'round' | 'ball'
  at: readonly [number, number, number]
  // box: width, height, depth. round: top diameter, base diameter, height. ball: three diameters.
  size: readonly [number, number, number]
  color: string
  turn?: readonly [number, number, number]
}

const rope = '#c9a86a'
const twine = '#2f8f9c'
const bark = '#6f5242'
const heartwood = '#d9ae78'
const pine = '#3f6656'
const pineTip = '#527a5c'
const char = '#2c2422'
const wicker = '#b88655'
const wickerRim = '#dbb887'
const plank = '#a97c55'
const dark = '#3a4a4a'
const steel = '#9fb0ae'
const paper = '#d8b684'
const cream = '#fff3d6'
const red = '#c9503f'

export const oddPropModels = {
  'litter': [
    { shape: 'round', at: [0.17, 0.06, 0.02], size: [0.11, 0.12, 0.27], color: '#7fc4c0', turn: [0, 0.4, 1.5] },
    { shape: 'round', at: [0.335, 0.065, -0.05], size: [0.045, 0.06, 0.09], color: cream, turn: [0, 0.4, 1.5] },
    { shape: 'round', at: [-0.16, 0.035, 0.04], size: [0.4, 0.42, 0.06], color: twine },
    { shape: 'round', at: [-0.16, 0.075, 0.04], size: [0.27, 0.3, 0.05], color: '#e58a4a' },
    { shape: 'round', at: [0.02, 0.05, -0.2], size: [0.1, 0.1, 0.15], color: red, turn: [1.5, 0, 0.5] },
  ],
  'parcel': [
    { shape: 'box', at: [0, 0.17, 0], size: [0.46, 0.34, 0.34], color: paper },
    { shape: 'box', at: [0, 0.17, 0], size: [0.05, 0.35, 0.35], color: rope },
    { shape: 'box', at: [0, 0.17, 0], size: [0.47, 0.35, 0.05], color: rope },
    // The cords knot into a loop to carry it by.
    { shape: 'box', at: [-0.065, 0.385, 0], size: [0.022, 0.1, 0.022], color: rope, turn: [0, 0, -0.3] },
    { shape: 'box', at: [0.065, 0.385, 0], size: [0.022, 0.1, 0.022], color: rope, turn: [0, 0, 0.3] },
    { shape: 'box', at: [0, 0.43, 0], size: [0.12, 0.022, 0.022], color: rope },
    { shape: 'box', at: [0.13, 0.344, -0.09], size: [0.13, 0.006, 0.09], color: cream },
    { shape: 'box', at: [-0.13, 0.2, -0.173], size: [0.03, 0.14, 0.006], color: red },
    { shape: 'box', at: [-0.13, 0.26, -0.174], size: [0.07, 0.07, 0.006], color: red, turn: [0, 0, 0.785] },
  ],
  'sticks': [
    { shape: 'round', at: [0, 0.05, 0], size: [0.045, 0.07, 0.8], color: bark, turn: [1.57, 0.2, 0] },
    { shape: 'round', at: [0.09, 0.05, 0.03], size: [0.04, 0.06, 0.72], color: '#8a6950', turn: [1.57, -0.12, 0] },
    { shape: 'round', at: [-0.1, 0.05, -0.02], size: [0.05, 0.05, 0.66], color: bark, turn: [1.57, 0.05, 0] },
    { shape: 'round', at: [0.02, 0.12, 0], size: [0.04, 0.06, 0.74], color: '#9a7558', turn: [1.57, 0.34, 0] },
    { shape: 'ball', at: [0.27, 0.07, 0.16], size: [0.12, 0.14, 0.12], color: '#8f6242' },
    { shape: 'ball', at: [-0.26, 0.06, 0.2], size: [0.1, 0.12, 0.1], color: '#a3714c' },
  ],
  'float': [
    { shape: 'ball', at: [0, 0.15, 0], size: [0.34, 0.3, 0.34], color: '#f0803c' },
    { shape: 'round', at: [0, 0.15, 0], size: [0.35, 0.35, 0.05], color: cream },
    { shape: 'round', at: [0, 0.32, 0], size: [0.06, 0.09, 0.07], color: dark },
    { shape: 'round', at: [0.24, 0.02, 0.05], size: [0.03, 0.03, 0.42], color: rope, turn: [0, 0.3, 1.5] },
  ],
  'leaves': [
    { shape: 'box', at: [0, 0.015, 0], size: [0.78, 0.03, 0.46], color: dark },
    { shape: 'ball', at: [-0.15, 0.05, 0.02], size: [0.44, 0.14, 0.34], color: '#a4703c' },
    { shape: 'ball', at: [0.17, 0.05, -0.03], size: [0.38, 0.12, 0.32], color: '#c58a3f' },
    { shape: 'ball', at: [0.02, 0.09, 0.05], size: [0.28, 0.1, 0.22], color: '#7f7a3f' },
    { shape: 'box', at: [0.3, 0.04, 0.17], size: [0.14, 0.01, 0.09], color: '#d9a24c', turn: [0.2, 0.7, 0.1] },
    { shape: 'box', at: [-0.33, 0.045, -0.14], size: [0.13, 0.01, 0.08], color: '#b5552f', turn: [-0.15, 1.9, 0.2] },
  ],
  'tray': [
    { shape: 'box', at: [0, 0.05, 0], size: [0.72, 0.1, 0.44], color: plank },
    { shape: 'box', at: [0, 0.1, 0], size: [0.64, 0.03, 0.36], color: '#4a372c' },
    { shape: 'ball', at: [-0.22, 0.17, -0.07], size: [0.12, 0.1, 0.12], color: '#8fb95c' },
    { shape: 'ball', at: [-0.07, 0.17, 0.08], size: [0.11, 0.11, 0.11], color: '#79a850' },
    { shape: 'ball', at: [0.08, 0.17, -0.07], size: [0.12, 0.1, 0.12], color: '#8fb95c' },
    { shape: 'ball', at: [0.23, 0.17, 0.07], size: [0.11, 0.11, 0.11], color: '#79a850' },
    { shape: 'box', at: [0.32, 0.19, -0.17], size: [0.07, 0.16, 0.012], color: cream },
  ],
  'ribbon': [
    { shape: 'round', at: [0, 0.6, 0], size: [0.09, 0.12, 1.2], color: plank },
    { shape: 'round', at: [0, 1.22, 0], size: [0.02, 0.1, 0.07], color: heartwood },
    { shape: 'box', at: [0, 0.98, 0], size: [0.125, 0.07, 0.125], color: '#b9a48a' },
    { shape: 'box', at: [0.1, 0.88, 0], size: [0.11, 0.05, 0.012], color: '#b9a48a', turn: [0, 0, -0.9] },
  ],
  'ribbon-tied': [
    { shape: 'round', at: [0, 0.6, 0], size: [0.09, 0.12, 1.2], color: plank },
    { shape: 'round', at: [0, 1.22, 0], size: [0.02, 0.1, 0.07], color: heartwood },
    { shape: 'box', at: [0, 0.98, 0], size: [0.135, 0.1, 0.135], color: '#f0a23c' },
    { shape: 'box', at: [0.17, 0.9, 0.02], size: [0.26, 0.08, 0.014], color: '#f0a23c', turn: [0.2, 0.2, -0.6] },
    { shape: 'box', at: [0.12, 0.84, -0.03], size: [0.24, 0.08, 0.014], color: cream, turn: [-0.2, -0.3, -1] },
  ],
  'kit': [
    { shape: 'box', at: [0, 0.17, 0], size: [0.48, 0.34, 0.2], color: '#2e7d5b' },
    { shape: 'box', at: [0, 0.17, -0.102], size: [0.17, 0.055, 0.008], color: cream },
    { shape: 'box', at: [0, 0.17, -0.103], size: [0.055, 0.17, 0.008], color: cream },
    { shape: 'box', at: [0, 0.17, 0.102], size: [0.17, 0.055, 0.008], color: cream },
    { shape: 'box', at: [0, 0.17, 0.103], size: [0.055, 0.17, 0.008], color: cream },
    { shape: 'box', at: [0, 0.37, 0], size: [0.2, 0.05, 0.05], color: dark },
  ],
  'sign': [
    // Three boot prints heading +z, and a dropped scarf a searcher can spot from the path.
    { shape: 'box', at: [-0.13, 0.01, -0.5], size: [0.13, 0.012, 0.21], color: '#3d3028' },
    { shape: 'box', at: [-0.13, 0.01, -0.67], size: [0.11, 0.012, 0.09], color: '#3d3028' },
    { shape: 'box', at: [0.13, 0.01, 0], size: [0.13, 0.012, 0.21], color: '#3d3028' },
    { shape: 'box', at: [0.13, 0.01, -0.17], size: [0.11, 0.012, 0.09], color: '#3d3028' },
    { shape: 'box', at: [-0.13, 0.01, 0.5], size: [0.13, 0.012, 0.21], color: '#3d3028' },
    { shape: 'box', at: [-0.13, 0.01, 0.33], size: [0.11, 0.012, 0.09], color: '#3d3028' },
    { shape: 'box', at: [0.32, 0.035, -0.02], size: [0.42, 0.022, 0.15], color: red, turn: [0.04, 0.6, 0.04] },
    { shape: 'box', at: [0.19, 0.04, 0.069], size: [0.05, 0.024, 0.152], color: '#e8c46a', turn: [0.04, 0.6, 0.04] },
    { shape: 'box', at: [0.62, 0.035, -0.155], size: [0.32, 0.022, 0.15], color: red, turn: [-0.04, 0.1, -0.04] },
    { shape: 'box', at: [0.73, 0.032, -0.166], size: [0.05, 0.024, 0.152], color: '#e8c46a', turn: [-0.04, 0.1, -0.04] },
  ],
  'feed': [
    { shape: 'round', at: [0, 0.16, 0], size: [0.34, 0.26, 0.32], color: steel },
    { shape: 'round', at: [0, 0.315, 0], size: [0.3, 0.3, 0.02], color: '#d9b45c' },
    { shape: 'round', at: [0, 0.33, 0], size: [0.12, 0.28, 0.07], color: '#c99f46' },
    { shape: 'round', at: [0, 0.31, 0], size: [0.37, 0.37, 0.025], color: '#7d8f8d' },
    { shape: 'round', at: [0, 0.335, 0], size: [0.31, 0.31, 0.03], color: '#d9b45c' },
    { shape: 'box', at: [-0.165, 0.41, 0], size: [0.014, 0.2, 0.02], color: dark, turn: [0, 0, -0.15] },
    { shape: 'box', at: [0.165, 0.41, 0], size: [0.014, 0.2, 0.02], color: dark, turn: [0, 0, 0.15] },
    { shape: 'box', at: [0, 0.5, 0], size: [0.31, 0.025, 0.025], color: dark },
  ],
  'limb': [
    { shape: 'round', at: [0, 0.13, 0], size: [0.13, 0.22, 1.7], color: bark, turn: [1.57, 0.5, 0] },
    { shape: 'round', at: [-0.415, 0.13, -0.745], size: [0.2, 0.2, 0.02], color: heartwood, turn: [1.57, 0.5, 0] },
    { shape: 'round', at: [0.36, 0.22, 0.2], size: [0.05, 0.09, 0.8], color: bark, turn: [1.2, 1.3, 0] },
    { shape: 'round', at: [0, 0.24, 0.42], size: [0.05, 0.08, 0.7], color: bark, turn: [1.2, -0.7, 0] },
    // Boughs: flattened sprays of needles that lie along each branch.
    { shape: 'ball', at: [0.22, 0.17, 0.4], size: [0.5, 0.16, 0.62], color: pine, turn: [0, 0.5, 0] },
    { shape: 'ball', at: [0.4, 0.15, 0.74], size: [0.36, 0.13, 0.56], color: pineTip, turn: [0, 0.5, 0] },
    { shape: 'ball', at: [0.45, 0.27, 0.22], size: [0.38, 0.14, 0.46], color: pineTip, turn: [-0.37, 1.3, 0] },
    { shape: 'ball', at: [0.74, 0.37, 0.3], size: [0.32, 0.12, 0.5], color: pine, turn: [-0.37, 1.3, 0] },
    { shape: 'ball', at: [-0.06, 0.28, 0.49], size: [0.36, 0.14, 0.44], color: pine, turn: [-0.37, -0.7, 0] },
    { shape: 'ball', at: [-0.23, 0.38, 0.69], size: [0.3, 0.12, 0.46], color: pineTip, turn: [-0.37, -0.7, 0] },
  ],
  'cloth': [
    { shape: 'box', at: [0, 0.03, 0], size: [0.6, 0.02, 0.42], color: '#f7ead2', turn: [0.05, 0.3, 0.08] },
    { shape: 'ball', at: [0.18, 0.08, 0.09], size: [0.38, 0.12, 0.26], color: '#6fb1b5', turn: [0, 0.9, 0] },
    { shape: 'ball', at: [-0.22, 0.07, -0.1], size: [0.32, 0.1, 0.2], color: '#e78f68', turn: [0, -0.5, 0] },
    { shape: 'box', at: [0.32, 0.06, -0.17], size: [0.05, 0.03, 0.13], color: heartwood, turn: [0, 0.8, 0] },
  ],
  'basket': [
    { shape: 'round', at: [0, 0.2, 0], size: [0.74, 0.58, 0.4], color: wicker },
    { shape: 'round', at: [0, 0.4, 0], size: [0.8, 0.8, 0.055], color: wickerRim },
    { shape: 'round', at: [0, 0.415, 0], size: [0.66, 0.66, 0.045], color: '#6b4a34' },
    { shape: 'round', at: [0, 0.2, 0], size: [0.69, 0.67, 0.04], color: wickerRim },
  ],
  'crate': [
    { shape: 'box', at: [0, 0.06, 0], size: [0.86, 0.06, 0.56], color: '#7d5a40' },
    { shape: 'box', at: [0, 0.27, -0.27], size: [0.9, 0.42, 0.04], color: plank },
    { shape: 'box', at: [0, 0.27, 0.27], size: [0.9, 0.42, 0.04], color: plank },
    { shape: 'box', at: [-0.43, 0.27, 0], size: [0.04, 0.42, 0.52], color: '#94694a' },
    { shape: 'box', at: [0.43, 0.27, 0], size: [0.04, 0.42, 0.52], color: '#94694a' },
    { shape: 'box', at: [0, 0.33, -0.293], size: [0.34, 0.15, 0.008], color: cream },
  ],
  'buckets': [
    { shape: 'box', at: [0, 0.32, 0], size: [1.3, 0.05, 0.36], color: plank },
    { shape: 'box', at: [-0.56, 0.15, 0], size: [0.06, 0.3, 0.34], color: '#7d5a40' },
    { shape: 'box', at: [0.56, 0.15, 0], size: [0.06, 0.3, 0.34], color: '#7d5a40' },
    { shape: 'round', at: [-0.4, 0.49, 0], size: [0.31, 0.23, 0.29], color: red },
    { shape: 'round', at: [0, 0.49, 0], size: [0.31, 0.23, 0.29], color: red },
    { shape: 'round', at: [0.4, 0.49, 0], size: [0.31, 0.23, 0.29], color: red },
    { shape: 'round', at: [-0.4, 0.64, 0], size: [0.16, 0.29, 0.05], color: '#e6cc93' },
    { shape: 'round', at: [0, 0.64, 0], size: [0.16, 0.29, 0.05], color: '#e6cc93' },
    { shape: 'round', at: [0.4, 0.64, 0], size: [0.16, 0.29, 0.05], color: '#e6cc93' },
  ],
  'bucket': [
    { shape: 'round', at: [0, 0.15, 0], size: [0.31, 0.23, 0.29], color: red },
    { shape: 'round', at: [0, 0.3, 0], size: [0.16, 0.29, 0.05], color: '#e6cc93' },
    { shape: 'box', at: [-0.14, 0.38, 0], size: [0.014, 0.2, 0.02], color: dark, turn: [0, 0, -0.15] },
    { shape: 'box', at: [0.14, 0.38, 0], size: [0.014, 0.2, 0.02], color: dark, turn: [0, 0, 0.15] },
    { shape: 'box', at: [0, 0.47, 0], size: [0.26, 0.025, 0.025], color: dark },
  ],
  'bin': [
    // Scorched rather than black, so it still reads as a wooden bin. Each side is charred at its rim.
    { shape: 'box', at: [0, 0.3, -0.32], size: [0.8, 0.6, 0.06], color: '#6e5140' },
    { shape: 'box', at: [0, 0.24, 0.32], size: [0.8, 0.48, 0.06], color: '#6e5140' },
    { shape: 'box', at: [-0.38, 0.28, 0], size: [0.06, 0.56, 0.6], color: '#5e4436' },
    { shape: 'box', at: [0.38, 0.22, 0], size: [0.06, 0.44, 0.6], color: '#5e4436' },
    { shape: 'box', at: [0, 0.545, -0.32], size: [0.81, 0.12, 0.07], color: char },
    { shape: 'box', at: [0, 0.435, 0.32], size: [0.81, 0.1, 0.07], color: char },
    { shape: 'box', at: [-0.38, 0.505, 0], size: [0.07, 0.12, 0.59], color: char },
    { shape: 'box', at: [0.38, 0.395, 0], size: [0.07, 0.1, 0.59], color: char },
    { shape: 'box', at: [0, 0.2, -0.351], size: [0.8, 0.018, 0.006], color: '#33271f' },
    { shape: 'box', at: [0, 0.2, 0.351], size: [0.8, 0.018, 0.006], color: '#33271f' },
    { shape: 'ball', at: [0, 0.2, 0], size: [0.7, 0.3, 0.56], color: '#7b7470' },
  ],
} as const satisfies Record<string, readonly PropPart[]>

// How far each carried thing hangs below the fist, and how far out the fist goes so the thing clears the leg.
// Small things go in a pocket and are not drawn.
export const oddCarry = {
  bucket: { drop: 0.47, out: 0.37 },
  feed: { drop: 0.5, out: 0.4 },
  kit: { drop: 0.37, out: 0.33 },
  parcel: { drop: 0.43, out: 0.4 },
} as const
// The fist’s height and reach forward beside the hip. Loads turn to run fore and aft, like the handle in the fist.
export const oddHold = { y: 0.71, z: 0.05, turn: -1.5708 } as const

export const oddPropStage = { columns: 4, spacing: 1.7 } as const

export const oddWorkLook = {
  // The yard fire uses the lookout flames, narrowed to fit inside the bin.
  binFlameSpread: 0.3,
  // Draw things only near the camera, and label only the closest few.
  drawM: 70,
  tagM: 30,
  tags: 4,
  spotRing: 1.7,
  homeRing: 3.4,
  spotColor: '#ffd577',
  homeColor: '#67ecdc',
  spotTagHeight: 1.05,
  tallTagHeight: 2.3,
  figureTagHeight: 2.2,
  eweTagHeight: 1.35,
  fireTagHeight: 2.6,
  binLift: 0.12,
  // The bin and its stand stay a moment after the fire is out, while the last smoke clears.
  binLingerSeconds: 5,
  // In Island view one label marks each piece of work.
  overviewTagHeight: 6,
  map: {
    spot: 3.2,
    home: 4.4,
    callout: 5,
    spotColor: '#ffd577',
    homeColor: '#67ecdc',
    urgent: '#ff9a70',
    edge: '#3b2f1c',
    // A search ring keeps its true size, but never smaller than a player can make out.
    ring: { least: 16, width: 2.5, under: 5.5, fill: '#ff9a7033' },
    // The map closes in on a job's own ground, with this margin, once a player is there.
    frame: { marginM: 14, leastM: 70, leaveM: 10, worthwhile: 1.5 },
    place: { font: '700 13px system-ui, sans-serif', color: '#fff3d0', edge: '#193d45', edgeWidth: 4, inset: 8 },
  },
} as const

// Clothes for the walkers, chosen to show up against pine and grass.
export const walkerLooks = {
  Ada: { slot: 31, look: { uniform: 'default', shirt: 'fieldcoat', skin: 'cocoa', hair: 'coils', hairColor: 'black', hat: 'none', shoes: 'brown', eyes: 'almond', trousers: 'slate' } },
  Sol: { slot: 32, look: { uniform: 'default', shirt: 'oilskin', skin: 'sienna', hair: 'short', hairColor: 'chestnut', hat: 'none', shoes: 'brown', eyes: 'round', trousers: 'sand' } },
  Imre: { slot: 33, look: { uniform: 'default', shirt: 'coral', skin: 'ivory', hair: 'waves', hairColor: 'silver', hat: 'none', shoes: 'dark', eyes: 'soft', trousers: 'slate' } },
} as const

export const strayEwe = { name: 'Burnet', scale: 0.84, fleece: '#e3cfae', bib: '#a37e5f', face: '#5a3f36', nose: '#2d2024' } as const
