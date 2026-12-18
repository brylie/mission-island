// Low timber posts mark the old footpath beyond the ford.
// Distances along the walk, then offset from the line of worn ground.
export const westWalk = {
  points: [[-476, 236], [-500, 236], [-521, 249], [-545, 273], [-556, 275], [-580, 299], [-603, 321], [-624, 321], [-648, 341], [-662, 347], [-686, 349], [-705, 367], [-729, 378], [-752, 397], [-776, 400]],
  posts: [[5.5, 2.45], [45, 1.4], [94, -1.4], [144, -1.4], [190, 1.4], [255, -1.4], [300, 1.4]],
  timber: { tip: 0.145, foot: 0.2, height: 1.27, buried: 0.22, sides: 6, colour: '#775540' },
  paint: { diameter: 0.157, cream: '#ead9ad', teal: '#357678', height: 0.095, top: 0.14 },
  // Wear is strongest at turns and on the climbed faces. Let the shelf
  // between them return to moss instead of paving a way through.
  tread: 1.47,
  runs: [[0, 3], [3, 5], [6, 8], [9, 12], [12, 14]],
  step: 0.87,
  range: 120,
  edge: 1.26,
  grain: 0.39,
  trim: 0.77,
  aisle: 1.3,
  clipped: 0.32,
} as const
