// Capercaillie model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const capercaillieModel = {
  name: 'Capercaillie',
  size: '0.6 m tall, 0.9 m bill to tail',
  lengthM: 0.9,
  segments: 8,
  paint: { slate: '#3b4347', wing: '#5b4636', breast: '#27483f', tail: '#22272a', bill: '#e3d6b4', wattle: '#b8322b', white: '#ece7da', leg: '#5a534b', eye: '#16181a' },
  joints: {
    body: {
      pivot: [0, 0.36, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'slate', at: [0, 0, 0], size: [0.27, 0.27, 0.48], tilt: [-0.2, 0, 0] },
        { kind: 'ellipsoid', paint: 'breast', at: [0, 0.0, 0.15], size: [0.23, 0.25, 0.24] },
        { kind: 'ellipsoid', paint: 'tail', at: [0, -0.07, -0.08], size: [0.21, 0.17, 0.34] },
      ],
    },
    neck: {
      parent: 'body',
      pivot: [0, 0.07, 0.18],
      shapes: [
        { kind: 'ellipsoid', paint: 'slate', at: [0, 0.09, 0.03], size: [0.13, 0.27, 0.14], tilt: [0.3, 0, 0] },
        { kind: 'ellipsoid', paint: 'slate', at: [0, 0.07, 0.07], size: [0.1, 0.12, 0.09], tilt: [0.3, 0, 0] },
      ],
    },
    head: {
      parent: 'neck',
      pivot: [0, 0.2, 0.06],
      shapes: [
        { kind: 'ellipsoid', paint: 'slate', at: [0, 0.01, 0.01], size: [0.1, 0.1, 0.12] },
        { kind: 'cone', paint: 'bill', at: [0, -0.005, 0.085], top: 0.012, bottom: 0.05, height: 0.075, sides: 6, tilt: [1.75, 0, 0] },
        { kind: 'ellipsoid', paint: 'wattle', at: [0.036, 0.04, 0.035], size: [0.02, 0.022, 0.045], bothSides: true },
        { kind: 'ellipsoid', paint: 'eye', at: [0.043, 0.018, 0.04], size: [0.016, 0.018, 0.02], bothSides: true },
        { kind: 'ellipsoid', paint: 'slate', at: [0, -0.05, 0.035], size: [0.05, 0.05, 0.06] },
      ],
    },
    wing: {
      parent: 'body',
      pivot: [0.115, 0.05, 0.11],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'wing', at: [0.15, 0, -0.07], size: [0.32, 0.045, 0.2] },
        { kind: 'fan', paint: 'wing', points: [[0, 0, 0.02], [0.2, 0.01, 0.03], [0.4, 0, -0.01], [0.42, -0.005, -0.13], [0.22, -0.012, -0.2], [0, -0.012, -0.19]] },
        { kind: 'ellipsoid', paint: 'white', at: [0.02, 0.02, 0.0], size: [0.05, 0.025, 0.05] },
      ],
    },
    tail: {
      parent: 'body',
      pivot: [0, 0.01, -0.2],
      shapes: [{ kind: 'ellipsoid', paint: 'tail', at: [0, 0, -0.03], size: [0.14, 0.06, 0.14] }],
    },
    tailInner: {
      parent: 'tail',
      pivot: [0.012, 0, 0],
      mirrored: true,
      shapes: [
        { kind: 'fan', paint: 'tail', points: [[-0.012, 0, 0.02], [0.035, 0.002, -0.02], [0.06, 0.004, -0.24], [0.02, 0.006, -0.31], [-0.03, 0.004, -0.26]] },
        { kind: 'ellipsoid', paint: 'tail', at: [0.014, 0, -0.14], size: [0.075, 0.032, 0.3] },
      ],
    },
    tailMid: {
      parent: 'tail',
      pivot: [0.012, 0, 0],
      mirrored: true,
      shapes: [
        { kind: 'fan', paint: 'tail', points: [[-0.012, 0, 0.02], [0.035, 0.002, -0.02], [0.06, 0.004, -0.24], [0.02, 0.006, -0.31], [-0.03, 0.004, -0.26]] },
        { kind: 'ellipsoid', paint: 'tail', at: [0.014, 0, -0.14], size: [0.075, 0.032, 0.3] },
      ],
    },
    tailOuter: {
      parent: 'tail',
      pivot: [0.012, 0, 0],
      mirrored: true,
      shapes: [
        { kind: 'fan', paint: 'tail', points: [[-0.012, 0, 0.02], [0.035, 0.002, -0.02], [0.06, 0.004, -0.24], [0.02, 0.006, -0.31], [-0.03, 0.004, -0.26]] },
        { kind: 'ellipsoid', paint: 'tail', at: [0.014, 0, -0.14], size: [0.075, 0.032, 0.3] },
      ],
    },
    legUpper: {
      parent: 'body',
      pivot: [0.07, -0.09, -0.02],
      mirrored: true,
      shapes: [
        { kind: 'ellipsoid', paint: 'slate', at: [0, -0.04, 0], size: [0.085, 0.17, 0.1] },
      ],
    },
    legLower: {
      parent: 'legUpper',
      pivot: [0, -0.13, 0],
      mirrored: true,
      shapes: [
        { kind: 'cone', paint: 'leg', at: [0, -0.06, 0], top: 0.03, bottom: 0.022, height: 0.13, sides: 5 },
        { kind: 'ellipsoid', paint: 'leg', at: [0, -0.128, 0.025], size: [0.07, 0.024, 0.11] },
      ],
    },
  },
  legs: {
    leg: { upper: 'legUpper', lower: 'legLower', upperM: 0.13, lowerM: 0.14, bend: -1 },
  },
} as const
