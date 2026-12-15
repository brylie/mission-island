// Kit's workbench is local to gathering.stall. Shelving, proof and
// samples stay inside its existing rim, with the crate bay to the east.
export const printRoom = {
  backing: { y: 1.577, z: 0.364, w: 2.834, d: 0.076, h: 1.019, gap: 0.014, strips: 7, edge: 0.07, colours: ['#456766', '#416363', '#426768', '#386064'] },
  rail: { y: 2.128, z: 0.117, deep: 0.67, height: 0.089, w: 2.933 },
  board: { left: -1.26, z: 0.226, n: 6, pitch: 0.192, height: 0.417, width: 0.175, depth: 0.065, level: -0.07, slots: [0, 0.037, 0.012, 0.021, 0.063, 0.015], hole: 0.034, sides: 8, bin: 0.148, lip: 0.034 },
  printed: { x: 0.674, y: 1.735, z: 0.295, line: 0.019, tack: 0.031, spot: 0.203, hole: 0.252, slant: -0.029 },
  ink: { x: -0.46, z: -0.24, width: 0.197, base: 0.18, depth: 0.138, lip: 0.023, stick: 0.028, neck: 0.253, brush: 0.045, tilts: [0.341, -0.011, -0.236], paint: '#30516c', sides: 12, stain: [0.32, 0.004, 0.21] },
  proofs: { x: 0.473, z: -0.103, w: 0.557, h: 0.012, d: 0.337, turn: 0.057, paint: ['#eac88d', '#dbb279', '#f8de97', '#fff2c6'], slip: 0.018, sheet: 0.057, margin: 0.031 },
  handle: { width: 0.296, height: 0.061, rise: 0.092, d: 0.103, stem: 0.041, span: 0.096 },
  line: { x: 1.1, z: -0.139, height: 0.168, r: 0.231, waist: 0.134, ends: 0.038, rope: '#d7914b' },
  boat: { x: 0.042, z: 0.075, scale: 0.607, legs: [-0.172, 0.055], foot: 0.051, beam: 0.267 },
  cabinet: {
    knob: 0.067,
    neck: 0.046,
    plate: 0.147,
    setting: 0.028,
    sides: 12,
    trim: 0.047,
    step: 0.084,
    rim: 0.021,
    back: 0.015,
    panelling: ['#9e5636', '#a06039', '#a95b37', '#955233'],
  },
  pennants: { a: 1.405, y: 2.908, z: -0.187, drop: 0.121, slack: 0.065, clear: 0.41, steps: 9, line: 0.014, tuck: 0.021, tints: ['#e3a949', '#e7dcbe', '#447b7f', '#b74936', '#f2d594'] },
  hood: { slope: 0.28, leg: 0.063, welting: 0.03, patch: [0.139, 0.093, 0.008], repair: 4 },
} as const
