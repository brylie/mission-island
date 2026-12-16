import board from '../worlds/starter/storylines/board.json' with { type: 'json' }
import type { StoryOrder } from './model.ts'

// These are the persistent order ids. Cargo, quantities and destinations
// belong to the game. A file can only change a name and a payment.
const ids = ['farm-supplies', 'beach-gear', 'market-fish', 'market-carrots'] as const
const maxTitle = 64
const maxCoins = 100
const orderFields = 3
const fileFields = 2

export function validBoard(value: unknown): value is StoryOrder[] {
  return Array.isArray(value) && value.length === ids.length && ids.every((id, i) => {
    const row = value[i] as StoryOrder
    return row && typeof row === 'object' && Object.keys(row).length === orderFields && row.id === id
      && typeof row.title === 'string' && row.title.trim() && row.title.length <= maxTitle && !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(row.title)
      && Number.isInteger(row.coins) && row.coins >= 0 && row.coins <= maxCoins
  })
}

export function readBoard(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Object.keys(raw).length !== fileFields || !('version' in raw) || raw.version !== 1
    || !('board' in raw) || !validBoard(raw.board)) throw new Error('Invalid board file.')
  return raw.board
}

export const boardFile = { 'board.json': board }
export const installedBoard = readBoard(board)

export function boardCopy(rows: StoryOrder[], id: typeof ids[number]) {
  const { title, coins } = rows[ids.indexOf(id)]
  return { title, coins }
}
