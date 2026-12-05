// Bank vole model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const bankVoleModel = {
  name: 'Bank vole',
  size: '0.10 m long, with a 0.05 m tail',
  lengthM: 0.15,
  segments: 8,
  paint: { chestnut: '#8a5330', flank: '#9a7f5e', belly: '#cfc6b4', ear: '#7d4f32', dark: '#17130f', nose: '#b98678', tail: '#5a4638', foot: '#c9a892' },
  joints: {
    // A rounded, compact body carried close to the ground.
    body: {
      pivot: [0, 0.023, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'flank', at: [0, -0.001, 0], size: [0.045, 0.04, 0.072] },
        // The chestnut-red back that tells it from the greyer field vole.
        { kind: 'ellipsoid', paint: 'chestnut', at: [0, 0.005, -0.002], size: [0.04, 0.036, 0.071] },
        { kind: 'ellipsoid', paint: 'belly', at: [0, -0.009, 0.002], size: [0.036, 0.026, 0.062] },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.001, 0.026],
      shapes: [
        { kind: 'ellipsoid', paint: 'chestnut', at: [0, 0.003, 0.008], size: [0.032, 0.03, 0.034] },
        { kind: 'ellipsoid', paint: 'flank', at: [0, -0.004, 0.01], size: [0.03, 0.022, 0.032] },
        // A blunt, rounded muzzle: a mouse's is pointed.
        { kind: 'ellipsoid', paint: 'flank', at: [0, -0.002, 0.021], size: [0.016, 0.015, 0.014] },
        { kind: 'ellipsoid', paint: 'nose', at: [0, -0.001, 0.0275], size: [0.005, 0.004, 0.004] },
        { kind: 'ellipsoid', paint: 'dark', at: [0.012, 0.005, 0.016], size: [0.0045, 0.0045, 0.0045], bothSides: true },
        // Small round ears that only just show above the fur.
        { kind: 'ellipsoid', paint: 'ear', at: [0.0135, 0.012, 0.003], size: [0.004, 0.012, 0.012], tilt: [0, 0, -0.3], bothSides: true },
      ],
    },
    // The tail is about half the length of the head and body, longer than a field vole's.
    tailBase: {
      parent: 'body',
      pivot: [0, -0.004, -0.035],
      shapes: [{ kind: 'cone', paint: 'tail', at: [0, 0, -0.013], top: 0.005, bottom: 0.0035, height: 0.026, sides: 5, tilt: [1.57, 0, 0] }],
    },
    tailTip: {
      parent: 'tailBase',
      pivot: [0, 0, -0.025],
      shapes: [{ kind: 'cone', paint: 'tail', at: [0, 0, -0.013], top: 0.0035, bottom: 0.001, height: 0.027, sides: 5, tilt: [1.57, 0, 0] }],
    },
    foreUpper: {
      parent: 'body',
      pivot: [0.011, -0.005, 0.022],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'flank', at: [0, -0.004, 0], size: [0.008, 0.012, 0.008] }],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.009, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'foot', at: [0, -0.004, 0], size: [0.005, 0.009, 0.005] },
        { kind: 'ellipsoid', paint: 'foot', at: [0, -0.008, 0.003], size: [0.006, 0.003, 0.01] },
      ],
    },
    hindUpper: {
      parent: 'body',
      pivot: [0.013, -0.005, -0.022],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'flank', at: [0, -0.003, 0.002], size: [0.012, 0.016, 0.018] }],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.009, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'foot', at: [0, -0.004, 0], size: [0.005, 0.009, 0.005] },
        { kind: 'ellipsoid', paint: 'foot', at: [0, -0.008, 0.005], size: [0.006, 0.003, 0.015] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.009, lowerM: 0.009, bend: -1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.009, lowerM: 0.009, bend: 1 },
  },
} as const
