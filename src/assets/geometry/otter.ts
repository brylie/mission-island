// Otter model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const otterModel = {
  name: 'Otter',
  size: '0.7 m body with a 0.4 m tapering tail',
  lengthM: 1.15,
  segments: 8,
  paint: { coat: '#5b4534', dark: '#3d2e23', pale: '#b7a48a', nose: '#241c18' },
  joints: {
    // A long, heavy tube of a body on short legs, the back humped a little on land.
    body: {
      pivot: [0, 0.17, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, 0], size: [0.17, 0.16, 0.56] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.005, 0.15], size: [0.17, 0.17, 0.26] },
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.012, -0.16], size: [0.18, 0.18, 0.28] },
        { kind: 'ellipsoid', paint: 'pale', at: [0, -0.03, 0.14], size: [0.13, 0.12, 0.3] },
      ],
    },
    neck: {
      parent: 'body',
      pivot: [0, 0.01, 0.25],
      shapes: [
        // The neck is as thick as the head, so the head has no step behind it.
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0.015, 0.05], size: [0.14, 0.14, 0.2], tilt: [-0.3, 0, 0] },
        { kind: 'ellipsoid', paint: 'pale', at: [0, -0.02, 0.06], size: [0.11, 0.11, 0.16], tilt: [-0.3, 0, 0] },
      ],
    },
    head: {
      parent: 'neck',
      pivot: [0, 0.04, 0.12],
      shapes: [
        // Broad and flat on top, with the eyes, ears and nose all set high.
        { kind: 'ellipsoid', paint: 'coat', at: [0, 0, 0.035], size: [0.13, 0.09, 0.14] },
        { kind: 'ellipsoid', paint: 'pale', at: [0, -0.018, 0.07], size: [0.1, 0.06, 0.09] },
        { kind: 'ellipsoid', paint: 'pale', at: [0, -0.03, 0.03], size: [0.1, 0.05, 0.12] },
        { kind: 'ellipsoid', paint: 'nose', at: [0, 0.004, 0.11], size: [0.036, 0.026, 0.02] },
        { kind: 'ellipsoid', paint: 'nose', at: [0.04, 0.022, 0.06], size: [0.014, 0.014, 0.014], bothSides: true },
      ],
    },
    ear: {
      parent: 'head',
      pivot: [0.052, 0.022, 0],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'dark', at: [0.004, 0.006, 0], size: [0.026, 0.022, 0.012] }],
    },
    // The tail is thick at the root and tapers to a point: it is the rudder when the otter swims.
    tailBase: {
      parent: 'body',
      pivot: [0, -0.005, -0.27],
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, 0.004, -0.06], size: [0.15, 0.13, 0.24] }],
    },
    tailMid: {
      parent: 'tailBase',
      pivot: [0, 0, -0.14],
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, 0, -0.065], size: [0.085, 0.07, 0.2] }],
    },
    tailTip: {
      parent: 'tailMid',
      pivot: [0, 0, -0.13],
      shapes: [{ kind: 'cone', paint: 'dark', at: [0, 0, -0.07], top: 0.05, bottom: 0.008, height: 0.17, sides: 6, tilt: [1.57, 0, 0] }],
    },
    foreUpper: {
      parent: 'body',
      pivot: [0.065, -0.03, 0.19],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, -0.035, 0], size: [0.07, 0.11, 0.08] }],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.07, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.03, 0], size: [0.048, 0.075, 0.052] },
        // Broad webbed feet.
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.061, 0.02], size: [0.07, 0.018, 0.085] },
      ],
    },
    hindUpper: {
      parent: 'body',
      pivot: [0.07, -0.03, -0.2],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'coat', at: [0, -0.03, 0.01], size: [0.085, 0.125, 0.115] }],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.07, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.03, 0.002], size: [0.05, 0.075, 0.055] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.061, 0.026], size: [0.075, 0.018, 0.105] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.07, lowerM: 0.07, bend: 1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.07, lowerM: 0.07, bend: -1 },
  },
} as const
