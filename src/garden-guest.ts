import { teaDrive } from './worlds/starter/residents/wren-route.ts'
import { yard } from './assets/geometry/yard.ts'
import type { Leg, ResidentWorld } from './residents/definition.ts'
import { ahead, coversSeat, lawnSeats, type Cushion } from './sitting.ts'
import { calendarRate, dawnsBetween } from './weather.ts'
import { distance, type Point } from './world.ts'
import { arrangements, flatWeave, type Design, type Garden } from './yard.ts'

const space = 0.6
const turn = 0.77
const pace = 1.45
const stay = 36
const room = 0.228
const half = 0.5
const reach = 5.2
const edge = yard.west + yard.columns * yard.unit + space
const porch = yard.south - space

export interface Tea {
  // A line through the beds is a choice of one of three approaches.
  start: number
  seat: number
  way: number
  colour: number
  bloom?: number
}

function through(p: Design, a: Point, b: Point) {
  if (flatWeave(p.id)) return false
  const dx = Math.max(0, p.x - Math.max(a.x, b.x), Math.min(a.x, b.x) - p.x)
  const dz = Math.max(0, p.z - Math.max(a.z, b.z), Math.min(a.z, b.z) - p.z)
  return dx < p.w * half + room && dz < p.d * half + room
}

function paths(place: Cushion) {
  const feet = ahead(place, turn)
  const walk = { x: edge, z: porch }
  const corner = { x: edge, z: feet.z }
  const top = yard.south + yard.rows * yard.unit + space
  return [
    [walk, corner, feet],
    [walk, { x: feet.x, z: porch }, feet],
    [walk, { x: edge, z: top }, { x: feet.x, z: top }, feet],
  ]
}

export function alongPath(path: Point[], d: Design) {
  return path.some((b, i) => through(d, path[Math.max(0, i - 1)], b))
}

export function teaInvitation(garden: Garden, now: number, busy: (seat: Cushion, path: Point[]) => boolean) {
  const pieces = arrangements(garden)
  const barrel = pieces.find((p) => p.id === 'petals')
  if (!barrel || garden.flowers?.bud || !garden.flowers) return
  const candidates = lawnSeats(garden).filter((seat) => distance(seat, barrel) < reach)
    .sort((a, b) => distance(a, barrel) - distance(b, barrel))
  for (const seat of candidates) {
    const piece = pieces.find((d) => coversSeat(d, seat))
    if (!piece) continue
    for (const [way, path] of paths(seat).entries()) {
      if (pieces.some((d) => alongPath(path, d)) || busy(seat, path)) continue
      return { seat: seat.id, way, start: now, colour: piece.colour } as Tea
    }
  }
}

export function teaRoute(state: ResidentWorld, driveway: readonly Leg[]) {
  const garden = state.greenLife?.garden
  const tea = garden?.visit
  if (!tea || dawnsBetween(tea.start, state.islandTime)) return
  const place = lawnSeats(garden).find((s) => s.id === tea.seat)
  if (!place) return
  const path = paths(place)[tea.way]
  if (!path) return
  const route: Leg[] = [...driveway, ...path.map((point) => ({ point })), { point: ahead(place, room) }]
  const length = route.reduce((n, leg, i) => i ? n + distance(route[i - 1].point, leg.point) : n, 0)
  const elapsed = (state.islandTime - tea.start) / calendarRate(state.dayMinutes)
  const out = length / pace
  if (elapsed < 0 || elapsed > out + stay + out) return
  const pause = elapsed >= out && elapsed < out + stay
  const coming = elapsed < out
  const metres = pace * (coming ? elapsed : elapsed - out - stay)
  return { tea, place, path, pause, route, coming, metres }
}

export function visitingSeat(state: ResidentWorld) {
  const guest = teaRoute(state, teaDrive)
  return guest?.pause ? guest.place : undefined
}
