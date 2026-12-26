// Tide Tea, measured in metres from the middle of its floor. Local -Z faces the
// street. One plan feeds the walls, camera, cargo, seats and the joinery.
export const teaRoomPlan = {
  wall: 0.16,
  storey: 3.4,
  headroom: 1.98,
  floor: 0.028,
  upstairs: true,
  underfoot: 'pavement',
  // Sills and heads are heights above the pavement. A sill at zero is a doorway.
  openings: [
    { x: -2.75, w: 1.9, sill: 0.82, head: 2.5 },
    { x: 0, w: 1.7, sill: 0, head: 2.62 },
    { x: 2.75, w: 1.9, sill: 0.82, head: 2.5 },
  ],
  fittings: [
    { id: 'counter', x: -2, z: 2.2, w: 3.6, d: 0.62, h: 1.02 },
    { id: 'dresser', x: -2, z: 3.86, w: 3.4, d: 0.34, h: 2.16 },
    { id: 'west window table', x: -2.5, z: -2.5, w: 0.74, d: 0.74, h: 0.74 },
    { id: 'east window table', x: 2.5, z: -2.5, w: 0.74, d: 0.74, h: 0.74 },
    { id: 'stove', x: 3.67, z: 3.68, w: 0.52, d: 0.5, h: 0.86 },
    { id: 'quiet table', x: 2.9, z: 1.7, w: 0.74, d: 0.74, h: 0.74 },
    { id: 'chart table', x: -2.9, z: -0.15, w: 0.74, d: 0.74, h: 0.74 },
  ],
  // Quarter turns. Zero looks away from the street, one looks east.
  seats: [
    { x: -3.3, z: -2.5, turn: 1, table: 2 },
    { x: -1.7, z: -2.5, turn: -1, table: 2 },
    { x: 1.7, z: -2.5, turn: 1, table: 3 },
    { x: 3.3, z: -2.5, turn: -1, table: 3 },
    { x: 2.9, z: 0.9, turn: 0, table: 5 },
    { x: 2.9, z: 2.5, turn: 2, table: 5 },
    { x: -3.7, z: -0.15, turn: 1, table: 6 },
    { x: -2.1, z: -0.15, turn: -1, table: 6 },
  ],
  chair: { w: 0.42, d: 0.42, h: 0.46 },
} as const

export const teaService = {
  reach: 1.35,
  // Less than half the gap between two tins, so each has its own target.
  aim: 0.2,
  lift: 0.17,
  // Tins stand along the customer's edge of the counter.
  tins: { z: 2.03, y: 1.02, radius: 0.085, height: 0.24, lid: 0.035, sides: 16 },
  // A latte has milk foam on top and a pinch of its own powder or spice. Both use milk from Clover, the farm's cow.
  blends: [
    { id: 'heather', x: -2.88, name: 'Heather honey', label: 'Pour black tea with heather honey', tin: '#7a4f78', brew: '#8f4312' },
    { id: 'rosehip', x: -2.46, name: 'Rosehip', label: 'Pour rosehip tea', tin: '#b4462f', brew: '#a92f1f' },
    { id: 'mint', x: -2.04, name: 'Garden mint', label: 'Pour garden mint tea', tin: '#3f7a5c', brew: '#8b8f2c' },
    { id: 'matcha', x: -1.62, name: 'Matcha latte', label: 'Whisk matcha with Clover’s milk', tin: '#a3c04a', brew: '#a9bf62', foam: '#e6ecc0', dust: '#7f9c35' },
    { id: 'chai', x: -1.2, name: 'Chai latte', label: 'Pour spiced chai with Clover’s milk', tin: '#d99a3a', brew: '#bd8350', foam: '#f3dfbf', dust: '#8a4a22' },
  ],
  // Discs on the tea, as parts of its width: how far across, how far off the middle and how thick.
  latte: { foam: 0.84, dust: 0.34, aside: 0.22, thick: 0.002 },
  sips: 3,
  // How long a raised cup waits for a friend, how fast it goes up and how high it is held.
  toast: { waits: 7, rise: 0.45, height: 0.62 },
  returned: 'Your cup went back to the counter.',
  // One hook each for the old ferry crew of the island post story.
  crewCups: {
    x: -2,
    z: 3.8,
    y: 2.34,
    reach: 2.6,
    aim: 0.8,
    spacing: 0.34,
    rail: [1.9, 0.07, 0.05],
    peg: 0.05,
    scale: 2.2,
    ring: [0.03, 0.075, 0.022],
    glazes: ['#c95b3f', '#e4b04a', '#2f6d78', '#7a4f78', '#5d8a5a'],
    note: '“Five hooks for the five who worked the old ferry. Nobody else drinks from these. On reunion night all five come down.”',
  },
  // `table` is the top of the tabletop, measured from the floor of the room.
  cup: { table: 0.747, place: 0.24, side: 0.13, top: 0.045, foot: 0.028, height: 0.07, saucer: 0.078, rim: 0.012, handle: 0.045, reach: 0.03, bore: 0.009, sides: 18, glaze: '#f7ecd2', band: '#236b75', drop: 0.009, edge: 0.009 },
  // Just wider than the shoulders and a little below the elbows of a medium-height guest, so the arms
  // hang easily. The rail is low enough for a thumb to lie beside it at every height. The hands hold the two ends,
  // `back` from the middle towards the guest.
  tray: { ahead: 0.41, up: 0.94, back: 0.05, w: 0.52, d: 0.3, lip: 0.016, board: 0.016, wood: '#8a5630' },
  // From the table to just below the lips of a medium-height sitter, in their own space.
  sip: { x: 0.06, y: 1.47, z: 0.33, tilt: -0.5 },
  steam: { rise: 0.17, width: 0.075, start: 0.4, wisps: 4, sway: 0.012, pace: 0.6, opacity: 0.4, soft: 2.2 },
} as const

export const teaRoomPaint = {
  teal: '#236b75',
  deep: '#184b53',
  cream: '#fff0cc',
  linen: '#f3dfb8',
  oak: '#8a5630',
  pine: '#c48a50',
  coral: '#d5674a',
  honey: '#e4ab45',
  sage: '#6f8f63',
  brass: '#d49b4c',
  copper: '#b8693f',
  iron: '#33393b',
  chalk: '#25373a',
  plum: '#7a4f78',
  sky: '#bcdcd8',
  shell: '#f1b9a2',
  cake: '#c5803f',
} as const
export const teaRoomWood = ['teal', 'deep', 'oak', 'pine'] as const

// The lining of a room is drawn from the building's own width and depth.
export const teaRoomLining = { panel: 'teal', rail: 'cream', ceiling: 'cream', joist: 'oak', height: 0.82, thick: 0.03, paperThick: 0.03, cap: 0.05, lip: 0.06, beam: [0.13, 0.15], spacing: 1.7, paper: 'linen' } as const
export const teaRoomFloor = { tile: 0.61, gap: 0.012, rise: 0.006, light: '#cdb98a', dark: '#3f7f83' } as const

const wall = {
  boards: [
    // The closed door to Tove's stair, with her mat and rain boots.
    ['cream', [1.12, 1.09, 4], [1.06, 2.18, 0.07]],
    ['coral', [1.12, 1.04, 3.96], [0.86, 2.04, 0.05]],
    ['shell', [1.12, 1.52, 3.93], [0.6, 0.74, 0.02]],
    ['shell', [1.12, 0.55, 3.93], [0.6, 0.62, 0.02]],
    ['brass', [1.12, 1.97, 3.93], [0.3, 0.09, 0.02]],
    ['sage', [1.12, 0.045, 3.6], [0.86, 0.02, 0.46]],
    ['honey', [1.82, 0.17, 3.84], [0.11, 0.28, 0.13]],
    ['honey', [1.99, 0.17, 3.84], [0.11, 0.28, 0.13]],
    ['honey', [1.82, 0.07, 3.76], [0.11, 0.09, 0.22]],
    ['honey', [1.99, 0.07, 3.76], [0.11, 0.09, 0.22]],
    // Frame for the island chart on the west wall.
    ['oak', [-4, 1.82, -0.15], [0.06, 1.12, 1.66]],
    // Library shelf and coat rail on the east wall.
    ['oak', [3.92, 1.5, -0.35], [0.24, 0.04, 1.4]],
    ['oak', [3.94, 1.4, -0.95], [0.2, 0.2, 0.04]],
    ['oak', [3.94, 1.4, 0.25], [0.2, 0.2, 0.04]],
    ['cream', [4, 1.86, 1.1], [0.05, 0.13, 1.24]],
    ['plum', [3.95, 1.42, 0.83], [0.13, 0.78, 0.36]],
    ['honey', [3.95, 1.47, 1.37], [0.13, 0.68, 0.32]],
    // Rug at the quiet table.
    ['coral', [2.9, 0.043, 1.7], [1.8, 0.01, 2.3]],
    ['linen', [2.9, 0.047, 1.7], [1.62, 0.01, 2.12]],
    ['coral', [2.9, 0.051, 1.7], [1.48, 0.01, 1.98]],
  ],
  turned: [
    ['brass', [0.78, 1.02, 3.9], 0.07, 0.07, 0.07],
    ['iron', [3.67, 0.46, 3.68], 0.46, 0.5, 0.74, 8],
    ['iron', [3.67, 0.845, 3.68], 0.56, 0.56, 0.05, 8],
    ['iron', [3.67, 2.1, 3.78], 0.13, 0.13, 2.5],
    ['iron', [3.67, 0.07, 3.68], 0.56, 0.56, 0.06, 8],
    ['copper', [3.6, 0.96, 3.62], 0.15, 0.22, 0.18],
  ],
} as const

const counter = {
  boards: [
    ['deep', [-2, 0.06, 2.22], [3.5, 0.12, 0.54]],
    ['teal', [-2, 0.55, 2.2], [3.6, 0.88, 0.6]],
    ['oak', [-2, 0.995, 2.2], [3.7, 0.05, 0.72]],
    ['cream', [-3.43, 0.55, 1.894], [0.6, 0.66, 0.02]],
    ['teal', [-3.43, 0.55, 1.89], [0.52, 0.58, 0.024]],
    ['cream', [-2.715, 0.55, 1.894], [0.6, 0.66, 0.02]],
    ['teal', [-2.715, 0.55, 1.89], [0.52, 0.58, 0.024]],
    ['cream', [-2, 0.55, 1.894], [0.6, 0.66, 0.02]],
    ['teal', [-2, 0.55, 1.89], [0.52, 0.58, 0.024]],
    ['cream', [-1.285, 0.55, 1.894], [0.6, 0.66, 0.02]],
    ['teal', [-1.285, 0.55, 1.89], [0.52, 0.58, 0.024]],
    ['cream', [-0.57, 0.55, 1.894], [0.6, 0.66, 0.02]],
    ['teal', [-0.57, 0.55, 1.89], [0.52, 0.58, 0.024]],
    // Dresser: back, sides, cupboard, four shelves.
    ['deep', [-2, 1.08, 4], [3.4, 2.16, 0.03]],
    ['oak', [-3.68, 1.08, 3.86], [0.05, 2.16, 0.34]],
    ['oak', [-0.32, 1.08, 3.86], [0.05, 2.16, 0.34]],
    ['teal', [-2, 0.45, 3.86], [3.32, 0.86, 0.32]],
    ['oak', [-2, 0.9, 3.84], [3.4, 0.05, 0.4]],
    ['oak', [-2, 1.34, 3.88], [3.32, 0.035, 0.26]],
    ['oak', [-2, 1.74, 3.88], [3.32, 0.035, 0.26]],
    ['oak', [-2, 2.15, 3.86], [3.5, 0.045, 0.38]],
    ['cream', [-3.24, 0.46, 3.695], [0.7, 0.66, 0.02]],
    ['cream', [-2.41, 0.46, 3.695], [0.7, 0.66, 0.02]],
    ['cream', [-1.59, 0.46, 3.695], [0.7, 0.66, 0.02]],
    ['cream', [-0.76, 0.46, 3.695], [0.7, 0.66, 0.02]],
    // Cake on the end of the counter, and the honesty box.
    ['cake', [-0.56, 1.24, 2.2], [0.2, 0.09, 0.11], [0, 0.3, 0]],
    ['cream', [-0.56, 1.292, 2.2], [0.2, 0.016, 0.11], [0, 0.3, 0]],
    ['cake', [-0.55, 1.2, 2.35], [0.1, 0.09, 0.13], [0, 0.9, 0]],
    ['cream', [-0.55, 1.252, 2.35], [0.1, 0.016, 0.13], [0, 0.9, 0]],
    ['coral', [-3.55, 1.1, 2.06], [0.24, 0.16, 0.17]],
    ['iron', [-3.55, 1.185, 2.06], [0.11, 0.012, 0.022]],
    // The handle and spout of the milk jug.
    ['cream', [-1.015, 1.165, 2.3], [0.05, 0.03, 0.04]],
    ['cream', [-0.865, 1.11, 2.3], [0.05, 0.09, 0.02]],
  ],
  turned: [
    // The copper urn, its tap facing the staff side.
    ['iron', [-3.18, 1.04, 2.33], 0.36, 0.38, 0.04],
    ['copper', [-3.18, 1.27, 2.33], 0.33, 0.29, 0.42, 20],
    ['brass', [-3.18, 1.5, 2.33], 0.2, 0.34, 0.06, 20],
    ['brass', [-3.18, 1.56, 2.33], 0.05, 0.05, 0.06],
    ['cream', [-0.56, 1.09, 2.25], 0.07, 0.13, 0.14],
    ['cream', [-0.56, 1.17, 2.25], 0.46, 0.42, 0.025, 24],
    // For the lattes: a bamboo whisk standing in its bowl, and a jug of milk from the farm.
    ['sky', [-1.41, 1.055, 2.02], 0.15, 0.09, 0.07, 20],
    ['sage', [-1.41, 1.09, 2.02], 0.13, 0.13, 0.006, 20],
    ['honey', [-1.41, 1.12, 2.02], 0.045, 0.08, 0.06],
    ['pine', [-1.41, 1.185, 2.02], 0.04, 0.04, 0.07],
    ['cream', [-0.94, 1.1, 2.3], 0.14, 0.1, 0.16, 20],
    ['sky', [-0.94, 1.12, 2.3], 0.137, 0.131, 0.025, 20],
  ],
} as const

export const teaRoomKits = {
  wall,
  counter,
  table: {
    boards: [],
    turned: [
      ['iron', [0, 0.05, 0], 0.4, 0.46, 0.04, 20],
      ['iron', [0, 0.38, 0], 0.075, 0.095, 0.66],
      ['teal', [0, 0.712, 0], 0.86, 0.8, 0.035, 28],
      ['cream', [0, 0.736, 0], 0.88, 0.88, 0.022, 28],
      ['sky', [0, 0.8, 0], 0.045, 0.08, 0.11],
      ['sage', [0, 0.9, 0], 0.012, 0.012, 0.12],
      ['sage', [0.012, 0.885, 0.018], 0.012, 0.012, 0.1],
      ['coral', [0, 0.965, 0], 0.075, 0.03, 0.045, 7],
      ['honey', [0.012, 0.94, 0.018], 0.06, 0.02, 0.04, 6],
    ],
  },
  // Origin under the seat. The sitter looks along +Z.
  chair: {
    boards: [
      ['oak', [0, 0.425, 0], [0.42, 0.04, 0.42]],
      ['oak', [-0.18, 0.21, 0.18], [0.04, 0.42, 0.04]],
      ['oak', [0.18, 0.21, 0.18], [0.04, 0.42, 0.04]],
      ['oak', [-0.18, 0.46, -0.19], [0.04, 0.92, 0.04]],
      ['oak', [0.18, 0.46, -0.19], [0.04, 0.92, 0.04]],
      ['oak', [0, 0.88, -0.19], [0.4, 0.09, 0.03]],
      ['oak', [0, 0.68, -0.19], [0.36, 0.05, 0.025]],
      ['oak', [0, 0.2, 0], [0.34, 0.025, 0.03]],
    ],
    turned: [],
  },
} as const

export const teaRoomRows = [
  { paint: ['copper', 'coral', 'sage', 'honey', 'plum', 'sky'], from: [-3.51, 1.03, 3.86], step: 0.27, count: 12, top: 0.15, bottom: 0.15, height: 0.21 },
  { paint: ['cream', 'sky', 'shell'], from: [-3.51, 1.41, 3.87], step: 0.232, count: 14, top: 0.12, bottom: 0.08, height: 0.1 },
  { paint: ['linen', 'teal', 'coral', 'linen', 'sage'], from: [-3.45, 1.86, 3.87], step: 0.32, count: 10, top: 0.13, bottom: 0.19, height: 0.2 },
] as const
export const teaRoomBooks = { at: [3.92, 1.52, -0.87], gap: 0.004, books: [[0.05, 0.26, 'coral'], [0.04, 0.22, 'teal'], [0.06, 0.28, 'linen'], [0.05, 0.24, 'plum'], [0.04, 0.2, 'honey'], [0.07, 0.27, 'teal'], [0.05, 0.23, 'sage'], [0.05, 0.25, 'coral'], [0.06, 0.21, 'iron'], [0.04, 0.26, 'sky'], [0.05, 0.24, 'copper']], depth: 0.17 } as const
export const teaRoomCushions = { size: [0.36, 0.03, 0.36], y: 0.458, paint: ['coral', 'honey', 'honey', 'coral', 'sage', 'plum', 'coral', 'honey'] } as const
export const teaRoomSills = { y: 0.905, z: -3.96, pots: [[-3.42, 'coral'], [-2.08, 'honey'], [2.08, 'coral'], [3.42, 'sage']], pot: [0.15, 0.1, 0.12], leaf: [0.2, 0.17, 0.2], leafY: 0.13 } as const
export const teaRoomLamps = {
  at: [[-2.5, -2.5], [2.5, -2.5], [2.9, 1.7], [-2.9, -0.15], [-2.9, 2.2], [-1.1, 2.2]],
  y: 2.5,
  shade: { top: 0.1, bottom: 0.42, height: 0.2, sides: 20 },
  bulb: 0.13,
  drop: 0.09,
  cable: 0.018,
  hang: 3.24,
  colour: '#ffd99a',
  light: { at: [0.2, 2.35, 0.1], range: 9.4, power: 1, day: 0.75 },
  view: 26,
} as const
export const teaRoomBoards = [
  // Above the dresser and on the pier outside, so the choice is known at the door.
  { at: [0.2, 1.86, 3.985], w: 0.5, h: 0.86 },
  { at: [-1.32, 1.62, -4.25], w: 0.56, h: 0.82 },
] as const
export const teaRoomMenu = { pixels: [384, 560], frame: 0.05, depth: 0.03, ink: '#fff0cc', ground: '#25373a', title: 'bold 62px Georgia', font: '42px Georgia', lines: [[84, 'TIDE TEA'], [162, 'Heather honey'], [220, 'Rosehip'], [278, 'Garden mint'], [336, 'Matcha latte'], [394, 'Chai latte'], [468, 'Carrot cake'], [528, 'Pour your own']], glow: 0.3 } as const

// The chart is the island's own shoreline, north at the top, with the old ferry line.
export const teaRoomChart = {
  at: [-3.96, 1.82, -0.15],
  w: 1.54,
  h: 1,
  pixels: [924, 600],
  margin: 44,
  sea: '#bcdcd8',
  land: '#e9d8a6',
  coast: '#236b75',
  line: 5,
  route: '#c0533a',
  dash: [16, 12],
  // Metres on the island: the harbour, then out past the headland.
  ferry: [[-30, -40], [-6, -78], [60, -104]],
  dot: 9,
  ink: '#184b53',
  font: 'italic 34px Georgia',
  places: [[46, 24, 'Seabrook'], [-560, 330, 'Highwood']],
  offset: 16,
  glow: 0.14,
} as const
