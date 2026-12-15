// The crossing outside the joinery. Distances are local metres.
export const windRose = {
  x: 48.5,
  z: 46,
  radius: 2.062,
  lift: 0.008,
  rim: 0.249,
  hub: 0.241,
  spokes: 8,
  tiles: 4,
  cut: 0.77,
  brass: '#daad5f',
  ochre: '#cb8046',
  coal: '#5d4a3c',
  inside: 0.513,
  west: '#4f7875',
  east: '#31515a',
  star: '#9e4034',
  steps: ['#9a7359', '#b48f74', '#ba9c74', '#b79471', '#8e725b'],
  border: ['#d3b591', '#dabb92', '#c8a07b'],
  seed: 96527,
  // Unfenced crescents leave the footways, bell rope, vehicle bay
  // and approach to the bocce lane open.
  bulbs: [[40.01, 42.24, 1.47, 0, 0], [42.43, 42.68, 0.837, 0, 1], [41.38, 43.1, 1.14, 1, 2], [45.1, 43.83, 1.62, 0, 3], [46.59, 43.66, 0.83, 1, 1], [44.89, 42.59, 1.22, 1, 2], [51.6, 43.03, 1.6, 0, 0], [51.46, 43.45, 1.23, 1, 2], [52.59, 42.92, 0.8, 1, 2], [55.78, 42.58, 1.64, 0, 3], [56.63, 43.13, 1.43, 1, 2], [39.34, 48.03, 1.35, 0, 3], [41.07, 49.2, 1.01, 1, 0], [45.75, 49.1, 0.62, 0, 2]],
} as const
