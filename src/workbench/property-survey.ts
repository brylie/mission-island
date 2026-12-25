import { clearances, propertySizes } from '../assets/geometry/workbench-properties.ts'
import { fold } from '../assets/geometry/sky-fold.ts'
import { lanternWater } from '../assets/geometry/lantern-site.ts'
import { gathering } from '../assets/geometry/green-life.ts'
import { grounds } from '../assets/geometry/recreation.ts'
import { waitingRoom } from '../assets/geometry/packet-office.ts'
import { roadSurface } from '../assets/geometry/route-profiles.ts'
import { fireWatches } from '../fire-watch.ts'
import { loftDeck } from '../boat-loft.ts'
import { rooms } from '../garden-sites.ts'
import { westShelter } from '../west-walk.ts'
import { backPath } from '../worlds/starter/residents/wren-route.ts'
import { ridgeRack } from '../worlds/starter/ridge-scout.ts'
import { mendingBenchSite } from '../worlds/starter/layout/places.ts'
import { buildings, harbor, wrenCottage, type Point } from '../world.ts'
import { overlapsProp } from '../scenery.ts'
import { groundHeight, waterDepth } from '../terrain.ts'
import { distanceToRoute, footpaths, roads, walkways } from '../routes.ts'
import { underGradedRoad } from '../roads.ts'

const half = 0.5
const sampleMetres = 0.5
const gradeLimit = 0.15
const { landingWidth, landingDepth, walkingWidth } = clearances
const watchShells = fireWatches.map(({ geometry, x, z, id }) => {
  const [left, right, bottom] = geometry.stairOuter
  const top = geometry.deck.area[3]
  return { x, z: z + (bottom + top) * half, w: right - left, d: top - bottom, id }
})
export interface Box extends Point { w: number, d: number }
export const structures: Box[] = [...buildings, ...rooms.map((room) => room.floor), ...watchShells, lanternWater.hall, waitingRoom.site, loftDeck]
// Courts and pitches are open to the sky but not free to build on.
const playing: Box[] = Object.values(grounds)
const landings = buildings.map(({ x, z, w, d, heading = 0 }) => {
  const side = Math.abs(Math.sin(heading)) > half
  return {
    x: x - Math.sin(heading) * (w * half + landingDepth * half),
    z: z - Math.cos(heading) * (d * half + landingDepth * half),
    w: side ? landingDepth : landingWidth,
    d: side ? landingWidth : landingDepth,
  }
})
landings.push({
  x: backPath[0].x,
  z: wrenCottage.z + (wrenCottage.d + landingDepth) * half,
  w: landingWidth,
  d: landingDepth,
})
const anchors: Partial<Record<string, Point>> = {
  depot: harbor,
  workshop: gathering.stall,
  court: grounds.hoops,
  shed: mendingBenchSite,
  mill: lanternWater.hall,
  shelter: westShelter,
  fold,
  flight: ridgeRack,
}
export type Property = typeof propertySizes[number]
export function centre(site: Property): Point | undefined {
  if ('x' in site) return site
  return buildings.find((b) => b.frontage === site.id) ?? watchShells.find((w) => w.id === site.id) ?? anchors[site.id]
}

export function boundary(site: Property, at = centre(site)): Box | undefined {
  if (at) return { x: at.x, z: at.z, w: site.w, d: site.d }
}
export const properties = propertySizes.flatMap((site) => {
  const box = boundary(site)
  return box ? [{ ...box, site }] : []
})

export function contains(box: Box, p: Point) {
  return Math.abs(p.x - box.x) <= box.w * half && Math.abs(p.z - box.z) <= box.d * half
}

export function intersection(a: Box, b: Box) {
  const w = Math.min(a.w, b.w, (a.w + b.w) * half - Math.abs(a.x - b.x))
  const d = Math.min(a.d, b.d, (a.d + b.d) * half - Math.abs(a.z - b.z))
  return Math.max(w, 0) * Math.max(d, 0)
}

export const passages = [{ points: backPath, width: walkingWidth }, ...footpaths, ...walkways, ...roads.map((points) => ({ points, width: roadSurface.width }))]

// Largest axis-aligned rectangle of open samples. Each column holds the
// unbroken run ending at this row. A shorter column closes taller spans.
export function largestPatch(rows: boolean[][], plot: Box) {
  const heights = new Array<number>(rows[0].length).fill(0)
  const dx = plot.w / heights.length, dz = plot.d / rows.length
  let best: Box | undefined
  for (const [row, cells] of rows.entries()) {
    const stack: { start: number, height: number }[] = []
    for (let col = 0; col <= cells.length; col++) {
      const height = cells[col] ? heights[col] + 1 : 0
      if (col < cells.length) heights[col] = height
      let start = col
      while (stack.length && stack[stack.length - 1].height > height) {
        const closed = stack.pop()!
        start = closed.start
        const w = (col - start) * dx, d = closed.height * dz
        if (!best || w * d > best.w * best.d) {
          best = { x: plot.x - plot.w * half + start * dx + w * half, z: plot.z - plot.d * half + (row + 1) * dz - d * half, w, d }
        }
      }
      if (height && stack.at(-1)?.height !== height) stack.push({ start, height })
    }
  }
  return best
}

function gentle(p: Point) {
  const r = sampleMetres * half
  const riseX = groundHeight({ ...p, x: p.x + r }) - groundHeight({ ...p, x: p.x - r })
  const riseZ = groundHeight({ ...p, z: p.z + r }) - groundHeight({ ...p, z: p.z - r })
  return Math.hypot(riseX, riseZ) <= gradeLimit * sampleMetres
}

export function survey(site: Property, at: Point) {
  const plot = boundary(site, at)!
  const neighbours = properties.filter((other) => other.site.id !== site.id && intersection(plot, other) > 0)
  const occupied = structures.filter((s) => intersection(plot, s) > 0)
  const footprint = occupied.reduce((area, s) => area + intersection(plot, s), 0)
  const cols = Math.ceil(plot.w / sampleMetres), count = Math.ceil(plot.d / sampleMetres)
  const dx = plot.w / cols, dz = plot.d / count
  const open: Box[] = []
  const rows = Array.from({ length: count }, (_, row) => Array.from({ length: cols }, (_, col) => {
    const x = plot.x - plot.w * half + (col + half) * dx
    const z = plot.z - plot.d * half + (row + half) * dz
    const p = { x, z }
    if (occupied.some((b) => contains(b, p)) || neighbours.some((b) => contains(b, p)) || landings.some((b) => contains(b, p)) || playing.some((b) => contains(b, p))) return false
    if (passages.some((path) => distanceToRoute(p, path.points) <= path.width * half) || underGradedRoad(p)) return false
    if (waterDepth(p) > 0 || !gentle(p) || overlapsProp(p, sampleMetres * half)) return false
    open.push({ x, z, w: dx, d: dz })
    return true
  }))
  return { site, plot, neighbours, footprint, open, usable: open.length * dx * dz, patch: largestPatch(rows, plot) }
}
export type Survey = ReturnType<typeof survey>
