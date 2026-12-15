import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { fullTurnRadians as turn } from '../math/angles'
import { waterLevel } from '../terrain'
import { ferryTerminal } from '../world'
import { rampDeck } from '../worlds/starter/ferry-terminal'
import { rope } from './boat-loft'
import { assembly } from './garden-room'
import { ferryLandingModel as model, ferryWorkshop } from './geometry/ferry-terminal-model'
import { moor as q } from './geometry/quay'
import { paintedStock } from './painted-stock'

const sides = [-1, 1]
const half = 0.5
const { x, width } = ferryTerminal
const edge = width * half
const { near, far } = rampDeck
const { rail, posts } = model.deck

function fender(m: MeshFactory, root: TransformNode, side: number, z: number, height: number) {
  const t = q.tire
  const cx = x + side * (edge + t.hang)
  const step = turn / t.segments
  const length = (t.radius + t.width * half) * step
  for (let i = 0; i < t.segments; i++) {
    const y = t.lift + Math.cos(i * step) * t.radius
    const at = z - Math.sin(i * step) * t.radius
    m.cylinder(cx, y, at, t.width, t.width, length, t.sides, q.fender, root).rotation.x = turn * half * half - i * step
  }
  for (const dir of sides) {
    const start = new Vector3(x + side * (edge - rail.sideInset), height, z + dir * q.trim)
    const end = new Vector3(cx, t.lift + t.radius, z + dir * t.depth * half)
    rope(m, root, q.rope, t.line)(start, end)
  }
}

function mooring(m: MeshFactory, root: TransformNode, side: number, z: number) {
  const postX = x + side * (edge - rail.sideInset)
  const height = q.foot + q.head
  m.cylinder(postX, q.head - height * half, z, q.post, q.toe, height, q.facets, q.timber, root)
  m.cylinder(postX, waterLevel, z, q.post, q.limit, q.rail, q.facets, q.pitch, root)
  m.cylinder(postX, q.head - q.collar * half, z, q.lining, q.lining, q.collar, q.facets, q.boot, root)
  m.cylinder(postX, q.head, z, q.post, q.lining, q.trim, q.facets, q.cap, root)
  m.cylinder(postX, q.head + q.trim * half, z, q.span, q.span, q.trim, q.facets, q.timber, root)
  for (const sign of sides) {
    const at = z + sign * q.post * half
    m.box(postX, q.head - q.collar * half, at, q.rim, q.wear, q.cleat * half, q.amber, root)
    m.cylinder(postX + sign * q.inset, q.head + q.trim, z, q.stud, q.stud, q.trim, q.facets, q.pitch, root)
    m.cylinder(postX, q.height + sign * q.coil * half, z, q.limit, q.limit, q.coil, q.twist, q.rope, root)
  }
}

function strand(m: MeshFactory, root: TransformNode, x: number, z: number, end: number) {
  const point = (k: number) => {
    const u = k / q.strands
    const y = q.ropeTop - q.ropeDip * Math.sin(Math.PI * u)
    return new Vector3(x, y, z + (end - z) * u)
  }
  for (let k = 0; k < q.strands; k++) rope(m, root, q.rope, q.strand)(point(k), point(k + 1))
}

function worn(m: MeshFactory, root: TransformNode) {
  const { flotsam: f } = q
  for (const side of sides) {
    const px = x + side * (edge - rail.sideInset)
    let i = 0
    for (const dz of model.braced.pileOffsetsZ) {
      const z = near + dz
      const top = q.head - f.split * (i + 1) + side * f.drop
      const h = top + q.foot
      const tilt = side * f.lean * Math.sin(dz)
      m.cylinder(px, top - h * half, z - (h * half - top + waterLevel) * Math.tan(tilt), q.post, q.toe, h / Math.cos(tilt), q.facets, q.timber, root).rotation.x = tilt
      m.cylinder(px, waterLevel, z, q.post, q.limit, q.rail, q.facets, q.pitch, root)
      m.cylinder(px, top, z + (top - waterLevel) * Math.tan(tilt), q.span, q.post, q.lip, q.facets, q.cap, root).rotation.x = tilt
      if (i === f.mooring) {
        const knot = top - q.trim
        fender(m, root, side, z + (knot - waterLevel) * Math.tan(tilt), knot)
      }
      i++
    }
  }
}

export function pierLines(m: MeshFactory, broken: TransformNode, decked: TransformNode) {
  const past = assembly(m, 'Old moorings', (root) => {
    worn(m, root)
    paintedStock(root)
  })
  past.parent = broken
  const berth = assembly(m, 'Hawsers on the rail', (root) => {
    for (const side of sides) {
      const px = x + side * (edge - rail.sideInset)
      const endPost = far + ferryWorkshop.pier.end
      const last = q.last
      const pierX = px - side * last.inset
      m.cylinder(pierX, (last.y - q.foot) * half, endPost, last.pole, last.toe, q.foot + last.y, q.facets, q.pitch, root)
      m.cylinder(pierX, last.y, endPost, last.band, last.band, last.cap, q.facets, q.old, root)
      m.cylinder(pierX, last.y - last.salt, endPost, last.band + q.trim, last.band, last.salt, q.facets, q.salt, root)
      m.cylinder(pierX, -last.wet, endPost, last.band, last.band, q.rail, q.facets, q.boot, root)
      for (let z = near - posts.endInset; z > far; z -= posts.spacing) {
        const end = Math.max(z - posts.spacing, far + ferryWorkshop.pier.end)
        mooring(m, root, side, z)
        if (z - q.wetRows * posts.spacing <= far) fender(m, root, side, z, q.height)
        strand(m, root, px, z, end)
      }
    }
    paintedStock(root)
  })
  berth.parent = decked
}
