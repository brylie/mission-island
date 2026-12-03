// Red fox model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const redFoxModel = {
  name: 'Red fox',
  size: '0.4 m at the shoulder, 1.1 m nose to tail',
  lengthM: 1.1,
  segments: 8,
  paint: { coat: '#b0623c', shade: '#8f4d30', cream: '#e5d9b9', dark: '#3d332d', stocking: '#4a3830' },
  joints: {
    body: {
      pivot: [0, 0.4, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, 0], size: [0.2, 0.22, 0.6] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.01, 0.16], size: [0.19, 0.24, 0.27] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, -0.18], size: [0.2, 0.23, 0.28] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.055, 0.03], size: [0.14, 0.14, 0.44] },
      ],
    },
    neck: {
      parent: 'body',
      pivot: [0, 0.04, 0.24],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.055, 0.06], size: [0.12, 0.21, 0.14], tilt: [0.75, 0, 0] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, 0.0, 0.085], size: [0.09, 0.15, 0.08], tilt: [0.5, 0, 0] },
      ],
    },
    head: {
      parent: 'neck',
      pivot: [0, 0.12, 0.12],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.02, 0.02], size: [0.15, 0.135, 0.16] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.0, 0.11], size: [0.07, 0.06, 0.17] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.018, 0.1], size: [0.06, 0.04, 0.16] },
        { kind: 'ellipsoid', paint: 'cream', at: [0.046, -0.012, 0.04], size: [0.065, 0.065, 0.09], bothSides: true },
        { kind: 'ellipsoid', paint: 'dark', at: [0, 0.008, 0.195], size: [0.036, 0.032, 0.03] },
        { kind: 'ellipsoid', paint: 'dark', at: [0.045, 0.04, 0.075], size: [0.02, 0.024, 0.026], bothSides: true },
      ],
    },
    ear: {
      parent: 'head',
      pivot: [0.048, 0.07, -0.01],
      mirrored: true,
      shapes: [
        { kind: 'cone', paint: 'coat', at: [0, 0.05, 0], top: 0, bottom: 0.07, height: 0.12, sides: 4 },
        { kind: 'cone', paint: 'dark', at: [0, 0.086, -0.004], top: 0, bottom: 0.034, height: 0.05, sides: 4 },
      ],
    },
    tailBase: {
      parent: 'body',
      pivot: [0, 0.02, -0.3],
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, 0, -0.12], size: [0.1, 0.1, 0.28] }],
    },
    tailTip: {
      parent: 'tailBase',
      pivot: [0, 0, -0.24],
      shapes: [
        { kind: 'ellipsoid', paint: 'shade', at: [0, 0, -0.09], size: [0.135, 0.13, 0.26] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, 0, -0.19], size: [0.09, 0.09, 0.12] },
      ],
    },
    foreUpper: {
      parent: 'body',
      pivot: [0.06, -0.06, 0.2],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.06, 0], size: [0.075, 0.2, 0.1] },
      ],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.17, 0],
      mirrored: true,
      shapes: [
        // A coat-coloured ball at the joint hides the gap when the leg bends, and the black stocking starts below it.
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, 0], size: [0.052, 0.062, 0.06] },
        { kind: 'cone', paint: 'coat', at: [0, -0.03, 0], top: 0.056, bottom: 0.046, height: 0.07, sides: 6 },
        { kind: 'cone', paint: 'stocking', at: [0, -0.105, 0], top: 0.046, bottom: 0.03, height: 0.1, sides: 6 },
        { kind: 'ellipsoid', paint: 'stocking', at: [0, -0.152, 0.014], size: [0.048, 0.036, 0.075] },
      ],
    },
    hindUpper: {
      parent: 'body',
      pivot: [0.065, -0.06, -0.2],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.05, 0.02], size: [0.09, 0.2, 0.17], tilt: [-0.3, 0, 0] },
        { kind: 'cone', paint: 'coat', at: [0, -0.14, 0.006], top: 0.06, bottom: 0.045, height: 0.1, sides: 6, tilt: [0.12, 0, 0] },
      ],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.19, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, -0.004], size: [0.052, 0.062, 0.062] },
        { kind: 'cone', paint: 'coat', at: [0, -0.028, 0], top: 0.054, bottom: 0.045, height: 0.06, sides: 6 },
        { kind: 'cone', paint: 'stocking', at: [0, -0.092, 0], top: 0.045, bottom: 0.03, height: 0.085, sides: 6 },
        { kind: 'ellipsoid', paint: 'stocking', at: [0, -0.132, 0.014], size: [0.048, 0.036, 0.075] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.17, lowerM: 0.17, bend: 1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.19, lowerM: 0.15, bend: -1 },
  },
} as const
