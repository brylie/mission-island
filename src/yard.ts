import type { Tea } from './garden-guest.ts'
import { sails, validBook, type PetalBook } from './sailbloom.ts'
import { patioStock, yard as y, yardStock } from './assets/geometry/yard.ts'
import { plotCentre, type Plot } from './garden-sites.ts'
import type { GreenLife } from './green-life.ts'
import type { Point } from './world.ts'
import { distance } from './world.ts'

const half = 0.5
const pair = 2
const right = Math.PI * half
export type PieceKey = typeof yardStock[number]['id']
export type Furnishing = typeof yardStock[number] | typeof patioShelf[number]
export interface Arrangement { col: number, row: number, turn: number, colour: number }
export interface Decision { id: PieceKey, version: number, at: Arrangement | null }
interface Belonging extends Decision { by: number, packed?: Arrangement }
interface Storage {
  pieces: Belonging[]
}
export interface Patio extends Storage {
  painted?: true
  lampDay?: number
}
export interface Garden extends Storage {
  flowers?: PetalBook
  visit?: Tea
  patch?: { bloom: number, colour: number, seat: number, when: number }
}
export const catalogue = (id: unknown) => yardStock.find((s) => s.id === id)
export const patioShelf = patioStock.map((piece) => ({ ...catalogue(piece.id)!, ...piece }))
export const shelfFor = (plot: Plot) => plot.home === undefined ? yardStock : patioShelf
export const storage = (life: GreenLife | undefined, home?: number) => home === undefined ? life?.garden : life?.rooms?.[home]?.patio
export const flatWeave = (id: PieceKey) => id === 'runner' || id === 'looms'
export const sits = (id: PieceKey) => id === 'rail' || id === 'blue' || id === 'gold'
export const belonging = (garden: Storage | undefined, id: PieceKey) => garden?.pieces.find((s) => s.id === id)
export const yardCentre = plotCentre(y)

export function atGarden(p: Point) {
  return distance(p, y.invitation) <= y.front || (Math.abs(p.x - yardCentre.x) < y.columns * y.unit * half + y.border
    && Math.abs(p.z - yardCentre.z) < y.rows * y.unit * half + y.border)
}

export function available(life: GreenLife | undefined, item: Furnishing, home?: number) {
  if (home !== undefined) {
    // The lawn can lend a pattern for free while Kit charges for a personal copy.
    const piece = patioShelf.find((p) => p.id === item.id)
    return !!piece && (!piece.price || !!belonging(storage(life, home), item.id))
  }
  if (item.id === 'house') return life?.lantern?.passenger === 'home'
  if (item.id === 'model') return life?.penny?.print !== undefined
  return !item.price || !!belonging(life?.garden, item.id)
}

export function span(item: Furnishing, turn: number) {
  const [cols, rows] = item.span
  return turn % pair ? { cols: rows, rows: cols } : { cols, rows }
}

export function layout(item: Furnishing, at: Arrangement, plot: Plot = y) {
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
    home: plot.home,
    paint: y.colours[colour],
    heading: turn * right,
    x: plot.west + plot.unit * (col + cols * half),
    z: plot.south + plot.unit * (row + rows * half),
  }
}

export type Design = ReturnType<typeof layout>

export function arrangements(garden?: Storage, plot: Plot = y) {
  return garden?.pieces.flatMap(({ id, at }) => at ? [layout(catalogue(id)!, at, plot)] : []) ?? []
}

export function snap(item: Furnishing, point: Point, style?: Pick<Arrangement, 'turn' | 'colour'>, plot: Plot = y): Arrangement {
  const turn = style?.turn ?? 0
  const { cols, rows } = span(item, turn)
  const col = Math.round((point.x - plot.west) / plot.unit - cols * half)
  const row = Math.round((point.z - plot.south) / plot.unit - rows * half)
  return {
    col: Math.max(0, Math.min(col, plot.columns - cols)),
    row: Math.max(0, Math.min(row, plot.rows - rows)),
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

export function readDecision(raw: unknown, plot: Plot = y): Decision | undefined {
  if (!record(raw)) return
  const item = shelfFor(plot).find((s) => s.id === raw.id)
  const { version, at } = raw
  if (!item || typeof version !== 'number' || !index(version, Number.MAX_SAFE_INTEGER)) return
  if (at === null) return { id: item.id, version, at }
  if (!record(at)) return
  const { col, row, turn, colour } = at
  if (typeof turn !== 'number' || typeof colour !== 'number' || !index(turn, y.turns) || !index(colour, y.colours.length)) return
  const { cols, rows } = span(item, turn)
  if (typeof col !== 'number' || typeof row !== 'number' || !index(col, plot.columns - cols + 1) || !index(row, plot.rows - rows + 1)) return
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
  return record(raw) && stitched(raw, now) && validBook(raw.flowers, now) && validStorage(raw, y)
}

export function validStorage(raw: unknown, plot: Plot): raw is Storage {
  if (!record(raw) || !Array.isArray(raw.pieces) || raw.pieces.length > shelfFor(plot).length) return false
  const seen = new Set<string>()
  const placed: Design[] = []
  for (const piece of raw.pieces as unknown[]) {
    const change = readDecision(piece, plot)
    if (!change || !change.version || seen.has(change.id) || !record(piece) || !index(piece.by, pair)) return false
    if (plot.home !== undefined && piece.by !== plot.home) return false
    if (piece.packed !== undefined && (change.at || !readDecision({ ...change, at: piece.packed }, plot)?.at)) return false
    seen.add(change.id)
    if (change.at) {
      const part = layout(catalogue(change.id)!, change.at, plot)
      if (!fits(part, placed)) return false
      placed.push(part)
    }
  }
  return true
}
