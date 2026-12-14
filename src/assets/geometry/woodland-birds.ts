// Local +Z points into bark for the climber and along the gaze for
// the jay. Toes wrap the contact at the origin. Wings are spread at rest
// in the mesh, then folded by the rig around separate shoulder pivots.
const eye = [
  { kind: 'ellipsoid', at: [0.028, 0.008, 0.011], size: [0.01, 0.011, 0.01], paint: 'iris', bothSides: true },
  { kind: 'ellipsoid', at: [0.032, 0.008, 0.012], size: [0.005, 0.008, 0.008], paint: 'ink', bothSides: true },
  { kind: 'ellipsoid', at: [0.034, 0.01, 0.014], size: [0.002, 0.002, 0.002], paint: 'snow', bothSides: true },
] as const
const feathers = [
  { kind: 'ellipsoid', at: [0.055, 0, -0.024], size: [0.132, 0.019, 0.074], paint: 'ink' },
  { kind: 'fan', paint: 'ink', points: [[0.05, 0, 0], [0.129, 0.005, 0.003], [0.2, 0, -0.032], [0.188, 0, -0.055], [0.152, 0, -0.07], [0.051, 0, -0.061]] },
  { kind: 'fan', paint: 'snow', points: [[0.075, 0.011, -0.005], [0.101, 0.01, -0.009], [0.131, 0.004, -0.049], [0.088, 0.009, -0.044]] },
  { kind: 'fan', paint: 'slate', points: [[0.091, 0, -0.03], [0.161, 0, -0.038], [0.179, 0, -0.069], [0.14, 0, -0.075], [0.08, 0, -0.061]] },
] as const
const paint = { ink: '#211f25', slate: '#434350', horn: '#5e5147', snow: '#fff8df', iris: '#cfb986' }

export const spottedWoodpecker = {
  name: 'Great spotted woodpecker',
  lengthM: 0.24,
  size: '24 cm from bill to tail',
  segments: 8,
  paint: { ...paint, vent: '#ca3026', breast: '#e8d4af' },
  legs: {},
  joints: {
    body: {
      pivot: [0, 0.029, -0.068],
      shapes: [
        { kind: 'ellipsoid', paint: 'ink', at: [0, 0, 0], size: [0.071, 0.153, 0.072], tilt: [0.16, 0, 0] },
        { kind: 'ellipsoid', paint: 'breast', at: [0, 0.004, 0.018], size: [0.062, 0.129, 0.056], tilt: [0.16, 0, 0] },
        { kind: 'ellipsoid', paint: 'vent', at: [0, -0.05, 0.005], size: [0.043, 0.049, 0.045] },
        { kind: 'loft', axis: 'y', paint: 'ink', rings: [[-0.136, 0.067, 0.009, 0.003], [-0.107, 0.041, 0.016, 0.004], [-0.072, 0.005, 0.021, 0.008], [-0.036, -0.014, 0.023, 0.015]] },
        { kind: 'fan', paint: 'snow', points: [[0.021, -0.063, -0.004], [0.022, -0.088, 0.011], [0.014, -0.123, 0.055], [0.011, -0.083, 0.02]], bothSides: true },
      ],
    },
    toes: {
      pivot: [0.016, 0, 0],
      mirrored: true,
      shapes: [
        { kind: 'cone', paint: 'horn', at: [0, 0.001, -0.015], top: 0.007, bottom: 0.011, height: 0.035, sides: 5, tilt: [1.73, 0, 0] },
        { kind: 'ellipsoid', paint: 'horn', at: [0, 0, 0], size: [0.006, 0.031, 0.007], tilt: [0, 0, 0.34] },
        { kind: 'ellipsoid', paint: 'horn', at: [0.005, 0.004, -0.002], size: [0.004, 0.026, 0.005], tilt: [0, 0, -0.36] },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.071, 0.007],
      shapes: [
        { kind: 'ellipsoid', paint: 'ink', at: [0, 0.005, 0], size: [0.055, 0.061, 0.068] },
        { kind: 'ellipsoid', paint: 'snow', at: [0, -0.002, 0.01], size: [0.056, 0.041, 0.059] },
        { kind: 'ellipsoid', paint: 'ink', at: [0.025, -0.011, 0.006], size: [0.009, 0.039, 0.009], tilt: [-0.65, 0, 0], bothSides: true },
        { kind: 'ellipsoid', paint: 'vent', at: [0, 0.011, -0.027], size: [0.033, 0.023, 0.019] },
        { kind: 'cone', paint: 'slate', at: [0, 0, 0.048], top: 0.002, bottom: 0.016, height: 0.032, sides: 5, tilt: [1.57, 0, 0] },
        ...eye,
      ],
    },
    wing: {
      parent: 'body',
      pivot: [0.03, 0.042, -0.012],
      mirrored: true,
      shapes: [
        ...feathers,
        { kind: 'ellipsoid', paint: 'snow', at: [0.044, 0.008, -0.012], size: [0.077, 0.012, 0.033] },
        { kind: 'ellipsoid', paint: 'snow', at: [0.122, 0.004, -0.036], size: [0.012, 0.004, 0.019] },
        { kind: 'ellipsoid', paint: 'snow', at: [0.15, 0.003, -0.045], size: [0.01, 0.004, 0.017] },
      ],
    },
  },
} as const

export const jay = {
  name: 'Eurasian jay',
  lengthM: 0.34,
  size: '34 cm from bill to tail',
  segments: 8,
  paint: { ...paint, mantle: '#a56956', breast: '#d39979', crest: '#ecd2a4', iris: '#9dc3cc', blue: '#4f9fee' },
  legs: {},
  joints: {
    body: {
      pivot: [0, 0.092, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'mantle', at: [0, 0, 0], size: [0.096, 0.103, 0.188], tilt: [-0.46, 0, 0] },
        { kind: 'ellipsoid', paint: 'breast', at: [0, -0.012, 0.015], size: [0.091, 0.092, 0.165], tilt: [-0.46, 0, 0] },
        { kind: 'ellipsoid', paint: 'snow', at: [0, -0.031, -0.076], size: [0.06, 0.047, 0.056] },
        { kind: 'fan', paint: 'ink', points: [[-0.019, -0.028, -0.076], [0.019, -0.028, -0.076], [0.027, -0.085, -0.192], [0, -0.092, -0.205], [-0.027, -0.085, -0.192]] },
      ],
    },
    toes: {
      pivot: [0.019, 0, 0],
      mirrored: true,
      shapes: [
        { kind: 'cone', paint: 'horn', at: [0, 0.024, -0.009], top: 0.008, bottom: 0.005, height: 0.052, sides: 5, tilt: [-0.35, 0, 0] },
        { kind: 'ellipsoid', paint: 'horn', at: [0, 0, 0.005], size: [0.008, 0.006, 0.038] },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.062, 0.051],
      shapes: [
        { kind: 'ellipsoid', paint: 'crest', at: [0, 0.007, 0], size: [0.064, 0.07, 0.078] },
        { kind: 'ellipsoid', paint: 'breast', at: [0, 0.001, -0.017], size: [0.064, 0.057, 0.07] },
        { kind: 'ellipsoid', paint: 'ink', at: [0.024, -0.014, 0.023], size: [0.011, 0.048, 0.013], tilt: [0.76, 0, 0], bothSides: true },
        { kind: 'ellipsoid', paint: 'slate', at: [0.011, 0.038, -0.004], size: [0.005, 0.004, 0.036], tilt: [0.21, 0, 0], bothSides: true },
        { kind: 'cone', paint: 'ink', at: [0, 0.004, 0.05], top: 0.003, bottom: 0.02, height: 0.05, sides: 6, tilt: [1.6, 0, 0] },
        ...eye,
      ],
    },
    bill: { parent: 'head', pivot: [0, -0.003, 0.028], shapes: [{ kind: 'cone', paint: 'ink', at: [0, 0, 0.02], top: 0.004, bottom: 0.012, height: 0.042, sides: 5, tilt: [1.61, 0, 0] }] },
    wing: {
      parent: 'body',
      pivot: [0.044, 0.008, 0.031],
      mirrored: true,
      shapes: [
        ...feathers,
        { kind: 'ellipsoid', paint: 'blue', at: [0.043, 0.009, -0.019], size: [0.075, 0.012, 0.041] },
        { kind: 'ellipsoid', paint: 'ink', at: [0.025, 0.014, -0.02], size: [0.005, 0.004, 0.034] },
        { kind: 'ellipsoid', paint: 'ink', at: [0.039, 0.015, -0.02], size: [0.005, 0.004, 0.039] },
        { kind: 'ellipsoid', paint: 'ink', at: [0.053, 0.014, -0.02], size: [0.005, 0.004, 0.038] },
      ],
    },
  },
} as const
