// Juniper's fictional pairs of falling stars. Seconds use the shared motion
// clock. Angles use the dome's longitude (east = 0, north = π/2) and latitude.
export const nightWatch = {
  first: 9,
  interval: 27,
  echo: 4.4,
  flight: 1.8,
  lead: 4,
  minHour: 19,
  maxHour: 5,
  windows: [
    { name: 'north', letter: 'N', azimuth: Math.PI / 2 },
    { name: 'east', letter: 'E', azimuth: 0 },
    { name: 'west', letter: 'W', azimuth: Math.PI },
  ],
  order: [0, 2, 1, 2, 0, 1, 0, 1, 2],
  // Just over the trees, below the lintel when seen from the dial.
  heights: [0.273, 0.234],
  reverse: [1, -1],
  span: 0.44,
  drop: 0.143,
} as const
