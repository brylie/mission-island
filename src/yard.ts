import type { Tea } from './garden-guest.ts'
import { sails, validBook, type PetalBook } from './sailbloom.ts'
import { yard as y, yardStock } from './assets/geometry/yard.ts'
import type { GreenLife } from './green-life.ts'
import type { Point } from './world.ts'
import { distance } from './world.ts'

const half = 0.5
const pair = 2
const right = Math.PI * half
export type Furnishing = typeof yardStock[number]
export type PieceKey = Furnishing['id']
export interface Arrangement { col: number, row: number, turn: number, colour: number }
export interface Decision { id: PieceKey, version: number, at: Arrangement | null }
export interface Belonging extends Decision { by: number, packed?: Arrangement }
export interface Garden {
  pieces: Belonging[]
  flowers?: PetalBook
  visit?: Tea
  patch?: { bloom: number, colour: number, seat: number, when: number }
}
export const catalogue = (id: unknown) => yardStock.find((s) => s.id === id)
export const flatWeave = (id: PieceKey) => id === 'runner' || id === 'looms'
export const sits = (id: PieceKey) => id === 'rail' || id === 'blue' || id === 'gold'
export const belonging = (garden: Garden | undefined, id: PieceKey) => garden?.pieces.find((s) => s.id === id)
export const yardCentre = { x: y.west + y.columns * y.unit * half, z: y.south + y.rows * y.unit * half }

export function atGarden(p: Point) {
  return distance(p, y.invitation) <= y.front || (Math.abs(p.x - yardCentre.x) < y.columns * y.unit * half + y.border
    && Math.abs(p.z - yardCentre.z) < y.rows * y.unit * half + y.border)
}

export function available(life: GreenLife | undefined, item: Furnishing) {
  if (item.id === 'house') return life?.lantern?.passenger === 'home'
  if (item.id === 'model') return life?.penny?.print !== undefined
  return !item.price || !!belonging(life?.garden, item.id)
}

export function span(item: Furnishing, turn: number) {
  const [cols, rows] = item.span
  return turn % pair ? { cols: rows, rows: cols } : { cols, rows }
}

export function layout(item: Furnishing, at: Arrangement) {
  const { col, row, turn, colour } = at
  const { cols, rows } = span(item, turn)
  const [width, h, depth] = item.size
  const [w, d] = turn % pair ? [depth, width] : [width, depth]
  return {
    ...at,
    cols,
    rows,
    w,
    h,
    d,
    id: item.id,
    paint: y.colours[colour],
    heading: turn * right,
    x: y.west + y.unit * (col + cols * half),
    z: y.south + y.unit * (row + rows * half),
  }
}

export type Design = ReturnType<typeof layout>

export function arrangements(garden?: Garden) {
  return garden?.pieces.flatMap(({ id, at }) => at ? [layout(catalogue(id)!, at)] : []) ?? []
}

export function snap(item: Furnishing, point: Point, style?: Pick<Arrangement, 'turn' | 'colour'>): Arrangement {
  const turn = style?.turn ?? 0
  const { cols, rows } = span(item, turn)
  const col = Math.round((point.x - y.west) / y.unit - cols * half)
  const row = Math.round((point.z - y.south) / y.unit - rows * half)
  return {
    col: Math.max(0, Math.min(col, y.columns - cols)),
    row: Math.max(0, Math.min(row, y.rows - rows)),
    turn,
    colour: style?.colour ?? item.colour,
  }
}

export function fits(d: Design, others: readonly Design[]) {
  return !others.some((b) => b.id !== d.id && flatWeave(b.id) === flatWeave(d.id)
    && d.col < b.col + b.cols && b.col < d.col + d.cols && d.row < b.row + b.rows && b.row < d.row + d.rows)
}

const index = (n: unknown, limit: number) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n < limit
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export function readDecision(raw: unknown): Decision | undefined {
  if (!record(raw)) return
  const item = catalogue(raw.id)
  const { version, at } = raw
  if (!item || typeof version !== 'number' || !index(version, Number.MAX_SAFE_INTEGER)) return
  if (at === null) return { id: item.id, version, at }
  if (!record(at)) return
  const { col, row, turn, colour } = at
  if (typeof turn !== 'number' || typeof colour !== 'number' || !index(turn, y.turns) || !index(colour, y.colours.length)) return
  const { cols, rows } = span(item, turn)
  if (typeof col !== 'number' || typeof row !== 'number' || !index(col, y.columns - cols + 1) || !index(row, y.rows - rows + 1)) return
  return { id: item.id, version, at: { col, row, turn, colour } }
}

const spots = y.seats
const routes = 3

function stitched(raw: Record<string, unknown>, now: number) {
  const { visit, patch } = raw
  const chair = (v: Record<string, unknown>) => spots.some((id) => v.seat === id) && index(v.colour, y.colours.length)
  const past = (n: unknown) => typeof n === 'number' && n >= 0 && n <= now
  if (patch !== undefined && (!record(patch) || !chair(patch) || !past(patch.when) || !index(patch.bloom, sails.length))) return false
  if (visit === undefined) return true
  return raw.flowers !== undefined && record(visit) && chair(visit) && past(visit.start) && index(visit.way, routes)
    && (visit.bloom === undefined || index(visit.bloom, sails.length))
}

export function validGarden(raw: unknown, now = Number.MAX_SAFE_INTEGER) {
  if (raw === undefined) return true
  if (!record(raw) || !stitched(raw, now) || !validBook(raw.flowers, now) || !Array.isArray(raw.pieces) || raw.pieces.length > yardStock.length) return false
  const seen = new Set<string>()
  const placed: Design[] = []
  for (const piece of raw.pieces as unknown[]) {
    const change = readDecision(piece)
    if (!change || !change.version || seen.has(change.id) || !record(piece) || !index(piece.by, pair)) return false
    if (piece.packed !== undefined && (change.at || !readDecision({ ...change, at: piece.packed })?.at)) return false
    seen.add(change.id)
    if (change.at) {
      const part = layout(catalogue(change.id)!, change.at)
      if (!fits(part, placed)) return false
      placed.push(part)
    }
  }
  return true
}
