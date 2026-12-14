import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import { lanternWater as pond } from './geometry/lantern-site'
import { millWorks as a } from './geometry/lantern-water'
import { shoreStone } from './shore-stone'
import { facetBatch, type Corner } from './stone-facets'

const half = 0.5
const across = 2
const fullTurn = Math.PI * across
const sides = [-1, 1]

export function trestle(m: MeshFactory, root: TransformNode) {
  const b = pond.crossing, t = a.trestle
  const pine = m.paintSurface('wood', a.weathered[0])
  const oak = m.paintSurface('wood', a.tar)
  const stone = m.paintSurface('stone', a.bank.colors[0])
  const repair = m.paintSurface('wood', a.weathered[across])
  const reach = b.w * half - t.gap
  const step = b.w / t.steps
  for (const sign of sides) {
    const z = b.z + sign * (b.d * half + t.width * half)
    m.box(b.x, b.y + t.rail, z, b.w, t.brace, t.width, pine, root)
    m.box(b.x, b.y - t.post, z, b.w, t.timber, t.width, oak, root)
    for (let i = 0; i <= t.steps; i++) {
      const x = b.x - b.w * half + step * i
      const fresh = sign < 0 && i === 1
      m.box(x, b.y + (t.rail - t.post) * half, z, t.width, t.rail + t.post, t.post, fresh ? repair : oak, root)
      m.cylinder(x, b.y + t.rail + t.pin, z, t.post, t.post, t.pin, t.rounds, a.zinc, root)
      if (i) m.box(x - step * half, b.y + t.rail * half, z, step, t.pin, t.brace, fresh ? repair : pine, root)
    }
    const foot = pond.level + t.foot
    for (const side of sides) {
      const x = b.x + side * reach
      const floor = groundHeight({ x, z }) - t.foot
      const cap = Math.max(foot, floor + t.pier)
      m.box(x, (cap + floor) * half, z, t.length, cap - floor, t.foot, stone, root)
      const rise = b.y - cap
      if (rise > 0) m.box(x, cap + rise * half, z, t.timber, rise, t.timber, oak, root)
      const dx = Math.min(t.rise, Math.max(t.post, rise)) * t.lean
      m.box(x - side * dx * half, cap + rise * half, z, t.width, Math.hypot(dx, rise), t.brace, pine, root).rotation.z = side * Math.atan2(dx, rise)
      m.cylinder(x, b.y - t.post, z + sign * t.brace, t.zinc, t.zinc, t.pin, t.rounds, a.zinc, root).rotation.x = Math.PI * half
    }
  }
}

export function escarpment(m: MeshFactory, root: TransformNode) {
  const rock = a.bankStone
  const random = seededRandom(a.way.seed)
  for (let i = 0; i < rock.count; i++) {
    const t = random() * fullTurn
    const radius = rock.start + random() * rock.scatter
    const x = pond.x + Math.cos(t) * radius * pond.west
    const z = pond.z + Math.sin(t) * radius * pond.north
    const y = groundHeight({ x, z })
    // Joint faces break out of the high side of the cut. Leave the low shelf
    // and both bridge approaches open, including a way under the trestle.
    if (y < pond.level + rock.minimum || Math.abs(z - pond.crossing.z) < pond.crossing.d || z < pond.z - rock.mouth * pond.north) continue
    const size = rock.minimum + random() * rock.peak
    const toe = { x: x + (pond.x - x) * rock.offset * size / pond.west, z }
    const at = { x, y: Math.min(y - rock.offset * size, groundHeight(toe)), z }
    const grain = m.paintRecipe('granite')
    const s = a.scree
    const turn = rock.turn + rock.spread * random()
    shoreStone(m, at, size * rock.length, size * rock.face, size * rock.width, turn, grain, root, true)
    // A seam daylights in the bank. Flank each head with a lower shelf
    // and a fan of chips that follow the fall line towards water.
    for (const sign of sides) {
      let scale = size
      for (let k = 1; k <= s.steps; k++) {
        const part = scale * (s.taper + s.grain * random())
        const radius = Math.max(0, 1 - k * size * s.fall / pond.west)
        const px = pond.x + (x - pond.x) * radius
        const pz = z + sign * (s.side + random() * s.shelf) * size
        const py = groundHeight({ x: px, z: pz })
        if (py <= pond.level + s.cap || Math.abs(pz - pond.crossing.z) < pond.crossing.d) break
        const origin = { x: px, z: pz - random() * s.grain, y: py - rock.offset * part }
        shoreStone(m, origin, part * s.reach, part, part * rock.width, turn, grain, root, true)
        scale *= s.fall
      }
    }
  }
}

// A handful of broken corners defines each local stone. Two skewed rings
// and a slightly sloping top, one shared batch for the entire walk.
export function borderStones(m: MeshFactory, root: TransformNode) {
  const batch = facetBatch()
  const e = a.edge, w = a.way
  const random = seededRandom(w.seed)
  function add(x: number, y: number, z: number, angle: number) {
    if (random() > e.chance) return
    const h = w.slab[1] * (half + random() * e.rise)
    const phase = angle + (random() - half) * e.lean
    const value = e.shade + e.hue * random()
    const base: Corner[] = [], cap: Corner[] = []
    for (let k = 0; k < e.sides; k++) {
      const a = k * fullTurn / e.sides
      const r = e.toe + random() * e.jitter
      const along = Math.cos(a) * r * w.slab[0], out = Math.sin(a) * r * w.slab[across]
      const dx = Math.sin(phase) * along + Math.cos(phase) * out
      const dz = Math.cos(phase) * along - Math.sin(phase) * out
      base.push([x + dx, y - h, z + dz])
      cap.push([x + dx * e.cap, y + h * (e.toe + e.jitter * random()), z + dz * e.cap])
    }
    batch.face([...cap].reverse(), value)
    for (let j = 0; j < e.sides; j++) {
      const k = (j + 1) % e.sides
      batch.face([base[k], base[j], cap[j], cap[k]], value * e.toe)
    }
  }
  return { add, finish: () => batch.mesh(m, 'Weathered edging', m.paintSurface('stone', w.stone[0]), root) }
}
