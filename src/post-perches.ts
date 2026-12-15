import { stationers as s } from './assets/geometry/stationers.ts'
import { coastalDetails } from './assets/geometry/coastal-architecture.ts'
import { houseRoofRise, starterHouseModel } from './assets/geometry/starter-house.ts'
import { publicBuildings, type StarterBuilding } from './worlds/starter/layout/places.ts'

const half = 0.5
const { land, book, bar, desk } = s
const { roof } = starterHouseModel

function building(name: StarterBuilding['frontage']) {
  const match = publicBuildings.find((b) => b.frontage === name)
  if (!match) throw new Error('Missing Seabrook frontage ' + name)
  return match
}

const hall = building('hall')
const school = building('school')
const market = building('market')
const tea = building('tea')
const street = hall.z - hall.d * half
const cap = roof.ridge.rise + roof.ridge.height * half
const lip = roof.fascia.rise + roof.fascia.height * half
const { roofs } = coastalDetails
const standard = { rise: houseRoofRise, eave: roof.depthOverhang }

function ridge(b: StarterBuilding, x: number, rise: number, heading: number) {
  return { x: b.x + x, y: b.h + rise + cap, z: b.z, heading }
}

function edge(b: StarterBuilding, x: number, eave: number, direction: number) {
  const z = b.z + direction * (b.d * half + eave + roof.fascia.setback)
  return { x: b.x + x, y: b.h + lip, z, heading: direction > 0 ? 0 : Math.PI }
}

function shelf(board: typeof book | typeof bar | typeof desk, heading: number, x: number = board.x, z: number = board.z) {
  return { x: hall.x + x, y: board.y, z: street + z, heading }
}

export const postSeats = {
  roof: ridge(hall, land.left, standard.rise, Math.PI),
  tea: ridge(tea, land.tea, standard.rise, -Math.PI * half),
  school: edge(school, land.school, roofs.school.eave, -1),
  market: edge(market, land.market, roofs.market.eave, 1),
  eave: edge(hall, land.left, standard.eave, -1),
  books: shelf(book, Math.PI * half),
  rail: shelf(bar, Math.PI * half),
  desk: shelf(desk, land.angle, land.x, land.z),
}

export const postSolids = [book, bar].map(({ x, z, width, depth, y }) =>
  ({ x: hall.x + x, z: street + z, w: width, d: depth, h: y }))

export type Stop = keyof typeof postSeats
export type Pad = typeof postSeats[Stop]
export const pagePull = 2.67
export const jayTag = 'post/inky'
export const gullTag = 'post/smudge'

export interface GuestBook {
  // Previous quiet inspections, most recent visit and actual memory.
  quiet: number
  returned?: number
  seen?: number
  away?: boolean
}

// A one-metre targeting tolerance works for roofs, but the desk is
// nearer than that to the wall. Pass the ray through the open hatch.
export function throughHatch(eye: { x: number, y: number, z: number }, at: { x: number, y: number, z: number }) {
  if (at.z <= street || at.y >= hall.h) return true
  if (eye.z >= street) return false
  const factor = (street - eye.z) / (at.z - eye.z)
  const x = eye.x + factor * (at.x - eye.x) - hall.x
  const y = eye.y + factor * (at.y - eye.y)
  return y >= desk.y && y < s.opening.height && Math.abs(x) < s.opening.width * half && x > s.door.x + s.door.size[0] * half
}

export function visitorLine(book?: GuestBook) {
  if (book?.seen === undefined) return
  if (book.away) return '“While you were out, Inky came to read my atlas. The jay with one white eyebrow. See that blue ribbon?”'
  return '“Did you spot Inky? One white eyebrow, and a taste for blue bookmarks.”'
}
