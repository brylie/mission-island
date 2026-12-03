// Mountain hare model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const mountainHareModel = {
  name: 'Mountain hare',
  size: '0.5 m long',
  lengthM: 0.55,
  segments: 8,
  paint: { coat: '#8c7a66', shade: '#75655a', pale: '#cfc4b2', white: '#ece6da', dark: '#3b332e' },
  joints: {
    body: {
      pivot: [0, 0.17, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, 0.01], size: [0.17, 0.17, 0.36] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.012, -0.1], size: [0.2, 0.2, 0.23] },
        { kind: 'ellipsoid', paint: 'pale', at: [0, -0.035, 0.02], size: [0.13, 0.12, 0.28] },
        { kind: 'ellipsoid', paint: 'white', at: [0, 0.03, -0.205], size: [0.075, 0.075, 0.06] },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.05, 0.16],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.03, 0.04], size: [0.11, 0.115, 0.135] },
        { kind: 'ellipsoid', paint: 'shade', at: [0, 0.012, 0.1], size: [0.07, 0.065, 0.075] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, 0.02, 0.137], size: [0.02, 0.016, 0.012] },
        { kind: 'ellipsoid', paint: 'dark', at: [0.046, 0.046, 0.06], size: [0.02, 0.026, 0.028], bothSides: true },
      ],
    },
    ear: {
      parent: 'head',
      pivot: [0.03, 0.075, 0.005],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.055, 0], size: [0.036, 0.125, 0.02] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, 0.105, 0], size: [0.03, 0.038, 0.021] },
      ],
    },
    foreUpper: {
      parent: 'body',
      pivot: [0.05, -0.03, 0.11],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, -0.035, 0], size: [0.045, 0.09, 0.05] }],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.07, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'shade', at: [0, -0.03, 0.002], size: [0.03, 0.075, 0.034] },
        { kind: 'ellipsoid', paint: 'pale', at: [0, -0.062, 0.012], size: [0.032, 0.016, 0.05] },
      ],
    },
    hindUpper: {
      parent: 'body',
      pivot: [0.07, -0.03, -0.11],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, -0.02, 0.01], size: [0.075, 0.12, 0.15] }],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.06, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'shade', at: [0, -0.035, 0.004], size: [0.034, 0.08, 0.04] },
        { kind: 'ellipsoid', paint: 'pale', at: [0, -0.071, 0.035], size: [0.036, 0.018, 0.125] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.07, lowerM: 0.07, bend: -1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.06, lowerM: 0.08, bend: 1 },
  },
} as const
