import { mill } from './assets/geometry/old-mill.ts'
import { smoothstep } from './math/smoothstep.ts'
import type { Point } from './world.ts'
import { lanternWater as site } from './assets/geometry/lantern-site.ts'
import { waterLevel } from './worlds/starter/layout/terrain.ts'

const half = 0.5
const across = 2
const fullTurn = Math.PI * across
const { deck, crossing, hall, labyrinth: walk } = site
const porch = { ...mill.deck, x: hall.x, z: hall.z - (hall.d + mill.deck.d) * half }
const forecourt = { ...hall, z: hall.z - site.apron * half, d: hall.d + site.apron }
const halfWidth = walk.gap * half
// Even at a lobe's maximum displacement, poolRadius >= r * (1 - curve).
const reach = site.blend / (1 - site.curve)
export const bankBounds = {
  west: site.x - site.west * reach,
  east: site.x + site.west * reach,
  south: site.z - site.north * reach,
  north: Math.max(crossing.z + crossing.d * half + site.ramp, site.z + site.north * reach),
}
export const walkRadius = walk.inside + (walk.turns - 1) * walk.gap
type Box = Point & { w: number, d: number }
const rim = (point: Point, box: Box) => Math.max(Math.abs(point.x - box.x) - box.w * half, Math.abs(point.z - box.z) - box.d * half)
export const onLanding = (at: Point) => rim(at, deck) <= 0
export const overRace = (at: Point) => rim(at, crossing) <= 0
export const poolDeck = (at: Point) => onLanding(at) ? deck.y : overRace(at) ? crossing.y : undefined

// East has a longer wading shelf. The displacement vanishes at the two
// stream crossings, leaving the baked creek on its old centreline.
export function poolRadius(at: Point) {
  const x = (at.x - site.x) / site.west, z = (at.z - site.z) / site.north
  return Math.hypot(x, z) + site.curve * Math.sin(z * site.lobes) * x
}

export function inPool(at: Point) {
  return at.x >= bankBounds.west && at.x <= bankBounds.east && at.z >= bankBounds.south && at.z <= bankBounds.north && poolRadius(at) < site.rim
}

export function waterAt(at: Point) {
  return inPool(at) ? site.level : waterLevel
}

export function clearing(at: Point, gap = 0) {
  return rim(at, forecourt) < site.margins.hall + gap || rim(at, crossing) < gap
    || rim(at, site.lowerWalk) < gap || rim(at, site.workingBank) < gap || rim(at, deck) < gap || Math.hypot(at.x - walk.x, at.z - walk.z) < walkRadius + walk.edge + gap
    || poolRadius(at) < site.margins.pond
}

// A tiny spatial index covers only the five turns. The same line supplies
// the visible gravel, clearance for the grass and the sound beneath a boot.
const cells = new Map<number, Map<number, Point[]>>()
const cellSize = walk.walk
for (const point of walkLine()) {
  const x = Math.floor(point.x / cellSize), z = Math.floor(point.z / cellSize)
  const column = cells.get(x) ?? new Map<number, Point[]>()
  const points = column.get(z) ?? []
  points.push(point)
  column.set(z, points)
  cells.set(x, column)
}

export function onCircle(at: Point, margin = 0) {
  if (Math.abs(at.x - walk.x) > walkRadius + walk.edge + cellSize || Math.abs(at.z - walk.z) > walkRadius + walk.edge + cellSize) return false
  const x = Math.floor(at.x / cellSize), z = Math.floor(at.z / cellSize)
  for (let i = x - 1; i <= x + 1; i++) {
    const column = cells.get(i)
    for (let j = z - 1; j <= z + 1; j++) {
      if (column?.get(j)?.some((p) => Math.hypot(p.x - at.x, p.z - at.z) <= walk.walk * half + margin)) return true
    }
  }
  return false
}

const boardTop = hall.y + mill.heights.threshold
export const hallBoards = [{ ...hall, y: boardTop }, { ...porch, y: boardTop }]
export function millDeck(at: Point) {
  if (Math.abs(at.x - hall.x) <= hall.w * half && (rim(at, hall) <= 0 || rim(at, porch) <= 0)) return boardTop
}

export function millFloor(at: Point) {
  return millDeck(at) !== undefined || onLanding(at) || overRace(at)
}

function bankHeight(point: Point, original: number) {
  const r = poolRadius(point)
  if (r >= site.blend) return original
  const side = (point.x - site.x) / site.west
  const shelf = site.toe - Math.max(0, side) * site.eastShelf
  const cove = smoothstep((r - shelf) / (site.rim - shelf))
  const inlet = smoothstep(Math.abs(side) / site.opening)
  const lip = site.rise * inlet - site.channel * (1 - inlet)
  const bank = site.level - site.depth + cove * (site.depth + lip)
  const t = smoothstep((r - site.rim) / (site.blend - site.rim))
  if (t <= 0) return bank
  const cut = site.cut
  const along = point.z - site.z
  const shoulder = Math.sin(along * cut.turn + side) * cut.bulge
  const groove = Math.cos(along * cut.rill + shoulder + side * cut.bed)
  const stratum = Math.sin((original - site.level) * cut.bed + along * cut.twist)
  const joints = shoulder - cut.notch * groove * groove + cut.ledge * stratum
  const relief = smoothstep((original - bank) / cut.fade) * smoothstep(Math.abs(side) / cut.reach)
  return bank + (original - bank) * t * (1 + joints * (1 - t) * relief)
}

// Fit only the bank, both bridge abutments and the old threshing floor.
// Keep the original bed below the crossing and the surrounding catchment.
export function waterworks(at: Point, original: number) {
  if (at.x < hall.x - hall.w * half - site.grading || at.x > bankBounds.east || at.z < bankBounds.south || at.z > bankBounds.north) return original
  const level = rim(at, forecourt)
  if (level < site.grading) {
    const grade = hall.y + (original - hall.y) * smoothstep((level - site.verge) / (site.grading - site.verge))
    // Shallow runnels beside the foundations drain the flat apron to the south.
    const { from, to, side, radius, fade, drop } = site.gutters
    const width = smoothstep(1 - Math.abs(Math.abs(at.x - hall.x) - side) / radius)
    return grade - drop * width * smoothstep((from - at.z) / (from - to)) * smoothstep((at.z - to) / fade)
  }
  if (at.x < bankBounds.west) return original
  const bed = bankHeight(at, original)
  const approach = Math.abs(Math.abs(at.x - crossing.x) - crossing.w * half)
  const end = Math.max(approach, Math.abs(at.z - crossing.z) - crossing.d * half)
  if (end < site.ramp) return crossing.y - site.sill + (bed - crossing.y + site.sill) * smoothstep(end / site.ramp)
  const landing = Math.abs(at.z - deck.z + deck.d * half)
  const toe = Math.max(landing, Math.abs(at.x - deck.x) - deck.w * half)
  const sill = deck.y - site.sill
  const shoulder = Math.max(0, rim(at, deck))
  const levelAtFoot = toe < site.ramp ? sill + (bed - sill) * smoothstep(toe / site.ramp) : bed
  const foot = levelAtFoot <= sill ? levelAtFoot : sill + (levelAtFoot - sill) * smoothstep(shoulder / site.ramp)
  // The toe of the deck ramp overlaps the spillway. Cut the notch last.
  const { from, to, radius, fade } = site.overflow
  const notch = smoothstep(1 - Math.abs(at.x - site.x) / radius)
    * smoothstep((from - at.z) / fade) * smoothstep((at.z - to) / fade)
  return foot - notch * Math.max(0, foot - site.level + site.channel)
}

// The gap between arcs has a fixed physical width. A tangent half-circle
// joins adjacent arcs at alternating sides, keeping the way in unbranched.
export function walkLine() {
  const steps: Point[] = []
  function put(x: number, z: number) {
    const p = { x: walk.x + x, z: walk.z + z }
    const last = steps[steps.length - 1]
    if (last) {
      const dx = p.x - last.x, dz = p.z - last.z
      const count = Math.ceil(Math.hypot(dx, dz) / walk.step)
      for (let j = 1; j < count; j++) steps.push({ x: last.x + dx * j / count, z: last.z + dz * j / count })
    }
    steps.push(p)
  }
  for (let turn = 0; turn < walk.turns; turn++) {
    const radius = walkRadius - turn * walk.gap
    const limit = Math.asin(walk.mouth / radius)
    const length = fullTurn - across * limit
    const count = Math.ceil(radius * length / walk.step)
    const side = turn % across === 0 ? 1 : -1
    if (turn === 0) {
      const root = -radius * Math.cos(limit)
      put(walk.mouth - halfWidth, -radius - walk.edge)
      for (let j = 0; j < walk.arcSteps; j++) {
        const angle = j * Math.PI * half / walk.arcSteps
        put(walk.mouth - halfWidth * Math.cos(angle), root - halfWidth * (1 - Math.sin(angle)))
      }
    }
    for (let i = 0; i <= count; i++) {
      const angle = limit + length * i / count
      put(side * radius * Math.sin(angle), -radius * Math.cos(angle))
    }
    const here = Math.sqrt(radius ** across - walk.mouth ** across)
    if (turn === walk.turns - 1) {
      put(-side * halfWidth, -radius * half)
      put(0, 0)
      break
    }
    const next = Math.sqrt((radius - walk.gap) ** across - walk.mouth ** across)
    const dy = (here - next) * half
    for (let j = 1; j < walk.arcSteps; j++) {
      const theta = Math.PI * j / walk.arcSteps
      put(-side * (walk.mouth - halfWidth * Math.sin(theta)), -here + dy * (1 - Math.cos(theta)))
    }
  }
  return steps
}
