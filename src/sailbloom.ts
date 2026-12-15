import { seededRandom } from './seeded-random.ts'
import { calendarRate } from './weather.ts'

const tints = ['Copper', 'Indigo', 'Honey']
const cuts = ['fan', 'star']
const lights = ['Sun', 'Dusk']
const half = 0.5
const seedStep = 61771
const pickStep = 2011
const offset = 37
const opening = 32
const pair = 2
const copperFan = 0
const indigoDusk = 10
const honeyStar = 5
const copperDusk = 6
const first = [copperFan, indigoDusk, honeyStar, copperDusk]
const count = tints.length * cuts.length * lights.length
export const sails = Array.from({ length: count }, (_, id) => {
  const tint = id % tints.length
  const cut = Math.floor(id / tints.length) % cuts.length
  const light = Math.floor(id / (tints.length * cuts.length))
  const name = tints[tint] + ' ' + lights[light].toLowerCase() + ' ' + cuts[cut]
  return { id, tint, cut, light, name }
})
export interface PetalBook {
  page: number
  left: number
  right: number
  byLeft?: number
  byRight?: number
  kept: number[]
  show: number
  bud?: { start: number, end: number, id: number }
}
export type PetalMove = { page: number, action: 'left' | 'right' | 'show' | 'grow', id: number }
export const newBook = (): PetalBook => ({ page: 0, left: first[0], right: first[1], kept: [...first], show: first[0] })
const natural = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n < Number.MAX_SAFE_INTEGER
const isSail = (n: unknown): n is number => natural(n) && n < count
const slot = (n: unknown) => n === undefined || (natural(n) && n < pair)
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
export function readPetals(raw: unknown): PetalMove | undefined {
  if (!record(raw)) return
  const { page, id, action } = raw
  if (!natural(page) || !isSail(id)) return
  if (action === 'left' || action === 'right' || action === 'show' || action === 'grow') return { page, action, id }
}

export function validBook(book: unknown, now: number) {
  if (book === undefined) return true
  if (!record(book) || !natural(book.page) || !slot(book.byLeft) || !slot(book.byRight)) return false
  const { kept, bud } = book
  if (!Array.isArray(kept) || kept.length > count || !kept.every(isSail) || new Set(kept).size !== kept.length) return false
  if (![...first, book.left, book.right, book.show].every((id) => isSail(id) && kept.includes(id))) return false
  if (bud === undefined) return true
  return record(bud) && isSail(bud.id) && typeof bud.start === 'number' && typeof bud.end === 'number'
    && bud.start >= 0 && bud.start <= now && bud.end > bud.start && bud.end <= bud.start + opening
}

// An island game of paper sails. The two sides contribute a colour and a silhouette;
// which side lends its hours to the new flower is a surprise.
export function dream(book: PetalBook, start: number) {
  const left = sails[book.left], right = sails[book.right]
  const draw = seededRandom(Math.floor(start * offset) + book.page * seedStep + left.id * pickStep + right.id)
  const [ink, fold] = draw() < half ? [left, right] : [right, left]
  const light = (draw() < half ? left : right).light
  return sails.find((s) => s.tint === ink.tint && s.cut === fold.cut && s.light === light)!
}

export function openingAt(book: PetalBook | undefined, now: number) {
  const bud = book?.bud
  return bud ? Math.min(1, Math.max(0, (now - bud.start) / (bud.end - bud.start))) : 1
}

export function choose(book: PetalBook, move: PetalMove, crew: number, now: number, minutes?: number) {
  const { action, id, page } = move
  if (book.bud || book.page !== page || !book.kept.includes(id)) return false
  if (action === 'grow') {
    if (book.left === book.right) return false
    book.bud = { start: now, end: now + opening * calendarRate(minutes), id: dream(book, now).id }
  }
  else if (action === 'show') {
    book.show = id
  }
  else {
    book[action] = id
    if (action === 'left') book.byLeft = crew
    else book.byRight = crew
  }
  book.page++
  return true
}

export function openSail(book: PetalBook, now: number) {
  if (!book.bud || now < book.bud.end) return false
  book.show = book.bud.id
  if (!book.kept.includes(book.show)) book.kept.push(book.show)
  delete book.bud
  book.page++
  return true
}
