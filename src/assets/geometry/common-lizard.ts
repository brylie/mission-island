// Common lizard model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const commonLizardModel = {
  name: 'Common lizard',
  size: '0.13 m long, more than half of it tail',
  lengthM: 0.15,
  segments: 8,
  paint: { brown: '#6f5d3e', stripe: '#3c3122', fleck: '#8f7f58', belly: '#c79f55', dark: '#1f1a14' },
  joints: {
    // Low and flattened, the belly almost on the ground.
    body: {
      pivot: [0, 0.01, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'brown', at: [0, 0, 0], size: [0.017, 0.012, 0.05] },
        { kind: 'ellipsoid', paint: 'belly', at: [0, -0.003, 0], size: [0.014, 0.008, 0.045] },
        // A dark line down the spine and a dark band along each flank, with a pale line between.
        { kind: 'ellipsoid', paint: 'stripe', at: [0, 0.0052, -0.002], size: [0.0022, 0.003, 0.042] },
        { kind: 'ellipsoid', paint: 'stripe', at: [0.0072, 0.001, 0], size: [0.004, 0.006, 0.042], bothSides: true },
        { kind: 'ellipsoid', paint: 'fleck', at: [0.0052, 0.0042, 0], size: [0.0016, 0.002, 0.038], bothSides: true },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.001, 0.022],
      shapes: [
        { kind: 'ellipsoid', paint: 'brown', at: [0, 0, 0.007], size: [0.013, 0.01, 0.02] },
        { kind: 'ellipsoid', paint: 'brown', at: [0, -0.001, 0.015], size: [0.008, 0.007, 0.014] },
        { kind: 'ellipsoid', paint: 'belly', at: [0, -0.003, 0.008], size: [0.01, 0.005, 0.02] },
        { kind: 'ellipsoid', paint: 'dark', at: [0.0055, 0.002, 0.009], size: [0.003, 0.003, 0.004], bothSides: true },
      ],
    },
    // Three tail joints, so the tail can trail in a curve and swing as the lizard runs.
    tailBase: {
      parent: 'body',
      pivot: [0, 0, -0.022],
      shapes: [
        { kind: 'ellipsoid', paint: 'brown', at: [0, 0, -0.012], size: [0.012, 0.01, 0.034] },
        { kind: 'ellipsoid', paint: 'stripe', at: [0, 0.004, -0.012], size: [0.003, 0.003, 0.028] },
      ],
    },
    tailMid: {
      parent: 'tailBase',
      pivot: [0, 0, -0.024],
      shapes: [{ kind: 'ellipsoid', paint: 'brown', at: [0, 0, -0.014], size: [0.008, 0.007, 0.036] }],
    },
    tailTip: {
      parent: 'tailMid',
      pivot: [0, 0, -0.028],
      shapes: [{ kind: 'cone', paint: 'brown', at: [0, 0, -0.018], top: 0.005, bottom: 0.001, height: 0.04, sides: 5, tilt: [1.57, 0, 0] }],
    },
    // The leg is longer than the hip is high, so it stays bent. A real lizard's legs stand out to the sides; the kit's bend only fore and aft.
    foreUpper: {
      parent: 'body',
      pivot: [0.008, 0, 0.016],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'brown', at: [0.001, -0.004, 0], size: [0.005, 0.01, 0.005] }],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.008, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'brown', at: [0.001, -0.004, 0], size: [0.004, 0.009, 0.004] },
        { kind: 'ellipsoid', paint: 'brown', at: [0.001, -0.007, 0.002], size: [0.006, 0.003, 0.007] },
      ],
    },
    hindUpper: {
      parent: 'body',
      pivot: [0.008, 0, -0.016],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'brown', at: [0.001, -0.004, 0], size: [0.006, 0.011, 0.006] }],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.008, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'brown', at: [0.001, -0.004, 0], size: [0.0045, 0.009, 0.0045] },
        { kind: 'ellipsoid', paint: 'brown', at: [0.001, -0.007, 0.002], size: [0.007, 0.003, 0.008] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.008, lowerM: 0.008, bend: -1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.008, lowerM: 0.008, bend: 1 },
  },
} as const
