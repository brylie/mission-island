import { homeware } from './assets/geometry/yard-ware.ts'
import { greenModel } from './assets/geometry/green-life.ts'
import { patios, rooms } from './garden-sites.ts'
import { hanging } from './assets/geometry/mill-hanging.ts'
import { lanternWater } from './assets/geometry/lantern-site.ts'
import { bench } from './mill-hall.ts'
import { roomAt, roomSeats } from './walk-in-rooms.ts'
import type { Snapshot, Player } from './protocol.ts'
import { distance, type Point } from './world.ts'
import { arrangements, atGarden, flatWeave, sits, type Design, type Garden } from './yard.ts'

const { seat } = homeware
const { pad } = hanging
const near = 1.22
const back = -0.07
const sideways = 0.81
const toe = 0.58
const knee = 0.31
const cushion = 0.044
export const cushionTop = seat.cap + cushion
const half = 0.5
const spare = 0.203
const order = ['rail', 'blue', 'gold']
const pair = 2
const patioReach = 5
const hall = pad.places.map(([x, , shift], id) => ({
  id,
  x: bench.x + x,
  z: bench.z + shift,
  heading: 0,
  top: lanternWater.hall.y + bench.h + pad.foam,
}))

export type Cushion = typeof hall[number]

// Keep the mill and lawn numbers, including Wren's saved choice. The
// two cottages can each have the same chair out at the same time.
const patioFirst = hall.length + order.length * pair
const settleFirst = patioFirst + patios.length

function cottageSeats(state: Snapshot, home: number) {
  const { settle, floor } = rooms[home]
  const { seat, apron, pads } = greenModel.bench
  const room = state.greenLife?.rooms?.[home]
  const top = floor.h + seat + apron * half + (room?.owned.includes('seat') ? pads : 0)
  const places = [-1, 1].map((side, index) => ({
    id: settleFirst + home * pair + index,
    x: settle.x + side * settle.w * half * half,
    z: settle.z,
    heading: 0,
    top,
  }))
  return [...places, ...placesOn(arrangements(room?.patio, patios[home]))]
}
export function ahead(p: Cushion, along: number): Point {
  return { x: p.x + Math.sin(p.heading) * along, z: p.z + Math.cos(p.heading) * along }
}

export function stitchFor(patch: Garden['patch'], id: string) {
  if (!patch) return
  const offset = patch.seat - hall.length
  if (order[Math.floor(offset / pair)] !== id) return
  const side = id === 'rail' ? (offset % pair ? 1 : -1) : 0
  return { side, bloom: patch.bloom }
}

export function lawnSeats(garden?: Garden) {
  return placesOn(arrangements(garden))
}

export function leavesKneeRoom(designs: readonly Design[]) {
  const count = designs.reduce((n, d) => n + (d.id === 'rail' ? pair : Number(sits(d.id))), 0)
  return placesOn(designs).length === count
}

function placesOn(designs: readonly Design[]) {
  return designs.filter((d) => sits(d.id)).flatMap(({ x, z, heading, id, home }) =>
    (id === 'rail' ? [-seat.pair, seat.pair] : [0]).map((side, index) => ({
      id: home === undefined ? hall.length + order.indexOf(id) * pair + index : patioFirst + home,
      x: x + side * Math.cos(heading),
      z: z - side * Math.sin(heading),
      heading,
      top: cushionTop,
    }))).filter((place) => !designs.some((d) => !ownsSeat(d, place) && coversSeat(d, place)))
}

function ownsSeat(d: Design, place: Cushion) {
  if (d.home !== undefined) return sits(d.id) && place.id === patioFirst + d.home
  return order[Math.floor((place.id - hall.length) / pair)] === d.id
}

function under(p: Point, d: Design) {
  return Math.abs(p.x - d.x) < d.w * half + spare && Math.abs(p.z - d.z) < d.d * half + spare
}

export function coversSeat(d: Design, place: Cushion) {
  return !flatWeave(d.id) && (under(place, d) || under(ahead(place, knee), d) || under(ahead(place, toe), d))
}

export const seatName = (id: number) => roomSeats.some((p) => p.id === id) ? 'Chair' : 'Cushion'
export const listeningAtMill = (p?: Player) => p?.sitting !== undefined && !!hall[p.sitting]

export function cushionFor(state: Snapshot, id?: number) {
  if (id === undefined) return
  const chair = roomSeats.find((p) => p.id === id)
  if (chair) return chair
  if (id < patioFirst) return hall[id] ?? lawnSeats(state.greenLife?.garden).find((p) => p.id === id)
  const home = id < settleFirst ? id - patioFirst : Math.floor((id - settleFirst) / pair)
  if (patios[home]) return cottageSeats(state, home).find((p) => p.id === id)
}

const taken = (state: Snapshot, seat: Cushion) => state.players.some((other) => other.sitting === seat.id)

// A dining chair can be pulled out from any side. Two people can take the
// chairs at one table without either of them moving first.
function chairs(state: Snapshot, player: Player) {
  return roomSeats.filter((p) => distance(p, player) <= near && !taken(state, p))
    .sort((a, b) => distance(a, player) - distance(b, player))
}

// Approach a chair from the side or front. The musicians sit beyond
// the mill bench, so the two listeners step in from the door side.
export function withinReach(state: Snapshot, player: Player) {
  if (roomAt(player)) return chairs(state, player)
  const mill = distance(player, bench) < bench.w
  const seats = mill ? hall : atGarden(player) ? lawnSeats(state.greenLife?.garden) : []
  if (!mill) for (const { home, front } of patios) {
    if (distance(player, front) < patioReach) seats.push(...cottageSeats(state, home))
  }
  const guest = mill ? undefined : state.greenLife?.garden?.visit?.seat
  return seats.filter((p) => {
    if (p.id === guest) return false
    if (distance(p, player) > near || taken(state, p)) return false
    const x = player.x - p.x, z = player.z - p.z
    const along = x * Math.sin(p.heading) + z * Math.cos(p.heading)
    const across = x * Math.cos(p.heading) - z * Math.sin(p.heading)
    return Math.abs(across) < sideways && (mill ? -along : along) >= back
  }).sort((a, b) => distance(a, player) - distance(b, player))
}
