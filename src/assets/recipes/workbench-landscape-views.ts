// Metres above the deck, sea datum or local ground. A walk is always
// framed from the same world location that the crew can visit.
export const walkOrbits = {
  tree: { height: 1.99, alpha: -1.65, beta: 1.55, radius: 6.87, hour: 9, time: 60 },
  house: { height: 1.24, alpha: 1.1, beta: 1.35, radius: 7.47, hour: 13, time: 130 },
  landing: { height: 0.39, alpha: -1.16, beta: 1.19, radius: 7.47, hour: 8, time: 45 },
  stones: { height: 1.64, alpha: -1.11, beta: 1.51, radius: 6.56, hour: 11, time: 19 },
  garden: { height: 0.82, alpha: -1.38, beta: 1.33, radius: 4.71, hour: 19, time: 263 },
  survey: { height: 1.45, alpha: -1.94, beta: 1.47, radius: 4.09, hour: 13, time: 67 },
  arch: { height: 1.84, alpha: 1.97, beta: 1.26, radius: 8.67, hour: 7, time: 5 },
  camp: { height: 1.29, alpha: 0.22, beta: 1.53, radius: 6.44, hour: 20, time: 295 },
  birds: { height: 1.02, alpha: -1.82, beta: 1.3, radius: 4.77, hour: 9.5, time: 12 },
} as const

export const shellglassView = {
  focus: { x: 45.35, z: -33.65, height: 0.49 },
  alpha: 2.11,
  beta: 1.09,
  radius: 7.45,
  hour: 13,
} as const

export const shellglassShots = {
  rising: { label: 'Shellglass rising tide', phase: 0.36 },
  retreating: { label: 'Shellglass retreating tide', phase: 0.76 },
  low: { label: 'Shellglass low water', phase: 0.96 },
  night: { label: 'Shellglass plankton at night', hour: 23, phase: 0.96 },
} as const

export const landscapeShotPresets = {
  'alder-marsh': { label: 'Alder · reed margin', focus: { x: -425, z: 227, height: 0.55 }, alpha: 0.35, beta: 1.31, radius: 5.2, hour: 16, time: 6 },
  'wind-fish': { label: 'Driftwood · the wind fish', focus: { x: 40.55, z: -52.25, height: -2.94 }, alpha: 1.26, beta: 1.45, radius: 3.27, hour: 10, time: 19 },
  'kelp-sun': { label: 'Driftwood · through the sunbeams', focus: { x: 38.5, z: -49, height: -1.34 }, alpha: -0.1, beta: 2.1, radius: 3.98, hour: 8.3, time: 19 },
  'kelp-cove': { label: 'Driftwood · kelp garden', focus: { x: 35, z: -43, height: -0.75 }, alpha: 0.5, beta: 1.34, radius: 2, hour: 11, time: 4 },
  'ferry-green': { label: 'Seabrook · Ferry Green', focus: { x: 45, z: 39, height: 1.8 }, alpha: -1.62, beta: 1.27, radius: 11.38, hour: 16, time: 4 },
  'sailmakers-walk': { label: 'Seabrook · Sailmakers’ walk', focus: { x: 43.75, z: -4, height: 1.2 }, alpha: 1.555, beta: 1.42, radius: 14, hour: 10.4, time: 4 },
  'seabrook-hall': { label: 'Seabrook · reading room', focus: { x: 35, z: 20, height: 2.7 }, alpha: -1.222, beta: 1.648, radius: 11.74, hour: 10, time: 4 },
  'pinewoods-sunrise': {
    label: 'Pinewoods sunrise',
    focus: { x: -39.7, z: 19.2, height: 4.05 },
    alpha: 0.43,
    beta: Math.PI / 2 + 0.025,
    radius: 14,
    hour: 6.4,
    time: 11,
  },
  'harbor-gulls': {
    label: 'Harbor gulls at the pilings',
    focus: { x: -44.5, z: -34, height: 0.9 },
    alpha: -2.41,
    beta: 1.31,
    radius: 12.5,
    hour: 12,
    time: 33.5,
  },
  'ferry-approach': {
    label: 'Ferry approach from Harbor Depot road',
    focus: { x: -30, z: -30, height: 1.2 },
    alpha: Math.PI / 2 - 0.05,
    beta: 1.32,
    radius: 24,
    hour: 11,
    time: 0,
  },
  'ferry-yard': {
    label: 'Ferry freight yard and tally board',
    focus: { x: -25, z: -26, height: 0.8 },
    alpha: 0.55,
    beta: 0.95,
    radius: 21,
    hour: 14,
    time: 0,
  },
  'harbor-sunset': {
    label: 'Harbor sunset',
    focus: { x: -45, z: -12, height: 0.25 },
    alpha: 2.87,
    beta: 1.55,
    radius: 15,
    hour: 17.4,
    time: 4,
  },
  'driftwood-fish': {
    label: 'Driftwood fish shallows',
    focusHeight: 1.6,
    alpha: 1.9,
    beta: 0.77,
    radius: 9.5,
    hour: 12,
    time: 0,
  },
  'seabrook-market-runoff': {
    label: 'Seabrook Market runoff',
    focus: { x: 38.72, z: 5.65, height: 1.60 },
    alpha: 1.92,
    beta: 1.17,
    radius: 7.4,
    hour: 13.5,
    time: 102.48,
  },
  'farm-thermal-gulls': {
    label: 'Gulls circling the farm thermal',
    focusHeight: 13,
    alpha: 2.6,
    beta: 1.62,
    radius: 15,
    hour: 13,
    time: 40,
  },
  'fernfall-overlook': {
    label: 'Fernfall overlook',
    focusHeight: 0.25,
    alpha: -Math.PI / 2,
    beta: 1.1,
    radius: 24,
    hour: 16.5,
    time: 0,
  },
} as const

export const landscapeControls = {
  coordinateLimits: { min: -1320, max: 1000, step: 0.1 },
  focusLimits: { min: -5, max: 80, step: 0.05 },
  hour: [16.5, 0, 24, 0.1],
  rain: [0, 0, 1, 0.01],
  drum: [0, 0, 100, 1],
  shaftIntensity: [100, 0, 150, 5],
} as const

export const packetOfficeView = { beta: 1.36, radius: 11.6, focus: 1.46, x: -21.76, z: -30.35 } as const

export const seaLens = {
  sunShafts: true,
  shaftIntensity: landscapeControls.shaftIntensity[0],
  blueLoop: landscapeControls.drum[0],
  goldFloat: landscapeControls.drum[0],
  windRise: false,
  schoolSail: false,
}
