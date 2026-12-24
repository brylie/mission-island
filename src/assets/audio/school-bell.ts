// A small cast school bell, a little out of tune like most old ones. Each partial
// is a ratio to the note people name, its decay in seconds and its level.
export const schoolBellSound = {
  seconds: 6.6,
  note: 587.33,
  partials: [[0.51, 1.5, 0.2], [1, 1.05, 0.5], [1.19, 0.82, 0.4], [1.49, 0.5, 0.2], [2.01, 0.72, 0.62], [2.98, 0.32, 0.28], [4.13, 0.17, 0.2], [5.4, 0.08, 0.14]],
  // Loudness of each meeting of clapper and bell as the swing dies away.
  strikes: [1, 0.66, 0.4, 0.2],
  tick: { band: [2200, 6400], decay: 0.018, level: 0.22, seed: 19 },
  // Metres and metres each second in mild air.
  reach: 420,
  speed: 343,
  horizon: 9,
  gain: 0.34,
  // Far off the level stays above the open wind, then fades over the last metres.
  carry: 0.11,
  edge: 40,
  // The last of the ring dies away, and the wait is worth a caption from here on.
  fade: 0.4,
  caption: 40,
  indoors: 0.55,
  soonest: 0.9,
  lateness: 0.4,
} as const
