// Meadow pipit model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const meadowPipitModel = {
  name: 'Meadow pipit',
  size: '0.145 m long',
  lengthM: 0.17,
  segments: 8,
  paint: { back: '#7a6a48', streak: '#40362a', buff: '#ddd2ae', wing: '#695a40', pale: '#cfc29a', bill: '#6a5642', leg: '#8f7866' },
  joints: {
    // Slimmer and longer than a tit, carried level on longish legs.
    body: {
      pivot: [0, 0.05, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'back', at: [0, 0, 0], size: [0.04, 0.04, 0.08] },
        { kind: 'ellipsoid', paint: 'buff', at: [0, -0.007, 0.006], size: [0.036, 0.032, 0.07] },
        // Dark streaks down the back, and finer ones on the breast and flanks.
        { kind: 'ellipsoid', paint: 'streak', at: [0, 0.0175, -0.004], size: [0.004, 0.006, 0.05] },
        { kind: 'ellipsoid', paint: 'streak', at: [0.008, 0.0155, -0.004], size: [0.004, 0.006, 0.046], bothSides: true },
        { kind: 'ellipsoid', paint: 'streak', at: [0.006, -0.011, 0.0375], size: [0.003, 0.011, 0.003], tilt: [0.5, 0, 0], bothSides: true },
        { kind: 'ellipsoid', paint: 'streak', at: [0.011, -0.011, 0.0315], size: [0.003, 0.011, 0.003], tilt: [0.5, 0, 0], bothSides: true },
        { kind: 'ellipsoid', paint: 'streak', at: [0.0172, -0.011, 0.008], size: [0.003, 0.011, 0.003], tilt: [0.3, 0, 0], bothSides: true },
        { kind: 'ellipsoid', paint: 'streak', at: [0, -0.009, 0.0405], size: [0.003, 0.009, 0.003], tilt: [0.6, 0, 0] },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.014, 0.03],
      shapes: [
        { kind: 'ellipsoid', paint: 'back', at: [0, 0.005, 0.008], size: [0.0245, 0.0235, 0.027] },
        { kind: 'ellipsoid', paint: 'buff', at: [0, 0, 0.011], size: [0.0215, 0.016, 0.022] },
        // A pale ring round the eye and a thin dark line running back from the bill.
        { kind: 'ellipsoid', paint: 'pale', at: [0.0106, 0.007, 0.012], size: [0.004, 0.006, 0.006], bothSides: true },
        { kind: 'ellipsoid', paint: 'streak', at: [0.0116, 0.007, 0.0125], size: [0.003, 0.0038, 0.0038], bothSides: true },
        { kind: 'ellipsoid', paint: 'streak', at: [0.0095, 0.0005, 0.013], size: [0.003, 0.003, 0.012], bothSides: true },
        // A thin bill, for picking up insects.
        { kind: 'cone', paint: 'bill', at: [0, 0.003, 0.026], top: 0, bottom: 0.005, height: 0.015, sides: 4, tilt: [1.57, 0, 0] },
      ],
    },
    wing: {
      parent: 'body',
      pivot: [0.018, 0.008, 0.018],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'wing', at: [0.034, 0, -0.01], size: [0.068, 0.007, 0.028] },
        // Two pale bars across the folded wing.
        { kind: 'ellipsoid', paint: 'pale', at: [0.022, 0.002, -0.012], size: [0.005, 0.005, 0.02] },
        { kind: 'ellipsoid', paint: 'pale', at: [0.036, 0.002, -0.012], size: [0.005, 0.005, 0.02] },
        { kind: 'fan', paint: 'wing', points: [[0, 0, 0.004], [0.04, 0.002, 0.006], [0.07, 0, -0.004], [0.072, -0.001, -0.015], [0.042, -0.002, -0.026], [0, -0.002, -0.026]] },
      ],
    },
    tail: {
      parent: 'body',
      pivot: [0, 0.004, -0.034],
      shapes: [
        { kind: 'ellipsoid', paint: 'wing', at: [0, 0, -0.032], size: [0.02, 0.005, 0.064] },
        // The white outer tail feathers that flash when it flies up.
        { kind: 'ellipsoid', paint: 'pale', at: [0.009, 0, -0.034], size: [0.004, 0.0055, 0.056], bothSides: true },
      ],
    },
    legUpper: {
      parent: 'body',
      pivot: [0.01, -0.014, -0.004],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'buff', at: [0, -0.007, 0], size: [0.01, 0.02, 0.01] }],
    },
    legLower: {
      parent: 'legUpper',
      pivot: [0, -0.017, 0],
      mirrored: true,
      shapes: [
        { kind: 'cone', paint: 'leg', at: [0, -0.009, 0], top: 0.004, bottom: 0.0035, height: 0.019, sides: 4 },
        // Long toes, and a hind claw longer than the toe it grows from.
        { kind: 'ellipsoid', paint: 'leg', at: [0, -0.018, 0.002], size: [0.007, 0.002, 0.024] },
      ],
    },
  },
  legs: {
    leg: { upper: 'legUpper', lower: 'legLower', upperM: 0.017, lowerM: 0.019, bend: -1 },
  },
} as const
