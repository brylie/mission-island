import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import { cottageWalk } from './geometry/cottage-threshold'
import { facetBatch, type Corner } from './stone-facets'

const { paving: p, wear: w, mark: b } = cottageWalk
const half = 0.5
const sides = [-1, 1]
type Batch = ReturnType<typeof facetBatch>

function rgb(dye: string): Corner {
  const { r, g, b } = Color3.FromHexString(dye)
  return [r, g, b]
}

function slab(bank: Batch, top: Corner[], bottom: number, colour: string) {
  bank.face(top, rgb(colour))
  const side = rgb(w.edge)
  for (const [k, a] of top.entries()) {
    const next = top[(k + 1) % top.length]
    bank.face([next, a, [a[0], bottom, a[2]], [next[0], bottom, next[2]]], side)
  }
}

function apron(m: MeshFactory, bank: Batch, random: () => number) {
  m.box((p.west + p.east) * half, p.bed * half, (p.kerb + p.back) * half, p.east - p.west, p.bed, p.back - p.kerb, p.base)
  let south: number = p.kerb
  for (const [row, depth] of p.rows.entries()) {
    let west: number = p.west
    const front = south + p.gap
    const back = south + depth - p.gap
    while (west < p.east) {
      const proposed = west + p.length + (random() - half) * p.drift
      const east = proposed + p.drift >= p.east ? p.east : proposed
      const a = west + p.gap, c = east - p.gap
      const nick = p.nick * random()
      const y = row ? p.height : p.step
      const dye = row ? p.glazes[Math.floor(random() * p.glazes.length)] : p.end
      slab(bank, [[a + nick, y, front], [c, y, front], [c, y, back - p.inset], [c - nick, y, back], [a, y, back], [a, y, front + nick]], p.bed, dye)
      west = east
    }
    south += depth
  }
}

function walk(bank: Batch, random: () => number) {
  let n = 0
  let previous: Corner[] | undefined
  let arrival = 0
  for (let i = 1; i < w.points.length; i++) {
    const [x0, z0] = w.points[i - 1], [x1, z1] = w.points[i]
    const dx = x1 - x0, dz = z1 - z0
    const heading = Math.atan2(dx, dz)
    const count = Math.ceil(Math.hypot(dx, dz) / w.interval)
    for (let j = 0; j < count || (j === count && i === w.points.length - 1); j++, n++) {
      const x = x0 + dx * j / count, z = z0 + dz * j / count
      const y = groundHeight({ x, z })
      // A hard change at the last cross section can flip the inside
      // triangle back over the path. Bisect the corner instead.
      const bearing = !j && previous ? (arrival + heading) * half : heading
      arrival = heading
      const sin = Math.sin(bearing), cos = Math.cos(bearing)
      const point = (a: number, b: number, h: number): Corner => [x + a * cos + b * sin, y + h, z + b * cos - a * sin]
      const edges = sides.map((side) => point(side * (w.width + random() * w.drift), 0, w.rise))
      if (previous) {
        bank.face([previous[0], previous[1], edges[1], edges[0]], rgb(w.bank))
        for (const [k, sign] of sides.entries()) {
          const middleX = (previous[k][0] + edges[k][0]) * half
          const middleZ = (previous[k][2] + edges[k][2]) * half
          const reach = sign * random() * w.chip
          const tip: Corner = [middleX + reach * cos, y + w.lift, middleZ - reach * sin]
          const line = [previous[k], tip, edges[k]]
          bank.face(sign > 0 ? line : line.reverse(), rgb(w.verge))
        }
      }
      previous = edges
      const sign = sides[n % sides.length]
      const turn = w.tilt * (random() - half)
      const a = w.stride + random() * w.spread, b = w.heel - random() * w.spread
      const centre = sign * w.toe + w.spread * (random() - half)
      const top = w.broken.map(([u, v]) => {
        const taper = 1 - random() * w.fall
        return point(centre + taper * (a * u - b * v * turn), taper * (b * v + a * u * turn), w.height)
      })
      slab(bank, top, y - w.deep, w.stones[Math.floor(random() * w.stones.length)])
      for (let k = 0; k < w.flecks; k++) {
        const reach = -sign * (w.stride + random() * w.stride)
        const step = (random() - half) * w.interval
        const size = k ? random() * w.grit : w.chip * half
        const h = w.rise + random() * w.lift + w.lift
        bank.face(w.broken.map(([u, v]) => point(reach + u * size, step + v * size * half, h)), rgb(k ? w.stones[k] : w.moss))
      }
    }
  }
}

// A child's painted offcut hangs above the first bend. The sail points
// along the path from the morning chests towards the loft.
function boat(m: MeshFactory) {
  const { x, z, height, arm, line, hook, spar, peg } = b
  m.box(x - arm * half + peg, height, z, arm + peg, peg, peg, b.cord)
  m.box(x, height - hook * half, z, peg, hook, peg, b.cord)
  const batch = facetBatch()
  const at = (u: number, v: number): Corner => [x + u * Math.cos(b.twist), height - line - b.rise + v, z + u * Math.sin(b.twist)]
  m.box(x, height - hook - (line + b.rise - hook) * half, z, spar, line + b.rise - hook + spar, spar, b.light)
  const faces = [b.hull, b.jib, b.sail] as const
  for (const [k, points] of faces.entries()) {
    const panel = points.map(([u, v]) => at(u, v))
    batch.face(panel, rgb(b.paint[k]))
    batch.face(panel.reverse(), rgb(b.paint[k]))
  }
  batch.mesh(m, 'The path of the little boats', m.paint('#fffdfc'))
}

export function loftWalk(m: MeshFactory) {
  const bank = facetBatch(w.repeats)
  const random = seededRandom(w.seed)
  apron(m, bank, random)
  walk(bank, random)
  bank.mesh(m, 'Quay flags and the worn walk', m.paintSurface('stone', '#fffdfc'))
  boat(m)
}
