export const shoreMeadow = {
  meadow: { x: 43.1, z: -11.2, east: 9.56, north: 12.52, fade: 3.64, density: 0.32, height: 1.17 },
  seed: 4791,
  flowers: [[42.62, 4.23, 1.65, 1, 0], [45.14, 2.61, 2.21, 1, 1], [41.39, -5.43, 1.96, 1, 3], [45.42, -4.87, 2.15, 0, 1], [40.04, -8.67, 1.81, 0, 2], [47.34, -9.72, 1.413, 1, 1], [45.47, -14.3, 1.54, 1, 2], [40.41, -15.8, 1.821, 0, 0], [44.86, -18.48, 1.22, 0, 3]],
} as const

export const sailLoftSite = {
  fragments: [
    { x: 39.19, z: -8.13, w: 4.12, d: 0.53, h: 0.468 },
    { x: 46.93, z: -8.57, w: 3.64, d: 0.53, h: 0.418 },
  ],
  mast: { x: 45.52, z: -8.57, w: 0.12, d: 0.12, h: 3.28 },
} as const

export const walkFootings = [...sailLoftSite.fragments, sailLoftSite.mast] as const

export const sailLoftFinish = {
  stone: { mortar: 0.59, dark: '#8b7863', light: '#b59b84', edge: 0.135, lean: 0.071, lap: 1.13, pin: 0.038, depth: 0.54, top: 0.63, base: 0.65, shift: 0.116, cut: 0.24, blocks: 0.611, twist: 0.087 },
  post: { foot: 0.15, crown: 0.092, sides: 9, oak: '#7d5033', paint: '#c45139', ring: 0.125, iron: '#434044', wraps: [0.61, 0.689, 1.832, 2.4, 3.185], rope: '#bf9758', brass: '#cd9c51', stud: 0.192, band: 0.046, cap: 0.164, step: 0.34 },
  sail: { panels: 16, depth: 0.635, length: 1.58, centre: 2.802, radius: 0.068, rise: 0.078, fall: 0.361, forward: 0.66, pulse: 4.7, ripple: 9.48, bend: 0.261, sag: 0.293, width: 0.565, scallop: 0.29, tilt: 0.179, visible: 125, shade: 0.72, from: 6, to: 9, festive: [0.92, 0.65, 0.328], windward: [0.788, 0.237, 0.13], shadow: [0.213, 0.327, 0.341] },
} as const
