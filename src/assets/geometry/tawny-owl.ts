// Tawny owl model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
// The bird is authored level, as it flies. Its perched clips pitch it upright.
export const tawnyOwlModel = {
  name: 'Tawny owl',
  size: '0.38 m long, wings 0.96 m across',
  lengthM: 0.42,
  segments: 10,
  paint: { brown: '#6b4a30', mottle: '#3d2a1c', buff: '#c9ad84', disc: '#b89a78', rim: '#4a3322', eye: '#0f0c0a', bill: '#b9b27a', spot: '#e6dcc4', flight: '#5a3f2a', foot: '#8d8676' },
  joints: {
    body: {
      pivot: [0, 0.13, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'brown', at: [0, 0, 0], size: [0.15, 0.14, 0.24] },
        { kind: 'ellipsoid', paint: 'buff', at: [0, -0.018, 0.012], size: [0.136, 0.115, 0.2] },
        // Dark streaks down the pale breast and belly.
        { kind: 'ellipsoid', paint: 'mottle', at: [0, -0.071, 0.03], size: [0.008, 0.012, 0.07] },
        { kind: 'ellipsoid', paint: 'mottle', at: [0.026, -0.066, 0.045], size: [0.008, 0.012, 0.06], bothSides: true },
        { kind: 'ellipsoid', paint: 'mottle', at: [0.03, -0.064, -0.02], size: [0.008, 0.012, 0.06], bothSides: true },
        { kind: 'ellipsoid', paint: 'mottle', at: [0.05, -0.048, 0.02], size: [0.008, 0.012, 0.06], bothSides: true },
        // Darker mottling on the back.
        { kind: 'ellipsoid', paint: 'mottle', at: [0, 0.064, -0.02], size: [0.03, 0.014, 0.1] },
        { kind: 'ellipsoid', paint: 'mottle', at: [0.04, 0.05, -0.03], size: [0.024, 0.014, 0.08], bothSides: true },
      ],
    },
    // The neck carries the head level when the body is upright, so the head can turn about a true vertical.
    neck: {
      parent: 'body',
      pivot: [0, 0.03, 0.09],
      shapes: [{ kind: 'ellipsoid', paint: 'brown', at: [0, 0, 0.005], size: [0.125, 0.115, 0.08] }],
    },
    // A big round head with no ear tufts, and dark eyes set in a pale face.
    head: {
      parent: 'neck',
      pivot: [0, 0, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'brown', at: [0, 0.012, 0.03], size: [0.14, 0.13, 0.125] },
        // The facial disc: two shallow dishes, each with a dark rim, that gather sound to the ears.
        { kind: 'ellipsoid', paint: 'rim', at: [0.029, 0.012, 0.074], size: [0.07, 0.082, 0.03], bothSides: true },
        { kind: 'ellipsoid', paint: 'disc', at: [0.029, 0.011, 0.079], size: [0.06, 0.072, 0.026], bothSides: true },
        { kind: 'ellipsoid', paint: 'eye', at: [0.027, 0.016, 0.089], size: [0.022, 0.024, 0.012], bothSides: true },
        // The dark wedge that runs down the forehead between the two discs.
        { kind: 'ellipsoid', paint: 'mottle', at: [0, 0.04, 0.078], size: [0.016, 0.05, 0.026] },
        { kind: 'cone', paint: 'bill', at: [0, -0.004, 0.094], top: 0.007, bottom: 0, height: 0.024, sides: 4, tilt: [0.35, 0, 0] },
      ],
    },
    // The wing is two joints so it can fold: the arm, and the hand that carries the long flight feathers.
    wing: {
      parent: 'body',
      pivot: [0.06, 0.035, 0.045],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'brown', at: [0.1, 0, -0.025], size: [0.22, 0.024, 0.12] },
        { kind: 'fan', paint: 'flight', points: [[0, 0, 0.04], [0.21, 0.003, 0.045], [0.21, -0.003, -0.1], [0, -0.004, -0.1]] },
        // The line of pale spots along the shoulder.
        { kind: 'ellipsoid', paint: 'spot', at: [0.04, 0, 0.005], size: [0.022, 0.032, 0.016] },
        { kind: 'ellipsoid', paint: 'spot', at: [0.085, 0, 0], size: [0.022, 0.034, 0.016] },
        { kind: 'ellipsoid', paint: 'spot', at: [0.13, 0, -0.005], size: [0.022, 0.032, 0.016] },
      ],
    },
    wingTip: {
      parent: 'wing',
      pivot: [0.21, 0, 0.04],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'brown', at: [0.08, 0, -0.03], size: [0.17, 0.016, 0.08] },
        // Broad and rounded at the tip, for slow flight between trees.
        { kind: 'fan', paint: 'flight', points: [[0, 0, 0.005], [0.12, 0.002, 0], [0.2, 0, -0.035], [0.21, -0.002, -0.085], [0.14, -0.003, -0.135], [0, -0.003, -0.14]] },
      ],
    },
    tail: {
      parent: 'body',
      pivot: [0, 0.005, -0.1],
      shapes: [
        { kind: 'ellipsoid', paint: 'flight', at: [0, 0, -0.05], size: [0.11, 0.014, 0.12] },
        { kind: 'ellipsoid', paint: 'mottle', at: [0, 0.002, -0.055], size: [0.1, 0.012, 0.025] },
        { kind: 'ellipsoid', paint: 'mottle', at: [0, 0.002, -0.09], size: [0.08, 0.012, 0.02] },
      ],
    },
    // Feathered to the toes.
    legUpper: {
      parent: 'body',
      pivot: [0.035, -0.05, -0.03],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'buff', at: [0, -0.018, 0], size: [0.045, 0.07, 0.045] }],
    },
    legLower: {
      parent: 'legUpper',
      pivot: [0, -0.045, 0],
      mirrored: true,
      shapes: [
        { kind: 'cone', paint: 'buff', at: [0, -0.02, 0], top: 0.013, bottom: 0.011, height: 0.042, sides: 6 },
        { kind: 'ellipsoid', paint: 'foot', at: [0, -0.041, 0.008], size: [0.036, 0.009, 0.055] },
      ],
    },
  },
  legs: {
    leg: { upper: 'legUpper', lower: 'legLower', upperM: 0.045, lowerM: 0.045, bend: -1 },
  },
} as const
