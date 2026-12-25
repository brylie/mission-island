// Seabrook School, measured in metres from the middle of its floor. Local -Z
// faces the court. Pupils sit looking at the board on the back wall.
export const schoolRoomPlan = {
  wall: 0.16,
  storey: 3.75,
  headroom: 1.98,
  // Level with the flags outside, so there is no step at the door.
  floor: 0.079,
  upstairs: false,
  underfoot: 'boards',
  // The door fits between the posts of the sunrise porch, under the name board.
  openings: [
    { x: -3.45, w: 2.2, sill: 1, head: 2.7 },
    { x: 0, w: 1.7, sill: 0, head: 2.5 },
    { x: 3.45, w: 2.2, sill: 1, head: 2.7 },
    { face: 'west', x: -1.9, w: 1.7, sill: 1, head: 2.7 },
    { face: 'west', x: 1.9, w: 1.7, sill: 1, head: 2.7 },
    { face: 'east', x: -1.9, w: 1.7, sill: 1, head: 2.7 },
    { face: 'east', x: 1.9, w: 1.7, sill: 1, head: 2.7 },
    { face: 'back', x: -3.4, w: 1.4, sill: 1, head: 2.7 },
    { face: 'back', x: 3.4, w: 1.4, sill: 1, head: 2.7 },
  ],
  fittings: [
    { id: 'west front desk', x: -1.45, z: 1, w: 1.3, d: 0.5, h: 0.7 },
    { id: 'east front desk', x: 1.45, z: 1, w: 1.3, d: 0.5, h: 0.7 },
    { id: 'west back desk', x: -1.45, z: -0.6, w: 1.3, d: 0.5, h: 0.7 },
    { id: 'east back desk', x: 1.45, z: -0.6, w: 1.3, d: 0.5, h: 0.7 },
    { id: 'teacher table', x: -2.1, z: 2.75, w: 1.4, d: 0.66, h: 0.76 },
    { id: 'bookcase', x: -4.63, z: -1.9, w: 0.34, d: 1.7, h: 0.92 },
    { id: 'finds table', x: 4.55, z: -1.9, w: 0.5, d: 1.7, h: 0.8 },
  ],
  // Quarter turns. Zero looks at the board, two looks at the door.
  seats: [
    { x: -1.78, z: 0.4, turn: 0, table: 0 },
    { x: -1.12, z: 0.4, turn: 0, table: 0 },
    { x: 1.12, z: 0.4, turn: 0, table: 1 },
    { x: 1.78, z: 0.4, turn: 0, table: 1 },
    { x: -1.78, z: -1.2, turn: 0, table: 2 },
    { x: -1.12, z: -1.2, turn: 0, table: 2 },
    { x: 1.12, z: -1.2, turn: 0, table: 3 },
    { x: 1.78, z: -1.2, turn: 0, table: 3 },
    { x: -2.1, z: 3.42, turn: 2, table: 4 },
    { x: -3.4, z: -3.05, turn: 0, table: 5 },
    { x: -3.4, z: -1.45, turn: 2, table: 5 },
  ],
  chair: { w: 0.4, d: 0.4, h: 0.44 },
} as const

export const schoolLessons = {
  reach: 1.45,
  aim: 0.3,
  finds: {
    x: 4.45,
    y: 0.88,
    things: [
      { id: 'cones', z: -2.5, name: 'Two cones', label: 'Look at the cones', note: '“Both from Pinewoods. One fell. A squirrel ate at the other and left something like an apple core. Look for more under the old pines.”' },
      { id: 'rope', z: -1.9, name: 'Rope end', label: 'Look at the old rope', note: '“From the first bell rope. The five who worked the old ferry made it out of a mooring line, so the school could still call people in.”' },
      { id: 'glass', z: -1.3, name: 'Sea glass', label: 'Look at the sea glass', note: '“Driftwood Beach. It was a bottle once. Sand and waves rubbed the edges round. Which piece has been in the sea longest?”' },
    ],
  },
  board: { x: 0, z: 3.95, y: 1.8, reach: 2.6, aim: 0.75, name: 'Blackboard', label: 'Read the lesson', note: '“How far is the bell? One of you pulls the rope. The other goes a long way off with binoculars. Count from the end of the first swing until you hear it. Sound goes about 340 metres in one second.”' },
} as const

// The bell hangs over the middle of the roof. Its rope comes down through the
// ceiling, runs over two pulleys and ends in a woollen grip beside the board.
export const schoolBellRope = {
  // Beside the board, so a player who walks in sees it ahead of them, and nobody
  // at a desk has it in front of the lesson.
  x: 2.4,
  z: 2.9,
  grip: 1.5,
  reach: 1.35,
  aim: 0.35,
  name: 'Bell rope',
  label: 'Ring the school bell',
  waiting: 'Let the bell slow down',
  arrival: 'The sound of the school bell reaches you',
  // Seconds. The bell swings out and back, and the clapper meets it at each end.
  period: 1.9,
  settles: 7,
  fade: 1.9,
  // Just after the last stroke, so a new pull never leaves an old stroke behind.
  again: 3.4,
  swing: 0.62,
  pull: 0.34,
  rope: 0.034,
  ceiling: 3.5,
  pulley: [0.2, 0.05],
  sally: [[0, '#b9402f'], [0.15, '#fff0cc'], [0.3, '#3d6fa0']],
  band: 0.15,
  thick: 0.095,
  tail: 0.3,
  collar: [0.34, 0.12],
} as const

export const schoolRoomPaint = {
  pine: '#c18a4e',
  oak: '#7d5232',
  sage: '#7fa088',
  moss: '#527b73',
  cream: '#fff3d4',
  sky: '#cfe3df',
  coral: '#d7694c',
  sun: '#e8b04a',
  brass: '#c99445',
  iron: '#3a4244',
  slate: '#2c4540',
  paper: '#f6ead0',
  blue: '#3d6fa0',
  plum: '#7a4f78',
  cone: '#7a5233',
  core: '#b98a58',
  sea: '#8fc4b2',
  bottle: '#4f8a72',
  rope: '#c9ac78',
} as const
export const schoolRoomWood = ['pine', 'oak'] as const

export const schoolRoomLining = { panel: 'sage', rail: 'cream', ceiling: 'cream', joist: 'pine', height: 1, thick: 0.03, paperThick: 0.03, cap: 0.06, lip: 0.07, beam: [0.12, 0.14], spacing: 1.9, paper: 'sky' } as const
// Boards run away from the door. Their ends are staggered like a real floor.
export const schoolRoomFloor = { base: '#8f6237', board: 0.24, gap: 0.012, rise: 0.006, lengths: [0.34, 0.62, 0.47, 0.72, 0.28], tones: ['#b98650', '#ad7a46', '#c2915c', '#b17f4a'] } as const

const room = {
  boards: [
    // The board, its frame and the chalk ledge.
    ['oak', [0, 1.72, 4], [3.54, 1.34, 0.05]],
    ['oak', [0, 1.04, 3.93], [3.54, 0.04, 0.16]],
    ['cream', [-0.62, 1.075, 3.93], [0.11, 0.022, 0.022]],
    ['sun', [-0.42, 1.075, 3.92], [0.09, 0.022, 0.022]],
    ['coral', [0.94, 1.09, 3.93], [0.2, 0.05, 0.08]],
    // Teacher's table with a register, a hand bell and a jar of pencils.
    ['oak', [-2.1, 0.735, 2.75], [1.46, 0.05, 0.72]],
    ['pine', [-2.1, 0.4, 2.47], [1.3, 0.62, 0.04]],
    ['pine', [-2.73, 0.36, 2.75], [0.05, 0.72, 0.6]],
    ['pine', [-1.47, 0.36, 2.75], [0.05, 0.72, 0.6]],
    ['blue', [-2.2, 0.775, 2.85], [0.34, 0.03, 0.26], [0, 0.12, 0]],
    ['paper', [-2.2, 0.792, 2.85], [0.31, 0.008, 0.23], [0, 0.12, 0]],
    // Reading corner.
    ['coral', [-3.35, 0.006, -2.25], [1.7, 0.012, 2.5]],
    ['sun', [-3.35, 0.012, -2.25], [1.5, 0.012, 2.3]],
    ['moss', [-3.35, 0.018, -2.25], [1.3, 0.012, 2.1]],
    ['pine', [-4.78, 0.46, -1.9], [0.03, 0.92, 1.7]],
    ['pine', [-4.63, 0.46, -2.73], [0.34, 0.92, 0.04]],
    ['pine', [-4.63, 0.46, -1.9], [0.32, 0.92, 0.04]],
    ['pine', [-4.63, 0.46, -1.07], [0.34, 0.92, 0.04]],
    ['oak', [-4.63, 0.9, -1.9], [0.36, 0.04, 1.74]],
    ['pine', [-4.63, 0.48, -1.9], [0.32, 0.03, 1.66]],
    ['pine', [-4.63, 0.06, -1.9], [0.32, 0.05, 1.66]],
    // Finds table. Each thing sits on its own card.
    ['pine', [4.55, 0.775, -1.9], [0.54, 0.05, 1.74]],
    ['pine', [4.36, 0.38, -2.66], [0.06, 0.76, 0.06]],
    ['pine', [4.36, 0.38, -1.14], [0.06, 0.76, 0.06]],
    ['pine', [4.74, 0.38, -2.66], [0.06, 0.76, 0.06]],
    ['pine', [4.74, 0.38, -1.14], [0.06, 0.76, 0.06]],
    ['paper', [4.5, 0.805, -2.5], [0.36, 0.008, 0.44]],
    ['paper', [4.5, 0.805, -1.9], [0.36, 0.008, 0.44]],
    ['paper', [4.5, 0.805, -1.3], [0.36, 0.008, 0.44]],
    // The loose end of the rope, whipped with red thread and frayed past it.
    ['rope', [4.42, 0.83, -1.71], [0.045, 0.04, 0.2], [0, 0.3, 0]],
    ['coral', [4.45, 0.83, -1.6], [0.052, 0.047, 0.04], [0, 0.3, 0]],
    ['cream', [4.47, 0.822, -1.55], [0.016, 0.014, 0.09], [0, 0.75, 0]],
    ['cream', [4.46, 0.822, -1.54], [0.016, 0.014, 0.1], [0, 0.3, 0]],
    ['cream', [4.44, 0.822, -1.55], [0.016, 0.014, 0.09], [0, -0.2, 0]],
    // Pegs, satchels and a sun hat between the west windows.
    ['cream', [-4.8, 1.5, 0], [0.05, 0.12, 1.6]],
    ['brass', [-4.74, 1.48, -0.6], [0.09, 0.03, 0.03]],
    ['brass', [-4.74, 1.48, -0.2], [0.09, 0.03, 0.03]],
    ['brass', [-4.74, 1.48, 0.2], [0.09, 0.03, 0.03]],
    ['brass', [-4.74, 1.48, 0.6], [0.09, 0.03, 0.03]],
    ['oak', [-4.73, 1.12, -0.6], [0.13, 0.3, 0.3]],
    ['oak', [-4.73, 1.37, -0.6], [0.02, 0.24, 0.2]],
    ['blue', [-4.73, 1.1, 0.2], [0.14, 0.32, 0.28]],
    ['blue', [-4.74, 1.36, 0.2], [0.02, 0.24, 0.04]],
    ['sun', [-4.65, 1.06, 0.2], [0.02, 0.14, 0.18]],
    ['coral', [-4.74, 1.16, 0.6], [0.12, 0.56, 0.26]],
    // Pictures pinned between the east windows.
    ['pine', [4.81, 1.75, 0], [0.04, 0.94, 1.6]],
    ['paper', [4.785, 1.92, -0.5], [0.01, 0.36, 0.42], [0.05, 0, 0]],
    ['sea', [4.777, 1.84, -0.5], [0.01, 0.14, 0.36], [0.05, 0, 0]],
    ['coral', [4.777, 1.96, -0.52], [0.01, 0.1, 0.14], [0.6, 0, 0]],
    ['paper', [4.785, 1.86, 0.02], [0.01, 0.42, 0.34], [-0.04, 0, 0]],
    ['moss', [4.777, 1.8, 0.02], [0.01, 0.26, 0.06], [-0.04, 0, 0]],
    ['sun', [4.777, 1.97, 0.02], [0.01, 0.14, 0.2], [0.78, 0, 0]],
    ['paper', [4.785, 1.7, 0.52], [0.01, 0.34, 0.42], [0.03, 0, 0]],
    ['blue', [4.777, 1.62, 0.52], [0.01, 0.1, 0.34], [0.03, 0, 0]],
    ['plum', [4.777, 1.74, 0.5], [0.01, 0.12, 0.2], [-0.3, 0, 0]],
  ],
  turned: [
    ['brass', [-1.72, 0.83, 2.62], 0.05, 0.13, 0.11],
    ['oak', [-1.72, 0.93, 2.62], 0.035, 0.028, 0.11],
    ['sea', [-2.6, 0.82, 2.62], 0.09, 0.08, 0.12],
    ['sun', [-2.61, 0.9, 2.62], 0.014, 0.014, 0.16],
    ['coral', [-2.585, 0.89, 2.635], 0.014, 0.014, 0.15],
    // A whole cone, and the core the squirrel left.
    ['cone', [4.5, 0.85, -2.58], 0.05, 0.1, 0.07, 9],
    ['cone', [4.5, 0.91, -2.58], 0.015, 0.075, 0.06, 9],
    ['core', [4.5, 0.86, -2.41], 0.025, 0.045, 0.1, 7],
    ['cone', [4.5, 0.925, -2.41], 0.02, 0.055, 0.035, 7],
    // The rope end, coiled.
    ['rope', [4.5, 0.83, -1.9], 0.3, 0.3, 0.045, 16],
    ['oak', [4.5, 0.854, -1.9], 0.2, 0.2, 0.004, 16],
    ['sea', [4.44, 0.818, -1.37], 0.07, 0.09, 0.02, 6],
    ['bottle', [4.56, 0.818, -1.3], 0.08, 0.1, 0.02, 7],
    ['sea', [4.45, 0.818, -1.21], 0.05, 0.07, 0.02, 8],
  ],
} as const

export const schoolRoomKits = {
  room,
  // One long desk for two, on iron ends, with a shelf below for books.
  desk: {
    boards: [
      ['pine', [0, 0.68, 0], [1.34, 0.04, 0.54]],
      ['oak', [0, 0.705, 0.2], [1.2, 0.012, 0.03]],
      ['pine', [0, 0.52, 0.04], [1.2, 0.025, 0.36]],
      ['iron', [-0.6, 0.33, 0.16], [0.035, 0.66, 0.035]],
      ['iron', [0.6, 0.33, 0.16], [0.035, 0.66, 0.035]],
      ['iron', [-0.6, 0.33, -0.16], [0.035, 0.66, 0.035]],
      ['iron', [0.6, 0.33, -0.16], [0.035, 0.66, 0.035]],
      ['iron', [-0.6, 0.03, 0], [0.05, 0.04, 0.46]],
      ['iron', [0.6, 0.03, 0], [0.05, 0.04, 0.46]],
      ['slate', [-0.33, 0.707, -0.05], [0.28, 0.014, 0.2], [0, 0.08, 0]],
      ['slate', [0.33, 0.707, -0.05], [0.28, 0.014, 0.2], [0, -0.05, 0]],
      ['cream', [-0.33, 0.716, -0.05], [0.07, 0.008, 0.01], [0, 0.7, 0]],
      ['cream', [0.35, 0.716, -0.04], [0.07, 0.008, 0.01], [0, -0.4, 0]],
    ],
    turned: [],
  },
  // Origin under the seat. The sitter looks along +Z.
  chair: {
    boards: [
      ['sun', [0, 0.42, 0], [0.4, 0.035, 0.38]],
      ['sun', [0, 0.78, -0.18], [0.4, 0.17, 0.025]],
      ['iron', [-0.17, 0.2, 0.15], [0.03, 0.4, 0.03]],
      ['iron', [0.17, 0.2, 0.15], [0.03, 0.4, 0.03]],
      ['iron', [-0.17, 0.43, -0.17], [0.03, 0.86, 0.03]],
      ['iron', [0.17, 0.43, -0.17], [0.03, 0.86, 0.03]],
    ],
    turned: [],
  },
  // Drawn flat, facing down the room, and hung from the joists.
  kite: {
    boards: [
      ['coral', [0, 0, 0], [0.42, 0.42, 0.012], [0, 0, 0.785]],
      ['sun', [0, 0, -0.008], [0.2, 0.2, 0.012], [0, 0, 0.785]],
      ['blue', [0.02, -0.42, 0], [0.12, 0.05, 0.01], [0, 0, 0.4]],
      ['sun', [-0.02, -0.56, 0], [0.12, 0.05, 0.01], [0, 0, -0.4]],
      ['coral', [0.02, -0.7, 0], [0.12, 0.05, 0.01], [0, 0, 0.4]],
      ['cream', [0, -0.5, 0.004], [0.012, 0.44, 0.006]],
    ],
    turned: [
      ['cream', [0, 0.5, 0], 0.008, 0.008, 0.5],
    ],
  },
} as const
export const schoolRoomKites = [[-3.3, 2.85, 0.9, 0.35], [3.3, 2.85, 0.4, -0.3]] as const
// Spine thickness and height in metres, two shelves of the bookcase.
export const schoolRoomBooks = { x: -4.62, depth: 0.2, gap: 0.004, shelves: [[0.085, -2.68], [0.495, -2.68], [0.085, -1.84], [0.495, -1.84]], books: [[0.05, 0.3, 'coral'], [0.04, 0.26, 'blue'], [0.06, 0.32, 'paper'], [0.05, 0.28, 'moss'], [0.04, 0.24, 'sun'], [0.07, 0.31, 'plum'], [0.05, 0.27, 'sea'], [0.05, 0.3, 'coral'], [0.06, 0.25, 'iron'], [0.04, 0.3, 'sun'], [0.05, 0.28, 'blue']] } as const

export const schoolRoomLamps = {
  at: [[-2.35, -1.8], [2.35, -1.8], [-2.35, 1.7], [2.35, 1.7]],
  y: 2.86,
  globe: 0.32,
  gallery: [0.14, 0.05],
  rod: 0.022,
  hang: 3.6,
  colour: '#fff0cf',
  light: { at: [0, 2.75, 0], range: 11, power: 1.05, day: 0.72 },
  view: 26,
} as const

export const schoolBlackboard = {
  at: [0, 1.799, 3.965],
  w: 3.4,
  h: 1.2,
  pixels: [1360, 480],
  ground: '#2c4540',
  dust: 'rgba(255, 243, 212, 0.05)',
  smears: [[90, 80, 300, 60], [620, 330, 420, 70], [980, 60, 260, 90]],
  ink: '#fff3d4',
  title: 'bold 64px Georgia',
  font: '40px Georgia',
  lines: [[92, 'How far is the bell?'], [192, '1.  Pull the rope. Watch from far off.'], [268, '2.  Count from the end of its swing.'], [344, '3.  Hear it? One second is 340 metres.'], [432, 'Check with your binoculars.']],
  left: 60,
  glow: 0.28,
  chalk: 6,
  // A bell, the sound going out and somebody listening on a hill.
  bell: [[870, 236], [886, 226], [896, 160], [930, 134], [964, 160], [974, 226], [990, 236], [870, 236]],
  clapper: [930, 250, 11],
  waves: [60, 110, 160, 210],
  spread: 0.55,
  waveColour: '#8ec7da',
  hill: [[1130, 360], [1190, 318], [1250, 300], [1320, 312]],
  hillColour: '#a7cf9a',
  person: { head: [1250, 206, 17], lines: [[[1250, 224], [1250, 268]], [[1250, 268], [1234, 300]], [[1250, 268], [1268, 300]], [[1250, 238], [1228, 214]], [[1250, 238], [1274, 252]]] },
  personColour: '#ffd27a',
} as const
