// The counter works in the market's local frame, looking into +Z.
// Below the lintel a ribbon of old timber supports an enamel scale.
export const marketWicket = {
  opening: { width: 1.283, height: 2.498, depth: 1.47, jamb: 0.058 },
  bar: { height: 0.928, front: -0.247, width: 1.44, rail: 0.068, lip: 0.044, run: 0.875, divisions: 7, inset: 0.023, thickness: 0.064 },
  pantry: { depth: 0.268, ledges: [0.892, 1.373, 1.855], clear: 0.078, cap: 0.025, shelf: 0.052, paper: 0.079, air: 0.044, posts: [-0.56, 0.56], batch: [0.57, 0.91, 1.17, 0.54, 1.09], honey: ['#db8837', '#ae492d', '#db9c4a', '#a45a4c', '#87683d'], jars: 5, bottles: 3, spread: 0.912, facets: 10, height: 0.191, radius: 0.071, lid: 0.146, neck: 0.117 },
  tablecloth: { hem: 0.039, band: 0.026, shift: 0.034, side: 0.156, lip: 0.019, fruit: '#892d37', line: '#f9c779', pot: 2 },
  jug: {
    x: 0.289,
    band: '#327073',
    // top diameter, base diameter, section height, finish
    profile: [[0.174, 0.159, 0.035, 'band'], [0.193, 0.174, 0.094, 'sand'], [0.191, 0.193, 0.019, 'band'], [0.181, 0.191, 0.065, 'sand'], [0.116, 0.181, 0.058, 'cream'], [0.133, 0.116, 0.035, 'cream'], [0.158, 0.133, 0.019, 'band'], [0.122, 0.122, 0.003, 'shadow']],
    loop: [[0.056, 0.227], [0.12, 0.262], [0.17, 0.218], [0.132, 0.131], [0.084, 0.105]],
    wire: 0.015,
    steps: 6,
  },
  trays: { half: 0.279, near: -0.176, length: 0.362, depth: 0.108, thickness: 0.028, slide: 0.167, head: 0.073, a: 4, b: 2, facets: 4, orange: ['#cc5436', '#eca744', '#d85831', '#e78d36'], sage: ['#a7b349', '#dbb93a', '#4c8b58', '#c7aa56'], size: [0.151, 0.142, 0.146], pip: [0.018, 0.059, 0.017], turn: 0.53, leaf: [0.067, 0.044, 0.033], drift: 0.021 },
  scale: { x: -0.317, z: 0.472, column: 0.236, foot: [0.323, 0.074, 0.282], tread: 0.023, stand: [0.212, 0.375, 0.125], body: 0.263, face: 0.23, disk: 0.032, hand: 0.098, tilt: -0.71, stroke: 0.012, stud: 0.036, arc: 0.43, bowl: [0.332, 0.19, 0.083], cap: 0.445, sectors: 22, marks: 7, reach: 0.089, tick: 0.022 },
  lamp: { x: 0.248, y: 1.981, z: 0.318, hood: [0.148, 0.396, 0.137], wire: 0.022, light: [0.163, 0.171, 0.162], shades: 14, on: [0.46, 0.29, 0.12], off: [0, 0, 0], power: [1.64, 1.21, 0.58], rim: 0.017 },
  ink: { sea: '#23504e', bronze: '#9e6937', black: '#353135', grain: '#b57847', fir: '#996039', sap: '#d59c62', shadow: '#442f2b', sand: '#fbe0ad', gold: '#ecaf41', poppy: '#cb4e31', glint: '#ffcb68', cream: '#fff2bf', shade: '#f1d8a2', moss: '#65804c' },
} as const
