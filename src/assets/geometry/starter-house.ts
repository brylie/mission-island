export const houseRoofRise = 1.65

const cream = '#fff3d0'
export const starterHouseModel = {
  foundation: { centerY: 0.12, edgeAllowance: 0.35, height: 0.25 },
  roof: {
    sideOverhang: 0.35,
    depthOverhang: 0.3,
    pitchDepth: 5,
    slope: { endRecess: 0.025, thickness: 0.19 },
    fascia: { rise: 0.06, widthAllowance: 0.1, height: 0.16, depth: 0.16, setback: 0.03 },
    gable: { inset: 0.22, triangles: [0, 2, 1, 3, 5, 4] },
    ridge: { rise: 0.01, widthAllowance: 0.07, height: 0.14, depth: 0.17 },
  },
  door: { centerY: 1.25, outset: 0.04, size: [1.26, 2.48, 0.13], color: '#395951' },
  windows: {
    sideFraction: 0.31,
    heightRatio: 0.61,
    frame: { outset: 0.04, size: [1.24, 1.03, 0.15], color: cream },
    glazing: { outset: 0.13, size: [0.96, 0.77, 0.06], color: '#4c7a83', litColor: '#ffc37a' },
    mullion: { outset: 0.17, size: [0.075, 0.8, 0.045], color: cream },
  },
  chimney: { houseMinimumWidth: 5, xRatio: 0.26, rise: 1.08, z: 0.6, size: [0.55, 1.55, 0.52], color: '#925c4b' },
} as const

// Pieces are in metres from the door centre on the outside of the wall.
export const joinery = {
  ivory: '#fff0cc',
  bronze: '#d49b4c',
  soot: '#403e37',
  marine: '#245963',
  dark: '#34433e',
  caps: { y: 1.91, width: 0.68, thickness: 0.12, pot: 0.32 },
  plinth: { rise: 0.48, proud: 0.07, cap: 0.1 },
  boards: { course: 0.27, lap: 0.032, relief: 0.038, weather: '#968465' },
  corner: { inset: 0.05, width: 0.16, depth: 0.14 },
  shutter: { shift: 0.78, w: 0.29, h: 1.03, d: 0.1, strap: 0.32 },
  reveal: { sill: 0.58, width: 1.43, depth: 0.37, height: 0.115, cross: 0.065, glazing: 0.205 },
  stair: { y: 0.09, z: 0.22, size: [1.73, 0.18, 0.6] },
  jamb: { y: 1.33, z: 0.12, dx: 0.7, size: [0.15, 2.46, 0.19] },
  inlay: { y: 0.87, z: 0.113, dx: 0.27, size: [0.42, 0.94, 0.055] },
  brass: { x: 0.48, y: 1.18, z: 0.2, size: 0.11 },
  lintel: { y: 2.56, z: 0.14, size: [1.75, 0.17, 0.32] },
  pane: { y: 1.87, z: 0.13, size: [0.9, 0.79, 0.06], mullion: 0.06, outset: 0.18 },
  hood: { y: 2.84, z: 0.42, size: [2.05, 0.13, 1.06], pitch: -0.3, brace: { y: 2.36, z: 0.41, dx: 0.78, size: [0.09, 0.79, 0.1], pitch: -0.75 } },
  sign: { afterglow: 0.41, y: 3.94, height: 0.75, depth: 0.15, widthRatio: 0.86, widest: 5.4, lip: 0.198, pixels: [768, 128], baseline: 91, font: 'bold 82px Georgia' },
  dial: { triangle: [0, 2, 1], y: 0.18, z: 0.513, back: 0.35, drop: 0.16, shoulder: 0.42, height: 1.16, peak: 0.928, wing: 0.712, diameter: 1.19, depth: 0.13, trim: 0.12, sides: 32, hand: 0.3, thick: 0.055 },
  canopy: { pieces: 11, height: 0.12, depth: 1.08, hem: 0.22, y: 3.29, pitch: -0.32, z: 0.52, drop: 0.19 },
  dormer: { z: 1.06, y: 0.7, width: 1.41, h: 1.47, d: 1.68, roofWidth: 0.98, pitch: 0.58, thickness: 0.14, overhang: 0.22, top: 1.55, offset: 0.4, face: 1.92, window: 0.78, bar: 0.08 },
  repair: { x: 0.21, y: 0.77, depth: 0.18, width: 0.85, h: 0.19 },
  signIndices: [0, 1, 2, 0, 2, 3],
  placards: { hall: 'HALL  ·  POST', tea: 'TIDE TEA', school: 'SCHOOL', market: 'MARKET', clinic: 'CLINIC' },
} as const
