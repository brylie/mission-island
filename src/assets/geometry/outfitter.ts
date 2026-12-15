// Seabrook has always used the two stacking cases at the east-hand stall.
// Keep the original contact boxes. The wall rail sits over the cases.
export const outfitter = {
  color: { tide: '#264c52', trim: '#a45234', brass: '#c7974f', beam: '#7d5039', seam: '#4a3634', lath: '#bc8457', sail: '#efd0a0', shade: '#62413b' },
  cap: { depth: 1.1, overhang: 0.082, top: 2.467, skin: 0.053, rail: 0.037, drip: 0.019, fall: 0.113, fluting: 11 },
  hat: { scale: 0.88, turn: -0.375 },
  rail: { width: 1.726, y: 2.339, diameter: 0.051, spans: 10, rod: 0.019, inset: 0.052, plate: [0.104, 0.323, 0.087], seat: 0.784, z: 0.404, wall: -0.15, hookPath: [[0, 0.12], [0, 0.064], [0.043, 0.013], [0.021, -0.026], [-0.014, -0.027], [-0.043, 0]], centers: [-0.344, 0.364], bracket: 0.061 },
  garment: {
    // The hem hangs on the same thread as the wrist. The shop body uses
    // the actual wearable pattern. Only empty sleeves have a different cut.
    compressed: [0.746, 1.235, 0.374],
    collar: 0.115,
    arms: [
      [0.158, 0.142, 0.032, false],
      [0.186, 0.193, 0.058, false],
      [0.303, 0.246, 0.073, false],
      [0.463, 0.281, 0.069, false],
      [0.509, 0.285, 0.065, false],
      [0.547, 0.284, 0.064, false],
      [0.603, 0.288, 0.066, false],
      [0.639, 0.287, 0.051, true],
      [0.663, 0.289, 0.052, true],
    ],
    shell: [[-1, 0], [-0.82, 0.85], [-0.58, 0.77], [-0.34, 1.08], [0.08, 0.84], [0.46, 1.05], [0.74, 0.81], [1, 0], [0.68, -0.83], [0, -1], [-0.69, -0.91]],
    stock: ['beacon-top', 'star-knit'],
    sway: 0.038,
    bend: 0.107,
  },
  counter: { back: 0.064, center: 0.275, timber: [1.71, 0.114, 0.334], side: 0.795, post: 0.074, shelf: 1.39 },
  frame: { feet: 0.064, trim: 0.037, bottom: 0.029, corner: 0.053, rail: 0.049, slats: 4, zinc: 0.019, cap: 0.061, mortise: 0.011, pin: 0.201, lip: 0.151 },
  bundle: { neck: 0.092, fold: 0.318, end: 0.156, label: 0.116, band: 0.021, top: 0.072, roll: 0.124, centre: 0.042, bolts: ['#db835d', '#deb466', '#f4e3bf', '#51877b'], patches: ['#a35740', '#e6c287', '#3e7271'] },
} as const
