// Red squirrel model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const redSquirrelModel = {
  name: 'Red squirrel',
  size: '0.2 m body with a tail almost as long',
  lengthM: 0.38,
  segments: 8,
  paint: { coat: '#9a5536', tail: '#84452b', cream: '#ecdfc6', dark: '#2e2622' },
  joints: {
    body: {
      pivot: [0, 0.075, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, 0], size: [0.075, 0.075, 0.17] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, -0.045], size: [0.088, 0.082, 0.095] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.014, 0.025], size: [0.055, 0.052, 0.12] },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.015, 0.075],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.01, 0.02], size: [0.056, 0.052, 0.062] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.002, 0.046], size: [0.032, 0.03, 0.034] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.008, 0.036], size: [0.03, 0.022, 0.04] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, 0.004, 0.062], size: [0.011, 0.01, 0.01] },
        { kind: 'ellipsoid', paint: 'dark', at: [0.023, 0.017, 0.03], size: [0.011, 0.014, 0.014], bothSides: true },
      ],
    },
    ear: {
      parent: 'head',
      pivot: [0.018, 0.03, 0.004],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.014, 0], size: [0.017, 0.034, 0.01] },
        { kind: 'cone', paint: 'tail', at: [0, 0.042, 0], top: 0, bottom: 0.012, height: 0.034, sides: 4 },
      ],
    },
    tailBase: {
      parent: 'body',
      pivot: [0, 0.01, -0.08],
      shapes: [{ kind: 'ellipsoid', paint: 'tail', at: [0, 0, -0.05], size: [0.05, 0.048, 0.13] }],
    },
    tailTip: {
      parent: 'tailBase',
      pivot: [0, 0, -0.1],
      shapes: [{ kind: 'ellipsoid', paint: 'tail', at: [0, 0, -0.055], size: [0.068, 0.058, 0.14] }],
    },
    foreUpper: {
      parent: 'body',
      pivot: [0.025, -0.01, 0.055],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, -0.016, 0], size: [0.023, 0.042, 0.026] }],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.032, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.014, 0.002], size: [0.016, 0.034, 0.018] },
        { kind: 'ellipsoid', paint: 'tail', at: [0, -0.029, 0.006], size: [0.013, 0.007, 0.019] },
      ],
    },
    hindUpper: {
      parent: 'body',
      pivot: [0.032, -0.01, -0.05],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, -0.012, 0.006], size: [0.036, 0.054, 0.058] }],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.032, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.013, 0.004], size: [0.017, 0.032, 0.02] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.029, 0.014], size: [0.017, 0.008, 0.042] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.032, lowerM: 0.033, bend: -1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.032, lowerM: 0.033, bend: 1 },
  },
} as const
