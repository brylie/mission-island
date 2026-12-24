import type { Garden } from '../../yard'

export const table: Garden = {
  pieces: [
    { id: 'rail', at: { col: 4, row: 10, turn: 2, colour: 0 }, version: 1, by: 0 },
    { id: 'runner', at: { col: 3, row: 7, turn: 0, colour: 4 }, version: 1, by: 1 },
    { id: 'glow', at: { col: 8, row: 10, turn: 0, colour: 4 }, version: 1, by: 1 },
    { id: 'petals', at: { col: 1, row: 9, turn: 0, colour: 1 }, version: 1, by: 0 },
    { id: 'blue', at: { col: 2, row: 5, turn: 1, colour: 0 }, version: 1, by: 1 },
    { id: 'wind', at: { col: 9, row: 11, turn: 2, colour: 1 }, version: 1, by: 0 },
  ],
}

export const patioPreview: Garden = {
  pieces: [
    { id: 'blue', at: { col: 0, row: 0, turn: 0, colour: 0 }, version: 1, by: 0 },
    { id: 'glow', at: { col: 2, row: 0, turn: 0, colour: 4 }, version: 1, by: 0 },
    { id: 'petals', at: { col: 6, row: 1, turn: 0, colour: 1 }, version: 1, by: 0 },
  ],
}
