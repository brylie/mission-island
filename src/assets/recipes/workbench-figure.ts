// Where the Landscape Workbench first stands a figure, measured from the middle of
// the tea room floor: a step in front of the counter. Facings are compass degrees.
export const figurePlacement = {
  start: { x: -2, z: 1.2 },
  turn: { min: 0, max: 359, step: 1 },
  // Looking at the figure, close enough to stay inside a room. The sides are angles from its
  // face, best first: in front and to one side, then beside it, then behind.
  look: { height: 1, sides: [0.6, 1.57, 2.54], beta: 1.2, radius: 2.2 },
  // Metres from the middle of a chair to somebody who has just stood up behind it.
  behindChair: 0.55,
  // Positions are kept to the centimetre.
  decimals: 2,
  rooms: { tea: { name: 'Tide Tea', short: 'Tea' }, school: { name: 'Seabrook School', short: 'School' } },
} as const
