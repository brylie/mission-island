// Roe deer model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up, feet on y = 0.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
export const roeDeerModel = {
  name: 'Roe deer',
  size: '0.7 m at the shoulder',
  lengthM: 1.15,
  segments: 12,
  paint: { coat: '#a96e43', shade: '#79513c', cream: '#efddbe', dark: '#211b1b', antler: '#b9a78a', brow: '#d3a073', belly: '#c88d5a', glint: '#fff3de' },
  joints: {
    body: {
      pivot: [0, 0.7, 0],
      shapes: [
        { kind: 'loft', paint: 'coat', axis: 'z', rings: [[-0.431, 0.02, 0.027, 0.044], [-0.39, 0.027, 0.101, 0.134], [-0.29, 0.025, 0.139, 0.159], [-0.187, 0.022, 0.128, 0.146], [-0.063, 0, 0.12, 0.153], [0.09, -0.024, 0.127, 0.174], [0.235, -0.017, 0.116, 0.184], [0.323, 0.002, 0.096, 0.15], [0.388, 0.026, 0.055, 0.088], [0.4, 0.032, 0.016, 0.049]] },
        { kind: 'loft', paint: 'belly', axis: 'z', rings: [[-0.25, -0.092, 0.044, 0.025], [-0.1, -0.11, 0.087, 0.044], [0.09, -0.144, 0.101, 0.061], [0.24, -0.141, 0.084, 0.069], [0.337, -0.071, 0.045, 0.05]] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.006, -0.406], size: [0.154, 0.2, 0.07] },
      ],
    },
    neck: {
      parent: 'body',
      pivot: [0, 0.08, 0.33],
      shapes: [
        { kind: 'loft', paint: 'coat', axis: 'y', rings: [[-0.034, -0.021, 0.069, 0.055], [0.015, 0.009, 0.086, 0.085], [0.089, 0.026, 0.08, 0.108], [0.195, 0.081, 0.065, 0.084], [0.298, 0.146, 0.055, 0.066], [0.347, 0.163, 0.042, 0.041]] },
      ],
    },
    head: {
      parent: 'neck',
      pivot: [0, 0.313, 0.16],
      shapes: [
        { kind: 'loft', paint: 'coat', axis: 'z', rings: [[-0.069, 0.014, 0.021, 0.035], [-0.045, 0.019, 0.058, 0.058], [0.032, 0.015, 0.069, 0.078], [0.079, 0.002, 0.059, 0.066], [0.121, -0.004, 0.042, 0.044], [0.184, -0.028, 0.033, 0.037], [0.213, -0.031, 0.023, 0.023]] },
        { kind: 'ellipsoid', paint: 'cream', at: [0, -0.055, 0.159], size: [0.057, 0.028, 0.106], tilt: [0.14, 0, 0] },
        { kind: 'ellipsoid', paint: 'dark', at: [0, -0.026, 0.209], size: [0.058, 0.046, 0.039] },
        { kind: 'ellipsoid', paint: 'brow', at: [0.055, 0.043, 0.066], size: [0.021, 0.022, 0.052], bothSides: true },
        { kind: 'ellipsoid', paint: 'dark', at: [0.061, 0.029, 0.072], size: [0.025, 0.029, 0.034], bothSides: true },
        { kind: 'ellipsoid', paint: 'glint', at: [0.072, 0.034, 0.077], size: [0.005, 0.006, 0.006], bothSides: true },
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
      pivot: [0, 0.06, -0.425],
      shapes: [{ kind: 'ellipsoid', paint: 'cream', at: [0, -0.02, 0], size: [0.05, 0.07, 0.02] }],
    },
    foreUpper: {
      parent: 'body',
      pivot: [0.085, -0.06, 0.27],
      mirrored: true,
      shapes: [
        { kind: 'loft', paint: 'coat', axis: 'y', rings: [[-0.329, 0, 0.021, 0.028], [-0.286, 0, 0.023, 0.026], [-0.165, -0.014, 0.031, 0.048], [-0.071, -0.025, 0.044, 0.069], [0.031, -0.016, 0.049, 0.087], [0.116, -0.05, 0.025, 0.047]] },
      ],
    },
    foreLower: {
      parent: 'foreUpper',
      pivot: [0, -0.32, 0],
      mirrored: true,
      shapes: [
        { kind: 'loft', paint: 'shade', axis: 'y', rings: [[-0.291, 0, 0.019, 0.02], [-0.258, -0.004, 0.017, 0.021], [-0.085, 0, 0.015, 0.021], [-0.018, 0, 0.026, 0.033], [0.015, 0, 0.023, 0.027]] },
        { kind: 'loft', paint: 'dark', axis: 'y', rings: [[-0.32, 0.014, 0.021, 0.028], [-0.307, 0.015, 0.023, 0.035], [-0.273, -0.002, 0.017, 0.017]] },
      ],
    },
    // The hind leg's joint is the hock (the ankle), which points backward. The true knee, the stifle,
    // sits high against the belly, so it is drawn as the forward bulge of the thigh, not as a joint.
    hindUpper: {
      parent: 'body',
      pivot: [0.09, -0.06, -0.3],
      mirrored: true,
      shapes: [
        { kind: 'loft', paint: 'coat', axis: 'y', rings: [[-0.375, -0.003, 0.019, 0.032], [-0.33, 0.006, 0.027, 0.03], [-0.265, 0.021, 0.029, 0.047], [-0.19, 0.045, 0.039, 0.073], [-0.119, 0.051, 0.059, 0.098], [-0.017, 0.023, 0.069, 0.132], [0.079, 0.013, 0.052, 0.109], [0.151, 0, 0.023, 0.062]] },
      ],
    },
    hindLower: {
      parent: 'hindUpper',
      pivot: [0, -0.37, 0],
      mirrored: true,
      shapes: [
        { kind: 'loft', paint: 'shade', axis: 'y', rings: [[-0.241, 0, 0.019, 0.02], [-0.208, -0.004, 0.017, 0.021], [-0.085, 0, 0.015, 0.021], [-0.018, 0, 0.026, 0.033], [0.015, 0, 0.023, 0.027]] },
        { kind: 'loft', paint: 'dark', axis: 'y', rings: [[-0.27, 0.014, 0.021, 0.028], [-0.257, 0.015, 0.023, 0.035], [-0.223, -0.002, 0.017, 0.017]] },
      ],
    },
  },
  legs: {
    fore: { upper: 'foreUpper', lower: 'foreLower', upperM: 0.32, lowerM: 0.32, bend: 1 },
    hind: { upper: 'hindUpper', lower: 'hindLower', upperM: 0.37, lowerM: 0.27, bend: -1 },
  },
} as const
