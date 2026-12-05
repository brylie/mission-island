// Common frog model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const commonFrogModel = {
  name: 'Common frog',
  size: '0.08 m long',
  lengthM: 0.13,
  segments: 8,
  paint: { olive: '#70743f', ridge: '#7d7f49', cream: '#d9d3a8', mark: '#4a3f26', dark: '#2c2a1c' },
  joints: {
    body: {
      pivot: [0, 0.03, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'olive', at: [0, 0, 0], size: [0.045, 0.03, 0.07] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.006, 0.005], size: [0.04, 0.022, 0.06] },
        // The pale fold of skin that runs down each side of the back.
        { kind: 'ellipsoid', paint: 'ridge', at: [0.013, 0.011, -0.002], size: [0.003, 0.005, 0.048], bothSides: true },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.004, 0.03],
      shapes: [
        { kind: 'ellipsoid', paint: 'olive', at: [0, 0, 0.01], size: [0.038, 0.024, 0.03] },
        { kind: 'ellipsoid', paint: 'olive', at: [0, -0.001, 0.022], size: [0.026, 0.017, 0.024] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.006, 0.014], size: [0.03, 0.014, 0.034] },
        { kind: 'ellipsoid', paint: 'olive', at: [0.012, 0.011, 0.01], size: [0.009, 0.009, 0.011], bothSides: true },
        { kind: 'ellipsoid', paint: 'dark', at: [0.0155, 0.012, 0.011], size: [0.004, 0.005, 0.006], bothSides: true },
        // The dark patch behind the eye, over the eardrum, that marks a common frog.
        { kind: 'ellipsoid', paint: 'mark', at: [0.0175, 0.004, -0.002], size: [0.004, 0.006, 0.018], bothSides: true },
      ],
    },
    foreUpper: {
      parent: 'body',
      pivot: [0.02, -0.006, 0.022],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'olive', at: [0, -0.008, 0], size: [0.01, 0.024, 0.011] }],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.016, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'olive', at: [0, -0.008, 0.002], size: [0.008, 0.02, 0.009] },
        { kind: 'ellipsoid', paint: 'olive', at: [0, -0.016, 0.006], size: [0.014, 0.004, 0.016] },
      ],
    },
    // The hind leg is twice the fore leg's length and folds flat beside the body when the frog sits.
    hindUpper: {
      parent: 'body',
      pivot: [0.02, -0.004, -0.028],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'olive', at: [0.004, -0.012, 0.004], size: [0.02, 0.034, 0.022] },
        // Dark bars across the hind leg.
        { kind: 'ellipsoid', paint: 'mark', at: [0.009, -0.007, 0.004], size: [0.012, 0.005, 0.016] },
        { kind: 'ellipsoid', paint: 'mark', at: [0.008, -0.018, 0.004], size: [0.011, 0.005, 0.014] },
      ],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.024, 0],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'olive', at: [0, -0.01, 0], size: [0.012, 0.026, 0.014] },
        { kind: 'ellipsoid', paint: 'mark', at: [0.003, -0.008, 0], size: [0.008, 0.004, 0.011] },
        { kind: 'ellipsoid', paint: 'mark', at: [0.003, -0.015, 0], size: [0.007, 0.004, 0.01] },
        { kind: 'ellipsoid', paint: 'olive', at: [0, -0.022, 0.012], size: [0.014, 0.005, 0.04] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.016, lowerM: 0.018, bend: -1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.024, lowerM: 0.024, bend: 1 },
  },
} as const
