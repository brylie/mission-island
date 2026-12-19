import { ballSocketName } from './crew-play'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { patches } from './contact-shade'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { createSurfaceMaterial } from '../materials'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { newPlayground, type Ground, type Playground } from '../recreation'
import { walkingHeight } from '../terrain'
import { type Point, distance } from '../world'
import { assembly } from './garden-room'
import { grounds, playPieces, summerKit } from './geometry/recreation'

const { rim, stripe, volley, peg, art: a, palette: c } = summerKit
const half = 0.5
const across = 2
const full = Math.PI * across
const ends = [-1, 1]
const up = Vector3.Up()
const tip = (x: number, y: number, z: number) => new Vector3(x, y, z)
const polar = (radius: number, theta: number, y: number, z: number) => tip(radius * Math.cos(theta), y, z + radius * Math.sin(theta))

function join(m: MeshFactory, root: TransformNode, p: Vector3, q: Vector3, size: number, colour: string) {
  const d = q.subtract(p), mid = Vector3.Center(p, q)
  const part = m.cylinder(mid.x, mid.y, mid.z, size, size, d.length() + size * a.chamfer, a.stitches, colour, root, false)
  Quaternion.FromUnitVectorsToRef(up, d.normalize(), part.rotationQuaternion = Quaternion.Identity())
  return part
}

function hoopFrame(m: MeshFactory, root: TransformNode) {
  const y = rim.height, z = rim.end
  const support = z + rim.stand, back = z + rim.setback
  const top = y + rim.rise - rim.bottom
  m.box(0, top * half, support, rim.post, top, rim.post, c.rail, root)
  m.box(0, y * a.chamfer, support, rim.post * across, y * half, rim.post * across, c.rust, root)
  m.box(0, y - rim.bottom + rim.rise * half, back, rim.width, rim.rise, rim.depth, c.hemp, root)
  const face = back - rim.depth * half
  for (const sign of ends) {
    join(m, root, tip(0, y - rim.post, support), tip(sign * rim.width * a.chamfer, top, back), stripe.width, c.rail)
    m.box(sign * a.board * half, y + a.target * half, face, a.joint, a.target, a.joint, c.rust, root)
    m.box(0, y + (1 + sign) * a.target * half, face, a.board, a.joint, a.joint, c.rust, root)
    m.box(sign * rim.width * half, top - rim.rise * half, back, stripe.width, rim.rise, rim.depth + stripe.coat, c.rail, root)
    m.box(0, top - (1 + sign) * rim.rise * half, back, rim.width, stripe.width, rim.depth + stripe.coat, c.rail, root)
  }
  m.box(0, y, z + rim.radius, rim.post, rim.gauge * across, rim.post, c.rust, root)
  for (let i = 0; i < stripe.arc; i++) {
    join(m, root, polar(rim.radius, i * full / stripe.arc, y, z), polar(rim.radius, (i + 1) * full / stripe.arc, y, z), rim.gauge * across, c.rust)
  }
  for (let i = 0; i < rim.net; i++) {
    const theta = i * full / rim.net
    const base = polar(rim.endRadius, theta, y - rim.drop, z)
    for (const sign of ends) {
      const chord = polar(rim.radius, theta + sign * full / rim.net, y, z)
      join(m, root, chord, base, rim.cord, c.chalk)
    }
  }
}

function boundary(m: MeshFactory, root: TransformNode, key: 'bowls' | 'hoops') {
  const { w, d } = grounds[key]
  for (const s of ends) {
    m.box(s * w * half, a.rail * half, 0, a.rail, a.rail, d, c.oak, root)
    m.box(0, a.rail * half, s * d * half, w + a.rail, a.rail, a.rail, c.oak, root)
    for (const j of ends) {
      m.box(s * w * half, a.rail, j * d * half, a.peg, a.peg, a.peg, c.rail, root)
    }
  }
}

function chalk(m: MeshFactory, root: TransformNode, x: number, z: number, w: number, d: number) {
  m.box(x, stripe.rise, z, w, stripe.coat, d, c.chalk, root, false)
}

function backstop(m: MeshFactory, root: TransformNode) {
  const { w, d } = grounds.hoops
  const g = summerKit.guard
  const timber = m.paintSurface('wood', c.oak)
  for (const end of [true, false]) {
    const x = end ? 0 : w * half, z = end ? d * half : 0
    for (let k = 0; k < g.rails; k++) {
      const y = g.height - g.timber * half - k * (g.height - g.drop) / g.rails
      m.box(x, y, z, end ? w : g.timber, g.timber, end ? g.timber : d, timber, root)
    }
    for (let i = end ? 0 : 1; i <= g.posts; i++) {
      const t = half - i / g.posts
      const u = end ? w * t : x, v = end ? z : d * t
      m.box(u, g.height * half, v, g.depth, g.height, g.depth, c.rail, root)
      m.box(u, g.height, v, g.depth, g.timber, g.depth, c.chalk, root)
    }
  }
  const b = summerKit.rest
  for (const sign of ends) {
    const x = b.x + b.w * a.chamfer * sign
    m.box(x, b.seat * half, b.z, b.timber, b.seat, b.d, c.rail, root)
    m.box(x, b.h * half, b.z + b.d * half, b.timber, b.h, b.timber, c.rail, root)
    m.box(b.x, b.seat, b.z + sign * b.slat, b.w, b.timber, b.d * half - stripe.coat, c.oak, root)
    m.box(b.x, b.h - b.slat + sign * b.slat * a.wing, b.z + b.d * half, b.w, b.slat, b.timber, c.blue, root).rotation.x = b.lean
  }
  const size = b.pocket
  // A satchel and rolled sweater, left on the end closest to the crossing.
  const x = b.x + b.w * a.chamfer, y = b.seat + b.timber * half
  m.sphere(x, y + size * a.wing, b.z, size, size + b.slat, size, c.rust, root)
  m.box(x, y + size * half, b.z - size * half, size - stripe.width, b.slat, b.timber, c.gold, root)
  m.box(x, y + size * half, b.z - size * half - b.timber * half, stripe.width, b.timber, stripe.coat, c.ink, root)
  m.cylinder(x, y + size + b.timber, b.z, b.slat, b.slat, b.d, stripe.segments, c.blue, root).rotation.z = Math.PI * half
}

function court(m: MeshFactory, root: TransformNode) {
  const { w, d, lane, paint } = grounds.hoops
  backstop(m, root)
  const border = a.ends
  const end = d * half - border
  const line = rim.end - rim.stripe
  m.box(0, 0, 0, w, stripe.rise, d, createSurfaceMaterial(m.scene, 'concrete', paint, summerKit.finish), root, false)
  m.box(0, stripe.rise * half, (end + line) * half, rim.key, stripe.coat, end - line, lane, root, false)
  chalk(m, root, 0, line, rim.key, stripe.width)
  for (const sign of ends) {
    chalk(m, root, sign * rim.key * half, (end + line) * half, stripe.width, end - line)
    chalk(m, root, 0, sign * end, w - across * border, stripe.width)
    chalk(m, root, sign * (w * half - border), 0, stripe.width, end * across)
  }
  const arc = (radius: number, z: number) => {
    const p = (i: number) => polar(radius, -i * Math.PI / stripe.arc, stripe.rise, z)
    for (let i = 0; i < stripe.arc; i++) {
      const u = p(i), v = p(i + 1), mid = Vector3.Center(u, v)
      const delta = v.subtract(u)
      m.box(mid.x, mid.y, mid.z, delta.length() + stripe.coat, stripe.coat, stripe.width, c.chalk, root, false).rotation.y = -Math.atan2(delta.z, delta.x)
    }
  }
  arc(rim.key * half, line)
  arc(a.radius, rim.end)
  hoopFrame(m, root)
}

function lane(m: MeshFactory, root: TransformNode) {
  const { w, d, paint } = grounds.bowls
  m.box(0, 0, 0, w, stripe.rise, d, createSurfaceMaterial(m.scene, 'sand', paint, summerKit.finish), root, false)
  boundary(m, root, 'bowls')
  const { box, rack, slot, timber, lip } = summerKit.bocce
  const x = -summerKit.marks.roll
  chalk(m, root, x + box * half, 0, stripe.width * across, d)
  chalk(m, root, x - box * half, 0, stripe.width, box + stripe.width)
  for (const side of ends) {
    chalk(m, root, x, side * box * half, box - stripe.width, stripe.width)
    // Two open-bottom pockets cradle the bowls at their normal resting height.
    const z = side * rack, span = slot * across
    for (const sign of ends) {
      m.box(x, lip * half, z + sign * slot, span * across + timber, lip, timber, c.oak, root)
    }
    for (const divider of [-1, 0, 1]) {
      m.box(x + divider * span, lip * half, z, timber, lip, span - timber, side > 0 ? c.blue : c.red, root)
    }
    for (const end of ends) m.box(side * w * a.chamfer, a.rail, end * d * half, a.ends, stripe.width, a.rail, side > 0 ? c.red : c.blue, root)
  }
}

// Drape the two soft courts over the same bank used for ball contacts.
function pitch(m: MeshFactory, root: TransformNode, key: 'beach' | 'shoes') {
  const b = grounds[key]
  const pos: number[] = [], faces: number[] = [], uv: number[] = []
  const colour: number[] = []
  const beach = key === 'beach'
  const floor = walkingHeight(b)
  const elevation = (x: number, z: number) => walkingHeight({ x: b.x + x, z: b.z + z }) - floor
  for (let j = 0; j <= a.run; j++) {
    for (let i = 0; i <= a.across; i++) {
      const index = j * (a.across + 1) + i
      const u = i / a.across, v = j / a.run
      const x = (u - half) * b.w + a.fleck * Math.sin(j * full * a.chamfer)
      const z = (v - half) * b.d + a.fleck * Math.cos(i * full * a.chamfer)
      pos.push(x, elevation(x, z) + a.tread, z)
      const fade = Math.min(i, j, a.across - i, a.run - j)
      colour.push(1, 1, 1, Math.min(1, fade * half) * summerKit.apron.wear)
      uv.push(u * across, v * across)
      if (j === a.run || i === a.across) continue
      const n = index + a.across + 1
      faces.push(index, index + 1, n, n, index + 1, n + 1)
    }
  }
  if (!beach) {
    const soil = m.surface(b.title, pos, faces, createSurfaceMaterial(m.scene, 'sand', b.paint, summerKit.finish), root, uv)
    soil.setVerticesData(VertexBuffer.ColorKind, colour)
    soil.hasVertexAlpha = true
  }
  function cord(x: number, z: number, dx: number, dz: number) {
    const p = (t: number) => tip(x + dx * t, elevation(x + dx * t, z + dz * t) + a.tread, z + dz * t)
    for (let i = 0; i < a.across; i++) join(m, root, p(i / a.across), p((i + 1) / a.across), a.fade, c.chalk)
  }
  if (beach) {
    const x = b.w * half - a.ends, z = b.d * half - a.ends
    for (const sign of ends) {
      cord(-x, z * sign, x * across, 0)
      cord(x * sign, -z, 0, z * across)
    }
    return netting(m, root)
  }
  const stand = elevation(0, peg.stop)
  cord(-b.w * a.chamfer, peg.line, b.w * a.chamfer * across, 0)
  m.cylinder(0, stand + peg.height * half, peg.stop, peg.radius * across, peg.radius * across, peg.height, stripe.segments, c.rail, root)
  m.cylinder(0, stand + peg.height, peg.stop, a.peg, stripe.shell, a.peg, stripe.segments, c.rust, root)
  for (const sign of ends) {
    const x = b.w * sign * a.chamfer
    m.box(x, elevation(x, peg.line), peg.line, a.peg, a.rail, a.peg, c.oak, root)
  }
}

function netting(m: MeshFactory, root: TransformNode) {
  const { d } = grounds.beach
  const { post, mesh, top, rows, depth, tape, cord } = volley
  for (const side of ends) {
    const z = d * side * half
    m.cylinder(0, top * half, z, post, post, top + a.ends, stripe.segments, c.oak, root)
    m.cylinder(0, top + tape, z, a.peg, a.peg, a.peg, stripe.segments, side > 0 ? c.red : c.blue, root)
  }
  for (let i = 0; i <= rows; i++) {
    const gauge = i > 0 ? cord : tape
    m.box(0, top - i / rows * depth, 0, cord, gauge, d, i > 0 ? c.rail : c.light, root, false)
  }
  for (let i = 1; i < mesh; i++) m.box(0, top - depth * half, d * (i / mesh - half), cord, depth, cord, c.rail, root, false)
}

function shoe(m: MeshFactory, root: TransformNode, colour: string) {
  const r = peg.opening + peg.face
  for (let i = 0; i < peg.bend; i++) {
    const t = (i + half) * Math.PI / peg.bend
    m.box(Math.cos(t) * r, 0, -Math.sin(t) * r, peg.face * across, peg.thickness, r * Math.PI / peg.bend + stripe.coat, colour, root).rotation.y = t
  }
  for (const sign of ends) {
    m.box(sign * r, 0, peg.length * half, peg.face * across, peg.thickness, peg.length, colour, root)
    m.box(sign * r, 0, peg.length, stripe.width, peg.thickness, peg.face, c.ink, root)
  }
}

function ball(m: MeshFactory, root: TransformNode, item: typeof playPieces[number]) {
  const { r, tint, site } = item
  const w = r * across
  m.sphere(0, 0, 0, w, w, w, c[tint], root, true, a.leather)
  const panel = (point: (theta: number) => Vector3, colour: string, width: number = a.seam) => {
    let last = point(0)
    for (let i = 1; i <= stripe.arc; i++) {
      const next = point(full * i / stripe.arc)
      join(m, root, last, next, width, colour)
      last = next
    }
  }
  const hoop = (theta: number) => polar(r, theta, 0, 0)
  if (site === 'hoops') {
    panel(hoop, c.seam)
    panel((t) => tip(Math.sin(t) * r, Math.cos(t) * r, 0), c.seam)
    for (const s of ends) panel((t) => tip(s * a.wing * Math.sin(t * across), Math.sin(t), Math.cos(t)).normalize().scale(r), c.seam)
  }
  else if (site === 'beach') {
    for (const s of ends) panel((t) => tip(Math.sin(t), a.wing * s, Math.cos(t)).normalize().scale(r), s > 0 ? c.gold : c.blue, peg.face)
  }
  else if (tint !== 'light') {
    panel(hoop, c.chalk)
    if (tint === 'blue') panel((t) => tip(0, r * Math.cos(t), r * Math.sin(t)), c.chalk)
  }
}

const makers = {
  hoops: court,
  bowls: lane,
  shoes: (m: MeshFactory, root: TransformNode) => pitch(m, root, 'shoes'),
  beach: (m: MeshFactory, root: TransformNode) => pitch(m, root, 'beach'),
}

// Each site builds only on the first approach. The host owns possession
// and flight. A Workbench landscape without a host starts at the same rack.
export function playFields(m: MeshFactory, material: ShaderMaterial) {
  const rack = newPlayground()
  const sites = (Object.keys(makers) as Ground[]).map((key) => {
    const site = grounds[key]
    let yard: TransformNode | undefined
    const pieces = playPieces.flatMap((item, index) => {
      if (item.site !== key) return []
      let model: TransformNode | undefined
      const shadow = patches()
      const contact = summerKit.contact
      shadow.add(0, 0, 0, 0, 0, { edge: contact.edge * item.r, dark: contact.dark })
      const shade = shadow.draw(m, material, 'Bounce shadow')
      shade.setEnabled(false)
      return (state: Playground, hide = false) => {
        if (!model) {
          model = assembly(m, item.name, (root) => {
            if (item.site === 'shoes') shoe(m, root, c[item.tint])
            else ball(m, root, item)
          })
          model.parent = yard!
          shade.parent = yard!
        }
        if (hide) {
          model.parent = yard!
          return
        }
        const piece = state.pieces[index]
        const name = piece.owner === undefined ? undefined : ballSocketName(piece.owner)
        const grip = name && (model.parent?.name === name ? model.parent : m.scene.getTransformNodeByName(name))
        model.parent = grip || yard!
        if (grip) model.position.setAll(0)
        else model.position.set(piece.x - site.x, piece.y - walkingHeight(site) + stripe.rise, piece.z - site.z)
        const floor = walkingHeight(piece)
        const strength = Math.min(1, 1 - (piece.y - floor - item.r) / contact.reach)
        shade.setEnabled(strength > 0 && piece.owner === undefined)
        shade.position.set(piece.x - site.x, floor - walkingHeight(site) + contact.rise, piece.z - site.z)
        shade.scaling.setAll(Math.max(0, strength))
        model.rotation.x = item.site === 'shoes' ? 0 : piece.phase
        model.rotation.y = item.site === 'shoes' ? piece.phase : 0
      }
    })
    return (at: Point, state: Playground) => {
      if (distance(at, site) > a.range) {
        if (yard?.isEnabled()) for (const place of pieces) place(state, true)
        yard?.setEnabled(false)
        return
      }
      if (!yard) {
        yard = assembly(m, site.title, (root) => makers[key](m, root))
        yard.position.set(site.x, walkingHeight(site), site.z)
      }
      yard.setEnabled(true)
      for (const place of pieces) place(state)
    }
  })
  return (camera: Point, game = rack) => {
    for (const show of sites) show(camera, game)
  }
}
