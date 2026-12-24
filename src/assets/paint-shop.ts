import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { StarterBuilding } from '../worlds/starter/layout/places'
import { entranceDye } from './coastal-architecture'
import { paintShop as p } from './geometry/rooms'
import { joinery, starterHouseModel } from './geometry/starter-house'

const half = 0.5
const across = [-1, 1]
const rightAngle = Math.PI * half
const { fan, kick, facing, hinge, stamp, pull, transom, heels, apron } = p
const { pane, jamb } = joinery

// The same little panel sits upright in the door and flat in the garden path.
export function cottageEmblem(m: MeshFactory, root: TransformNode, centre: number, height: number, amber: boolean, fresh = true) {
  function inlay(x: number, y: number, offset: number, width: number, tint: string) {
    const medal = m.cylinder(x, height + y, centre - offset, width, width, facing.inset, fan.segments, tint, root)
    medal.rotation.x = rightAngle
  }
  inlay(0, 0, 0, fan.rim, p.lead)
  inlay(0, 0, facing.inset, fan.inset, fresh ? p.brass : p.bare)
  const step = facing.inset + facing.inset
  inlay(0, 0, step, fan.field, fresh ? (amber ? p.damson : p.midnight) : (amber ? p.bare : p.overcast))
  const picture = step + facing.inset
  if (amber) {
    inlay(0, 0, picture, fan.body, fresh ? p.polish : p.trim)
    const rays = fresh ? fan.rays : 0
    for (let k = 0; k < rays; k++) {
      const t = Math.PI * k / (fan.rays - 1)
      m.box(Math.cos(t) * fan.glow, height + Math.sin(t) * fan.glow, centre - picture, fan.length, facing.inset, facing.inset, p.spark, root).rotation.z = t
    }
  }
  else {
    for (const x of fan.phases) {
      if (!fresh && x) continue
      const size = x ? fan.star * half : fan.star
      const y = height + (x ? 0 : fan.rise)
      m.box(x, y, centre - picture, size, size, facing.inset, p.polish, root).rotation.z = fan.turn
    }
  }
  for (const sign of across) {
    if (sign < 0 && !fresh) continue
    for (let i = 1; i < fan.ribbon.length; i++) {
      const [x0, y0] = fan.ribbon[i - 1], [x, y] = fan.ribbon[i]
      const dx = x - x0, dy = y - y0
      const h = height + (y + y0) * half - (sign > 0 ? 0 : fan.drop)
      const width = Math.hypot(dx, dy) + facing.inset
      m.box((x + x0) * half, h, centre - picture - facing.inset, width, fan.swell, facing.inset, sign > 0 ? p.cloud : p.overcast, root).rotation.z = Math.atan2(dy, dx)
    }
  }
}

function lites(m: MeshFactory, root: TransformNode, front: number, accent: string) {
  const [w, h] = pane.size
  m.box(0, pane.y, front - pane.z, ...pane.size, p.overcast, root)
  const z = front - transom.z
  for (const sign of across) {
    m.box(sign * w * half, pane.y, z, transom.stile, h, transom.stile, accent, root)
    m.box(0, pane.y + sign * h * half, z, w + transom.lip, transom.stile, transom.stile, accent, root)
    m.box(sign * (w * half - transom.length), pane.y, z, transom.rib, h, transom.rib, p.trim, root)
  }
  m.box(0, pane.y + transom.centre, z, w, transom.rib, transom.rib, p.trim, root)
}

function coir(m: MeshFactory, root: TransformNode, front: number) {
  const { straw, braid, width, depth, strip, mat, offset, top, band } = apron
  m.box(0, top, front - offset, width, strip, mat, braid, root)
  m.box(0, top + strip * half, front - offset, width - strip, strip, mat - strip, straw, root)
  for (const sign of across) {
    m.box((width * half - band) * sign, top + strip, front - offset, strip, strip, depth, braid, root)
  }
}

export function paintDoor(m: MeshFactory, root: TransformNode, house: StarterBuilding) {
  const front = -house.d * half
  const { frontage } = house
  const home = frontage === 'amber' || frontage === 'blue'
  const { door } = starterHouseModel
  const accent = entranceDye(frontage)
  const wood = m.paint(accent)
  const z = front - facing.centre, proud = front - facing.forward
  m.box(0, door.centerY, front - door.outset, ...door.size, wood, root)
  for (const side of across) {
    const x = side * stamp.dx
    m.box(x, stamp.y, z, ...stamp.size, p.lead, root)
    m.box(x, stamp.y, proud - facing.inset, ...stamp.slip, wood, root)
    const foot = side * jamb.dx
    const cap = front - heels.depth * half
    m.box(foot, heels.y, cap, heels.w, heels.h, heels.depth, accent, root)
    m.box(foot, heels.y + heels.h * half, cap, heels.w + heels.plate, heels.foot, heels.depth + heels.plate, joinery.ivory, root)
  }
  for (const y of hinge.ys) {
    m.box(hinge.x, y, z, ...hinge.size, p.lead, root)
    m.sphere(hinge.x, y, proud, hinge.screw, hinge.screw, hinge.screw, p.brass, root)
  }
  m.box(0, kick.ridge, z, kick.width, kick.height, facing.thick, p.bare, root)
  for (const [x, y, width] of kick.chips) m.box(x, y, front - pull.base, width, facing.inset, facing.inset, p.salt, root)
  m.box(pull.x, pull.y, z, ...pull.surround, p.lead, root)
  m.sphere(pull.x, pull.y, front - pull.z, pull.size, pull.size, pull.size, p.brass, root)
  m.box(pull.x, pull.y, proud, pull.key, pull.key, pull.size, p.brass, root)
  if (home) {
    cottageEmblem(m, root, front - facing.centre, pane.y, frontage === 'amber')
    coir(m, root, front)
  }
  else lites(m, root, front, accent)
}
