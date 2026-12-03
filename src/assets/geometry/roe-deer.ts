// Roe deer model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const roeDeerModel = {
  name: 'Roe deer',
  size: '0.7 m at the shoulder',
  lengthM: 1.15,
  segments: 8,
  paint: { coat: '#b07d53', shade: '#9a6c48', cream: '#e9dcc0', dark: '#3a302a', antler: '#b9a78a' },
  joints: {
    body: {
      pivot: [0, 0.7, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.01, -0.02], size: [0.24, 0.29, 0.8] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.015, 0.19], size: [0.23, 0.33, 0.38] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.02, -0.23], size: [0.26, 0.33, 0.4] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.07, -0.02], size: [0.17, 0.17, 0.56] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, 0.03, -0.405], size: [0.19, 0.21, 0.06] },
      ],
    },
    neck: {
      parent: 'body',
      pivot: [0, 0.08, 0.33],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.03, 0.03], size: [0.16, 0.26, 0.21], tilt: [0.45, 0, 0] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.13, 0.065], size: [0.13, 0.4, 0.18], tilt: [0.45, 0, 0] },
      ],
    },
    head: {
      parent: 'neck',
      pivot: [0, 0.28, 0.14],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.02, 0.03], size: [0.13, 0.14, 0.18] },
        { kind: 'ellipsoid', paint: 'shade', at: [0, -0.015, 0.13], size: [0.085, 0.085, 0.16], tilt: [0.2, 0, 0] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.05, 0.15], size: [0.06, 0.035, 0.08] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.02, 0.205], size: [0.05, 0.045, 0.04] },
        { kind: 'ellipsoid', paint: 'dark', at: [0.055, 0.035, 0.07], size: [0.022, 0.028, 0.03], bothSides: true },
      ],
    },
    ear: {
      parent: 'head',
      pivot: [0.05, 0.07, -0.02],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0.035, 0.07, 0], size: [0.07, 0.18, 0.03], tilt: [0, 0.3, -0.5] },
        { kind: 'ellipsoid', paint: 'cream', at: [0.037, 0.07, 0.008], size: [0.035, 0.11, 0.02], tilt: [0, 0.3, -0.5] },
      ],
    },
    antler: {
      parent: 'head',
      pivot: [0.03, 0.08, 0],
      mirrored: true,
      shapes: [
        { kind: 'cone', paint: 'antler', at: [0.012, 0.08, -0.008], top: 0.012, bottom: 0.024, height: 0.16, sides: 5, tilt: [-0.1, 0, -0.15] },
        { kind: 'cone', paint: 'antler', at: [0.016, 0.115, 0.03], top: 0.004, bottom: 0.014, height: 0.07, sides: 5, tilt: [0.75, 0, -0.15] },
        { kind: 'cone', paint: 'antler', at: [0.03, 0.175, -0.035], top: 0.004, bottom: 0.014, height: 0.08, sides: 5, tilt: [-0.7, 0, -0.25] },
      ],
    },
    tail: {
      parent: 'body',
      pivot: [0, 0.08, -0.45],
      shapes: [{ kind: 'ellipsoid', paint: 'cream', at: [0, -0.02, -0.01], size: [0.06, 0.08, 0.04] }],
    },
    foreUpper: {
      parent: 'body',
      pivot: [0.085, -0.06, 0.27],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.1, 0], size: [0.1, 0.34, 0.14] },
        { kind: 'cone', paint: 'coat', at: [0, -0.22, 0], top: 0.07, bottom: 0.05, height: 0.2, sides: 6 },
      ],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.32, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'shade', at: [0, 0, 0], size: [0.058, 0.07, 0.065] },
        { kind: 'cone', paint: 'shade', at: [0, -0.14, 0], top: 0.048, bottom: 0.036, height: 0.28, sides: 6 },
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.295, 0.012], size: [0.046, 0.05, 0.072] },
      ],
    },
    // The hind leg's joint is the hock (the ankle), which points backward. The true knee, the stifle,
    // sits high against the belly, so it is drawn as the forward bulge of the thigh, not as a joint.
    hindUpper: {
      parent: 'body',
      pivot: [0.09, -0.06, -0.3],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.06, 0.03], size: [0.13, 0.34, 0.26], tilt: [-0.35, 0, 0] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, -0.17, 0.045], size: [0.1, 0.16, 0.13] },
        { kind: 'cone', paint: 'coat', at: [0, -0.27, 0.012], top: 0.085, bottom: 0.05, height: 0.2, sides: 6, tilt: [0.12, 0, 0] },
      ],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.37, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'shade', at: [0, 0, -0.008], size: [0.058, 0.075, 0.075] },
        { kind: 'cone', paint: 'shade', at: [0, -0.12, 0], top: 0.05, bottom: 0.036, height: 0.23, sides: 6 },
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.245, 0.012], size: [0.046, 0.05, 0.072] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.32, lowerM: 0.32, bend: 1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.37, lowerM: 0.27, bend: -1 },
  },
} as const
