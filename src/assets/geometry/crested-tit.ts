// Crested tit model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const crestedTitModel = {
  name: 'Crested tit',
  size: '0.115 m long',
  lengthM: 0.15,
  segments: 8,
  paint: { back: '#8a7358', buff: '#dccfb6', face: '#ece8dc', black: '#1d1c1a', crest: '#4b4741', wing: '#75624c', leg: '#5d6570' },
  joints: {
    body: {
      pivot: [0, 0.04, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'back', at: [0, 0, 0], size: [0.045, 0.045, 0.07] },
        { kind: 'ellipsoid', paint: 'buff', at: [0, -0.008, 0.006], size: [0.04, 0.036, 0.06] },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.018, 0.025],
      shapes: [
        { kind: 'ellipsoid', paint: 'face', at: [0, 0.006, 0.008], size: [0.036, 0.034, 0.038] },
        { kind: 'ellipsoid', paint: 'black', at: [0, -0.008, 0.016], size: [0.02, 0.014, 0.02] },
        { kind: 'ellipsoid', paint: 'black', at: [0.015, 0.008, 0.016], size: [0.006, 0.006, 0.006], bothSides: true },
        // The black line that curls behind the eye and round the cheek.
        { kind: 'ellipsoid', paint: 'black', at: [0.0165, 0.003, 0.002], size: [0.003, 0.014, 0.004], bothSides: true },
        { kind: 'cone', paint: 'black', at: [0, 0.004, 0.03], top: 0, bottom: 0.007, height: 0.012, sides: 4, tilt: [1.57, 0, 0] },
      ],
    },
    // The pointed, speckled crest. It is its own joint so the bird can raise it.
    crest: {
      parent: 'head',
      pivot: [0, 0.02, 0.002],
      shapes: [
        { kind: 'cone', paint: 'crest', at: [0, 0.011, -0.006], top: 0, bottom: 0.016, height: 0.028, sides: 5, tilt: [-0.6, 0, 0] },
        { kind: 'cone', paint: 'face', at: [0, 0.006, 0.002], top: 0.004, bottom: 0.017, height: 0.012, sides: 5, tilt: [-0.6, 0, 0] },
      ],
    },
    wing: {
      parent: 'body',
      pivot: [0.02, 0.008, 0.015],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'wing', at: [0.03, 0, -0.01], size: [0.06, 0.008, 0.026] },
        { kind: 'fan', paint: 'wing', points: [[0, 0, 0.004], [0.035, 0.002, 0.006], [0.07, 0, -0.002], [0.074, -0.001, -0.016], [0.04, -0.002, -0.026], [0, -0.002, -0.024]] },
      ],
    },
    tail: {
      parent: 'body',
      pivot: [0, 0.004, -0.03],
      shapes: [{ kind: 'ellipsoid', paint: 'wing', at: [0, 0, -0.028], size: [0.024, 0.006, 0.055] }],
    },
    legUpper: {
      parent: 'body',
      pivot: [0.01, -0.012, -0.002],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'leg', at: [0, -0.007, 0], size: [0.009, 0.016, 0.009] }],
    },
    legLower: {
      parent: 'legUpper',
      pivot: [0, -0.014, 0],
      mirrored: true,
      shapes: [
        { kind: 'cone', paint: 'leg', at: [0, -0.007, 0], top: 0.006, bottom: 0.005, height: 0.014, sides: 4 },
        { kind: 'ellipsoid', paint: 'leg', at: [0, -0.0145, 0.004], size: [0.011, 0.003, 0.018] },
      ],
    },
  },
  legs: {
    leg: { upper: 'legUpper', lower: 'legLower', upperM: 0.014, lowerM: 0.016, bend: -1 },
  },
} as const
