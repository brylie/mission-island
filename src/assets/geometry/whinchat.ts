// Whinchat model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both. This is the male in spring.
export const whinchatModel = {
  name: 'Whinchat',
  size: '0.125 m long',
  lengthM: 0.15,
  segments: 8,
  paint: { back: '#7c6646', streak: '#3a2f24', breast: '#e6a566', belly: '#e9dcc0', white: '#f1ecdf', cheek: '#3f3428', wing: '#5c4a38', bill: '#201c18', leg: '#2a2622' },
  joints: {
    // Short and upright, with a short tail.
    body: {
      pivot: [0, 0.044, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'back', at: [0, 0, 0], size: [0.042, 0.042, 0.07] },
        { kind: 'ellipsoid', paint: 'belly', at: [0, -0.008, 0.002], size: [0.038, 0.034, 0.062] },
        // The orange-buff breast, fading to a pale belly.
        { kind: 'ellipsoid', paint: 'breast', at: [0, -0.005, 0.014], size: [0.037, 0.034, 0.042] },
        // Dark streaks down the back.
        { kind: 'ellipsoid', paint: 'streak', at: [0, 0.0185, -0.004], size: [0.004, 0.006, 0.044] },
        { kind: 'ellipsoid', paint: 'streak', at: [0.008, 0.0165, -0.004], size: [0.004, 0.006, 0.04], bothSides: true },
      ],
    },
    head: {
      parent: 'body',
      pivot: [0, 0.016, 0.026],
      shapes: [
        { kind: 'ellipsoid', paint: 'back', at: [0, 0.006, 0.007], size: [0.029, 0.027, 0.031] },
        // Dark cheeks, with the bold white stripe above the eye and a white line below the cheek.
        { kind: 'ellipsoid', paint: 'cheek', at: [0.0085, 0.003, 0.01], size: [0.014, 0.012, 0.022], bothSides: true },
        { kind: 'ellipsoid', paint: 'white', at: [0.0092, 0.0108, 0.0085], size: [0.008, 0.0042, 0.026], tilt: [-0.12, 0, 0], bothSides: true },
        { kind: 'ellipsoid', paint: 'white', at: [0.0082, -0.0032, 0.0115], size: [0.008, 0.003, 0.017], bothSides: true },
        // A dark, streaked crown.
        { kind: 'ellipsoid', paint: 'streak', at: [0, 0.0165, 0.006], size: [0.014, 0.006, 0.024] },
        { kind: 'ellipsoid', paint: 'breast', at: [0, -0.005, 0.012], size: [0.016, 0.01, 0.018] },
        { kind: 'ellipsoid', paint: 'bill', at: [0.0135, 0.005, 0.014], size: [0.004, 0.004, 0.004], bothSides: true },
        { kind: 'cone', paint: 'bill', at: [0, 0.004, 0.026], top: 0, bottom: 0.006, height: 0.012, sides: 4, tilt: [1.57, 0, 0] },
      ],
    },
    wing: {
      parent: 'body',
      pivot: [0.019, 0.008, 0.016],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'wing', at: [0.032, 0, -0.008], size: [0.064, 0.008, 0.02] },
        // The white patch on the inner wing.
        { kind: 'ellipsoid', paint: 'white', at: [0.018, 0.0015, -0.006], size: [0.016, 0.007, 0.01] },
        { kind: 'fan', paint: 'wing', points: [[0, 0, 0.004], [0.038, 0.002, 0.006], [0.072, 0, -0.003], [0.075, -0.001, -0.013], [0.042, -0.002, -0.02], [0, -0.002, -0.019]] },
      ],
    },
    tail: {
      parent: 'body',
      pivot: [0, 0.004, -0.03],
      shapes: [
        { kind: 'ellipsoid', paint: 'wing', at: [0, 0, -0.022], size: [0.024, 0.006, 0.044] },
        // White sides to the base of the tail, which show when it flies.
        { kind: 'ellipsoid', paint: 'white', at: [0.008, 0, -0.012], size: [0.008, 0.0062, 0.022], bothSides: true },
      ],
    },
    legUpper: {
      parent: 'body',
      pivot: [0.01, -0.013, -0.002],
      mirrored: true,
      shapes: [{ kind: 'ellipsoid', paint: 'belly', at: [0, -0.007, 0], size: [0.009, 0.017, 0.009] }],
    },
    legLower: {
      parent: 'legUpper',
      pivot: [0, -0.015, 0],
      mirrored: true,
      shapes: [
        { kind: 'cone', paint: 'leg', at: [0, -0.008, 0], top: 0.004, bottom: 0.0035, height: 0.017, sides: 4 },
        { kind: 'ellipsoid', paint: 'leg', at: [0, -0.016, 0.004], size: [0.009, 0.002, 0.018] },
      ],
    },
  },
  legs: {
    leg: { upper: 'legUpper', lower: 'legLower', upperM: 0.015, lowerM: 0.017, bend: -1 },
  },
} as const
