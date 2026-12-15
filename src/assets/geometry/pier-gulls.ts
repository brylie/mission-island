// Depart away from the deck and land facing it. Local +X follows the dock
// seaward, +Z points away from the pier. Never cut across the walkway.
export const pierCircuit = [
  { end: 0.102, phase: 'Push-off', controlPoints: [[0, 0, 0], [0, 0.11, 0.99], [0.09, 2.92, 3.78], [1.55, 3.53, 6.72]] },
  { end: 0.34, phase: 'Climb', controlPoints: [[1.55, 3.53, 6.72], [4.47, 4.75, 12.6], [8, 8.82, 16], [15, 8.6, 14]] },
  { end: 0.68, phase: 'Glide', controlPoints: [[15, 8.6, 14], [28.2, 8.18, 10.23], [27.64, 5.84, 0.92], [15.6, 5.16, 2.98]] },
  { end: 0.925, phase: 'Approach', controlPoints: [[15.6, 5.16, 2.98], [7, 4.67, 4.45], [0, 3.07, 8.56], [0, 1.22, 3.18]] },
  { end: 1, phase: 'Flare', controlPoints: [[0, 1.22, 3.18], [0, 0.60, 1.39], [0, 0.04, 0.57], [0, 0, 0]] },
] as const

// Perch order in gull-sites. Negative offsets place some birds out on the bay.
export const pilingVisits = [
  { first: 24, stay: 23, tolerance: 1.42, reach: 1.13, turn: 0.15 },
  { first: -5.1, stay: 12, tolerance: 2.24, reach: 1, turn: -0.5 },
  { first: 8.39, stay: 9, tolerance: 1.82, reach: 0.91, turn: -0.84 },
  { first: -12, stay: 17, tolerance: 1.31, reach: 0.76, turn: 0.29 },
  { first: 17.12, stay: 14, tolerance: 1.52, reach: 1.05, turn: 0.57 },
] as const
