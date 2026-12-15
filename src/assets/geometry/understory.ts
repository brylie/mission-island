export const juniperFern = { name: 'Juniper fern fans', height: 0.53, bend: 0.5, color: '#72925d', seed: 1632 } as const
export const mirrorPoolRushes = { name: 'Mirror Pool rushes', height: 1.25, bend: 0.17, color: '#7b9362', seed: 2833 } as const
export const driftwoodMarram = { name: 'Driftwood marram', height: 0.45, bend: 0.24, color: '#b0b382', seed: 3301, widthScale: 0.24, blades: 11 } as const

export const understoryBladeGeometry = {
  leafAngleStep: 2.34,
  angleJitter: 0.26,
  heightScale: { base: 0.7, spread: 0.4 },
  bendScale: { base: 0.6, spread: 0.6 },
  rush: { width: 0.009, twist: 1.24, roots: 0.19, lean: 0.21, blades: 4, straw: 0.33 },
  marram: { width: 0.007, twist: 1.37, roots: 0.09, lean: 0.36, blades: 2, straw: 0.47 },
  fan: { leaves: 10, width: 0.104, length: 0.32, bend: 0.67, curl: 0.39, crimp: 0.024, root: 0.022, stem: 0.005, midrib: 0.17, dark: [0.127, 0.228, 0.095], light: [0.541, 0.66, 0.263], heart: [0.352, 0.535, 0.157], stemColor: [0.614, 0.614, 0.209] },
  stages: [0, 0.24, 0.51, 0.72, 0.89, 1],
  stubble: [0.221, 0.229, 0.089],
  reed: [0.342, 0.496, 0.197],
  tip: [0.587, 0.664, 0.341],
  salt: [0.773, 0.709, 0.419],
} as const
