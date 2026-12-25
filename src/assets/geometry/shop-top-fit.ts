type HemRow = readonly [rise: number, z: number, coatHalfWidth: number, shirtHalfWidth: number, halfDepth: number, pigment?: 'detail']
type BodyRow = readonly [y: number, z: number, halfWidth: number, halfDepth: number, pigment?: 'detail' | 'beaconStripe']
type ShoulderRow = readonly [y: number, z: number, sleeveHalfWidth: number, vestHalfWidth: number, halfDepth: number]
type SleeveRow = readonly [y: number, x: number, z: number, halfWidth: number, halfDepth: number, pigment?: 'cuff']

export const shopTopFit = {
  body: {
    sides: 32,
    neckOpening: 0.056,
    panelProbeDepth: 0.16,
    hem: {
      coatHeight: 0.719,
      shirtHeight: 0.778,
      rows: [
        [0, 0.002, 0.311, 0.281, 0.193, 'detail'],
        [0.010, 0.002, 0.313, 0.286, 0.196, 'detail'],
        [0.044, 0, 0.309, 0.284, 0.196, 'detail'],
        [0.048, 0, 0.308, 0.283, 0.195],
      ] satisfies readonly HemRow[],
    },
    torso: [
      [0.891, -0.004, 0.271, 0.186],
      [0.928, -0.005, 0.267, 0.182, 'beaconStripe'],
      [0.963, -0.006, 0.268, 0.183, 'beaconStripe'],
      [0.968, -0.006, 0.268, 0.183],
      [1.022, -0.008, 0.276, 0.189],
      [1.027, -0.008, 0.276, 0.189, 'beaconStripe'],
      [1.058, -0.010, 0.279, 0.192, 'beaconStripe'],
      [1.063, -0.010, 0.279, 0.192],
      [1.160, -0.012, 0.291, 0.182],
    ] satisfies readonly BodyRow[],
    shoulders: [
      [1.213, -0.010, 0.286, 0.260, 0.166],
      [1.252, -0.008, 0.240, 0.200, 0.146],
    ] satisfies readonly ShoulderRow[],
    neckline: [
      [1.267, 0.001, 0.158, 0.122, 'detail'],
      [1.282, 0.001, 0.134, 0.114, 'detail'],
    ] satisfies readonly BodyRow[],
  },
  gingham: {
    rowCuts: { startY: 0.828, stopY: 1.26 },
    print: { bottomY: 0.828, topY: 1.252 },
    stripeHeight: 0.044,
    inkPerStripe: 0.35,
  },
  // X is authored for the positive-X arm before mirroring.
  shoulderBase: -0.2087,
  sleeve: [
    [-0.4802, 0.058, -0.0007, 0.0407, 0.0505, 'cuff'],
    [-0.4734, 0.0574, -0.0015, 0.0455, 0.0551, 'cuff'],
    [-0.4307, 0.054, -0.0037, 0.049, 0.0591, 'cuff'],
    [-0.424, 0.0533, -0.0059, 0.0514, 0.0618],
    [-0.3656, 0.0466, -0.0074, 0.0557, 0.0673],
    [-0.3222, 0.0405, -0.0081, 0.0594, 0.0708],
    [-0.2827, 0.0358, -0.0111, 0.0594, 0.0708],
    [-0.2444, 0.0317, -0.0133, 0.0607, 0.0731],
    [-0.2087, 0.029, -0.0148, 0.0635, 0.0768],
    [-0.1787, 0.0216, -0.014, 0.0668, 0.0775],
    [-0.0869, -0.0061, -0.0221, 0.0709, 0.09],
    [-0.0087, -0.0304, -0.0251, 0.0722, 0.0915],
    [0.0145, -0.058, -0.0221, 0.0648, 0.0804],
    [0.0435, -0.1006, -0.0207, 0.0351, 0.0494],
  ] satisfies readonly SleeveRow[],
} as const
