type TorsoSection = readonly [y: number, halfWidth: number, halfDepth: number, centerZ: number]
type BibPoint = readonly [x: number, y: number, frontZ: number, backZ: number]
type StrapSection = readonly [innerY: number, innerZ: number, outerY: number, outerZ: number]

export const crewSwimsuit = {
  torso: [
    [0.786, 0.256, 0.155, -0.008],
    [0.848, 0.242, 0.150, -0.007],
    [0.906, 0.235, 0.148, -0.007],
    [0.963, 0.240, 0.151, -0.009],
    [1.029, 0.257, 0.159, -0.010],
    [1.079, 0.270, 0.162, -0.010],
    [1.139, 0.279, 0.154, -0.010],
  ] satisfies readonly TorsoSection[],
  bib: [
    [0, 1.179, 0.134, -0.162],
    [0.088, 1.188, 0.128, -0.157],
    [0.124, 1.207, 0.117, -0.150],
    [0.188, 1.208, 0.107, -0.131],
    [0.242, 1.175, 0.072, -0.092],
    [0.269, 1.161, 0.036, -0.057],
    [0.278, 1.155, -0.010, -0.010],
  ] satisfies readonly BibPoint[],
  strap: {
    front: [10, 9],
    back: [2, 3],
    innerX: 0.124,
    outerX: 0.188,
    profile: [
      [1.242, 0.102, 1.244, 0.089],
      [1.268, 0.089, 1.261, 0.076],
      [1.279, 0.081, 1.271, 0.062],
      [1.292, 0.039, 1.279, 0.038],
      [1.294, -0.010, 1.282, -0.010],
      [1.289, -0.056, 1.278, -0.053],
      [1.276, -0.095, 1.266, -0.083],
      [1.246, -0.128, 1.239, -0.116],
    ] satisfies readonly StrapSection[],
  },
  chestSeam: {
    path: [
      [-0.146, 1.122, 0.124, 0.003, 0.003],
      [-0.079, 1.117, 0.143, 0.005, 0.004],
      [0, 1.115, 0.149, 0.006, 0.004],
      [0.079, 1.117, 0.143, 0.005, 0.004],
      [0.146, 1.122, 0.124, 0.003, 0.003],
    ],
    normal: [0, 0, 1],
  },
} as const
