// Pine marten model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const pineMartenModel = {
  name: 'Pine marten',
  size: '0.45 m body with a 0.25 m bushy tail',
  lengthM: 0.72,
  segments: 8,
  paint: { coat: '#5c3b27', tail: '#4b2f20', cream: '#ecd49a', dark: '#2b1e17' },
  joints: {
    // Long and low: the body is about four times as long as it is deep.
    body: {
      pivot: [0, 0.13, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, 0], size: [0.1, 0.1, 0.38] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, 0.11], size: [0.105, 0.11, 0.17] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.005, -0.12], size: [0.11, 0.115, 0.18] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.022, 0.16], size: [0.075, 0.08, 0.1] },
      ],
    },
    neck: {
      parent: 'body',
      pivot: [0, 0.02, 0.17],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.02, 0.04], size: [0.078, 0.082, 0.12], tilt: [-0.5, 0, 0] },
        // The creamy-yellow bib that tells a pine marten from every other British mammal.
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.008, 0.05], size: [0.062, 0.07, 0.09], tilt: [-0.5, 0, 0] },
      ],
    },
    head: {
      parent: 'neck',
      pivot: [0, 0.045, 0.08],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.005, 0.025], size: [0.075, 0.065, 0.085] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.008, 0.065], size: [0.04, 0.035, 0.05] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.005, 0.09], size: [0.014, 0.012, 0.012] },
        { kind: 'ellipsoid', paint: 'dark', at: [0.027, 0.012, 0.045], size: [0.012, 0.013, 0.012], bothSides: true },
      ],
    },
    ear: {
      parent: 'head',
      pivot: [0.028, 0.03, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0.004, 0.016, 0], size: [0.034, 0.04, 0.012] },
        { kind: 'ellipsoid', paint: 'cream', at: [0.004, 0.016, 0.004], size: [0.022, 0.028, 0.01] },
      ],
    },
    tailBase: {
      parent: 'body',
      pivot: [0, 0.01, -0.2],
      shapes: [{ kind: 'ellipsoid', paint: 'tail', at: [0, 0, -0.06], size: [0.075, 0.075, 0.17] }],
    },
    tailTip: {
      parent: 'tailBase',
      pivot: [0, 0, -0.12],
      shapes: [{ kind: 'ellipsoid', paint: 'tail', at: [0, 0, -0.055], size: [0.095, 0.09, 0.18] }],
    },
    foreUpper: {
      parent: 'body',
      pivot: [0.04, -0.03, 0.13],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, -0.03, 0], size: [0.045, 0.085, 0.055] }],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.05, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.02, 0], size: [0.03, 0.055, 0.034] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.042, 0.012], size: [0.034, 0.014, 0.05] },
      ],
    },
    hindUpper: {
      parent: 'body',
      pivot: [0.045, -0.03, -0.13],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, -0.02, 0.01], size: [0.06, 0.095, 0.085] }],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.05, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.02, 0.002], size: [0.032, 0.055, 0.036] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.042, 0.016], size: [0.034, 0.014, 0.06] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.05, lowerM: 0.05, bend: 1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.05, lowerM: 0.05, bend: -1 },
  },
} as const
