import { fbm } from '../../../math/gradient-noise.ts'
import type { Point } from '../../../world.ts'
import { highwoodGeneration } from '../layout/island-generation.ts'
import type { HeightGrid } from './erosion.ts'
import { erodeByRivers } from './fluvial.ts'

// Highwood's fluvial era: where rivers may work, the worn plain they start on, the cliffs they
// meet, and how the coarse solver (fluvial.ts) is laid back over the full grid.

const noiseRange = 0.7
const smoothstepQuadratic = 3
const smoothstepCubic = 2
const cliffSeed = 707
const patchSeed = 808
const hummockSeed = 909
// Bilinear interpolation reads a node and the one after it, so the last pair starts this far
// from the end.
const pairSpan = 2
// Rock weathers by powers of this.
const patchBase = 2

function smooth(t: number) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (smoothstepQuadratic - smoothstepCubic * u)
}

function nodePoint(index: number) {
  const { west, south, cell, columns } = highwoodGeneration.grid
  return { x: west + (index % columns) * cell, z: south + Math.floor(index / columns) * cell }
}

// The nearest point of a polyline to `p`: its distance, and the segment and share along it.
export function nearestOnPolyline(p: Point, points: readonly Point[]) {
  let best = Infinity, segment = 1, along = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const dx = b.x - a.x, dz = b.z - a.z
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
    const d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t)
    if (d < best) {
      best = d
      segment = i
      along = t
    }
  }
  return { distance: best, segment, along }
}

// Sea joined to the grid's edge. Hollows inland are lakes or pits, not sea.
export function openSea(columns: number, rows: number, heights: Float32Array, seaLevel: number) {
  const open = new Uint8Array(heights.length)
  const queue: number[] = []
  for (let i = 0; i < heights.length; i++) {
    const x = i % columns, z = Math.floor(i / columns)
    if ((x === 0 || z === 0 || x === columns - 1 || z === rows - 1) && heights[i] < seaLevel) {
      open[i] = 1
      queue.push(i)
    }
  }
  while (queue.length) {
    const i = queue.pop()!
    const x = i % columns, z = Math.floor(i / columns)
    for (const j of [x > 0 ? i - 1 : -1, x < columns - 1 ? i + 1 : -1, z > 0 ? i - columns : -1, z < rows - 1 ? i + columns : -1]) {
      if (j >= 0 && !open[j] && heights[j] < seaLevel) {
        open[j] = 1
        queue.push(j)
      }
    }
  }
  return open
}

// How much the fluvial era reworks a point, from 1 inside its region to 0 beyond it. The old
// island's streams were graded long before the western block rose, so only the block's ground
// is carved again; the fade keeps the change from ending in a step.
export function riverReach(p: Point) {
  const { steps, regions } = highwoodGeneration.fluvial
  if (!steps) return 0
  return Math.max(...regions.map(({ x, z, rx, rz, fade }) => smooth((1 - Math.hypot((p.x - x) / rx, (p.z - z) / rz)) / fade)))
}

// How far above the sea a stream meets the shore: the western block's uneven cliffs, and
// nothing at its coves.
function cliffAt(p: Point) {
  const { height, least, unevenness, coves } = highwoodGeneration.fluvial.cliff
  const open = Math.max(...coves.map(({ x, z, radius, fade }) => 1 - smooth((Math.hypot(p.x - x, p.z - z) - radius) / fade)))
  return height * (1 - open) * riverReach(p) * Math.max(least, 1 + fbm(p.x, p.z, highwoodGeneration.seed + cliffSeed, unevenness) / noiseRange)
}

// Rock weathers in patches, so some ground gives way to a river sooner than its neighbour.
function rockPatch(p: Point) {
  const { patches } = highwoodGeneration.fluvial
  return patchBase ** (patches.strength * fbm(p.x, p.z, highwoodGeneration.seed + patchSeed, patches) / noiseRange)
}

// The fluvial era: rivers carve the land on a coarse grid (fluvial.ts), and the change they made
// is laid back over the full grid, so its fine detail rides on the valleys they cut. The sea, the
// grid's edge and ground outside the fluvial region are fixed base levels; shielded ground
// barely erodes.
export function carveRivers(grid: HeightGrid, hardness: Float32Array, shield: Float32Array) {
  const { fluvial, seaLevel, seed } = highwoodGeneration
  if (!fluvial.steps) return
  const step = Math.round(fluvial.cellM / grid.cell)
  const columns = Math.floor((grid.columns - 1) / step) + 1, rows = Math.floor((grid.rows - 1) / step) + 1
  const node = (i: number) => Math.floor(i / columns) * step * grid.columns + (i % columns) * step
  const coarse = { columns, rows, cell: grid.cell * step, heights: Float32Array.from({ length: columns * rows }, (_, i) => grid.heights[node(i)]) }
  const before = Float32Array.from(coarse.heights)
  const reach = Float32Array.from(before, (_, i) => riverReach(nodePoint(node(i))) * shield[node(i)])
  // Only the open sea ends a river: a hollow inland below sea level is a lake to fill.
  const open = openSea(columns, rows, coarse.heights, seaLevel)
  const outlet = Uint8Array.from(before, (_, i) => {
    const x = i % columns, z = Math.floor(i / columns)
    return Number(open[i] === 1 || reach[i] <= 0 || x === 0 || z === 0 || x === columns - 1 || z === rows - 1)
  })
  const erodibility = Float32Array.from(before, (_, i) => (fluvial.erodibility.soft + (fluvial.erodibility.hard - fluvial.erodibility.soft) * hardness[node(i)]) * rockPatch(nodePoint(node(i))) * reach[i])
  const uplift = Float32Array.from(before, (_, i) => fluvial.rise * reach[i])
  const baseLevel = Float32Array.from(before, (_, i) => seaLevel + cliffAt(nodePoint(node(i))))
  // The rivers begin on a worn-down plain.
  for (let i = 0; i < before.length; i++) {
    if (outlet[i]) continue
    const p = nodePoint(node(i))
    const { course: { points, along, across }, hummocks } = fluvial
    const nearest = nearestOnPolyline(p, points)
    let up = 0
    for (let k = 1; k <= nearest.segment; k++) up += Math.hypot(points[k].x - points[k - 1].x, points[k].z - points[k - 1].z) * (k < nearest.segment ? 1 : nearest.along)
    const plain = seaLevel + (before[i] - seaLevel) * fluvial.plain + along * up + across * nearest.distance + hummocks.height * fbm(p.x, p.z, seed + hummockSeed, hummocks) / noiseRange
    coarse.heights[i] += (plain - before[i]) * reach[i]
  }
  erodeByRivers(coarse, fluvial, uplift, erodibility, reach, outlet, baseLevel)
  // Lay the change back over the full grid, bilinear between coarse nodes.
  const change = (cx: number, cz: number) => coarse.heights[cz * columns + cx] - before[cz * columns + cx]
  for (let i = 0; i < grid.heights.length; i++) {
    const gx = (i % grid.columns) / step, gz = Math.floor(i / grid.columns) / step
    const ix = Math.min(columns - pairSpan, Math.floor(gx)), iz = Math.min(rows - pairSpan, Math.floor(gz))
    const fx = gx - ix, fz = gz - iz
    const top = change(ix, iz) + (change(ix + 1, iz) - change(ix, iz)) * fx
    const bottom = change(ix, iz + 1) + (change(ix + 1, iz + 1) - change(ix, iz + 1)) * fx
    grid.heights[i] += top + (bottom - top) * fz
  }
}
