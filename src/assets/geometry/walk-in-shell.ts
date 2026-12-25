// Joinery shared by any shop whose door stands open.
export const shopfront = {
  casing: { w: 0.13, proud: 0.05, lap: 0.012, colour: '#fff0cc' },
  ledge: { w: 0.2, h: 0.07, d: 0.3 },
  bar: { w: 0.045, d: 0.05, transom: 0.46 },
  glass: { d: 0.012, tint: '#bfe0dc', alpha: 0.13, evening: '#ffc877', glow: 0.24 },
  plinth: { h: 0.36, proud: 0.05, colour: '#827e70' },
  // Both leaves fold flat against the piers inside, clear of the way through.
  leaf: { share: 0.47, single: 0.05, head: 0.16, stile: 0.28, d: 0.045, gap: 0.07, light: [0.94, 0.05], lightY: 1.72, panel: [0.7, 0.05], panelY: 0.62, knob: 0.075, knobX: 0.31, knobY: 1.08 },
  threshold: '#8a5630',
  sign: 3.45,
  canopy: 2.87,
  mat: { side: 0.1, h: 0.018, d: 0.62, inside: 0.55, colour: '#7b5b3b' },
} as const
