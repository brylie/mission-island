import { meadow as m } from '../assets/geometry/pasture.ts'
import { daySeconds } from '../weather.ts'
import { offset, type Point, type Pose } from '../world.ts'

// Two three-bit grass ages per printable character. No per-blade network
// stream. Growth runs on the calendar, mouths run on movement time.
const stages = 8
const perPair = 2
const paired = stages * stages
const first = 48
const cells = m.rows * m.columns
const perDay = 87
const reach = 0.637
const radius = 0.503
const half = 0.5
const halfCell = m.step * half
export const restHeight = 0.19
const next = (value: number, elapsed: number) => Math.min(stages - 1, value + elapsed)
const pair = (a: number, b: number) => String.fromCharCode(first + a * stages + b)
const full = pair(stages - 1, stages - 1).repeat(cells * half)
const date = (seconds: number) => Math.floor(seconds * perDay / daySeconds)
export const firstTurf = (seconds: number) => ({ dayStep: date(seconds), grass: full })
export type Turf = ReturnType<typeof firstTurf>

export function validTurf(turf: Partial<Turf>, now: number) {
  return typeof turf.dayStep === 'number' && Number.isInteger(turf.dayStep) && turf.dayStep >= 0 && turf.dayStep <= date(now)
    && typeof turf.grass === 'string' && turf.grass.length === cells * half
    && [...turf.grass].every((c) => c.charCodeAt(0) >= first && c.charCodeAt(0) < first + paired)
}

function age(grass: string, index: number) {
  const packed = grass.charCodeAt(Math.floor(index * half)) - first
  return index % perPair ? packed % stages : Math.floor(packed / stages)
}

export function growTurf(turf: Turf, seconds: number) {
  const delta = date(seconds) - turf.dayStep
  if (delta <= 0) return
  turf.dayStep += delta
  if (turf.grass === full) return
  if (delta >= stages - 1) turf.grass = full
  else {
    let grown = ''
    for (let i = 0; i < cells; i += perPair)
      grown += pair(next(age(turf.grass, i), delta), next(age(turf.grass, i + 1), delta))
    turf.grass = grown
  }
}

export function pastureCell(p: Point) {
  const col = Math.floor((p.x - m.x) / m.step), row = Math.floor((p.z - m.z) / m.step)
  return col < 0 || col >= m.columns || row < 0 || row >= m.rows ? -1 : row * m.columns + col
}

export function bladeHeight(grass: string, cell: number) {
  if (cell < 0) return 1
  return restHeight + (1 - restHeight) * age(grass, cell) / (stages - 1)
}

export const grazingPoint = (at: Pose, index: number) => offset(at, 0, m.flock[index].scale * reach)

export function graze(turf: Turf, mouth: Point) {
  const centre = pastureCell(mouth)
  if (centre < 0) return
  const x = centre % m.columns, z = Math.floor(centre / m.columns)
  for (let i = Math.max(0, x - 1); i <= Math.min(x + 1, m.columns - 1); i++)
    for (let j = Math.max(0, z - 1); j <= Math.min(z + 1, m.rows - 1); j++) {
      const dx = mouth.x - (m.x + i * m.step + halfCell)
      const dz = mouth.z - (m.z + j * m.step + halfCell)
      if (dx * dx + dz * dz > radius * radius) continue
      const cell = j * m.columns + i
      const id = Math.floor(cell * half)
      const a = id + id
      turf.grass = turf.grass.slice(0, id) + pair(cell === a ? 0 : age(turf.grass, a), cell === a ? age(turf.grass, a + 1) : 0) + turf.grass.slice(id + 1)
    }
}
