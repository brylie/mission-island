import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { cabTrim as c, type RoadCab } from './geometry/road-cab'
import { fleetPaint, type VehicleBodywork } from './vehicle-kit'

const sides = [-1, 1] as const
const half = 0.5
const across = 2

// Rolled-down side windows leave faces clear. The angled windscreen and
// backlight can be looked through from either side. They never cast a shadow.
function glaze(m: MeshFactory, root: TransformNode, cab: RoadCab) {
  const { pane, pillar } = c
  const { width, back, top, sill, front, brow } = cab
  const glass = new StandardMaterial('Sea glass', m.scene)
  glass.diffuseColor = Color3.FromHexString(pane.tint)
  glass.specularColor = Color3.FromHexString(pane.gloss)
  glass.specularPower = pane.focus
  glass.alpha = pane.opacity
  const y = (top + sill) * half
  const rise = top - sill
  const run = front - brow
  const span = (width - pillar.width) * across
  m.box(0, y, back + pane.inset, span, rise, pane.depth, glass, root, false)
  const screen = m.box(0, y, (front + brow) * half - pane.inset, span, Math.hypot(run, rise), pane.depth, glass, root, false)
  screen.rotation.x = -Math.atan2(run, rise)
  // Place the parked blades on the actual outer face of either rake.
  const w = c.wiper
  const onGlass = (h: number) => front - pane.inset - h * run / rise + w.proud
  for (const sign of sides) {
    const centre = sign * width * half
    const base = new Vector3(centre + w.pivot * width, sill + w.base, onGlass(w.base))
    const blade = new Vector3(centre, sill + w.up, onGlass(w.up))
    const delta = base.subtract(blade)
    const mid = Vector3.Center(base, blade)
    m.box(base.x, base.y, base.z, w.hub, w.hub, w.tongue, fleetPaint.frame, root)
    m.box(blade.x, blade.y, blade.z, w.span * width, w.rubber, w.tongue, fleetPaint.rubber, root)
    const arm = m.box(mid.x, mid.y, mid.z + w.rod, w.rod, delta.length(), w.rod, fleetPaint.bumper, root)
    Quaternion.FromUnitVectorsToRef(Vector3.Up(), delta.normalize(), arm.rotationQuaternion = Quaternion.Identity())
  }
}

function steering(m: MeshFactory, root: TransformNode, cab: RoadCab) {
  const { seat } = cab
  const w = c.wheel
  const x = -seat.x, y = seat.y + w.y, z = seat.z + w.z
  const rim = CreateTorus('Steering wheel', w, m.scene)
  rim.parent = root
  rim.position.set(x, y, z)
  rim.material = m.paint(fleetPaint.rubber)
  rim.rotation.x = w.tilt
  rim.isPickable = false
  m.box(x, y, z, w.diameter, w.spoke, w.spoke, fleetPaint.brightTrim, root)
  m.box(x, y, z, w.hub, w.hub, w.hub, fleetPaint.frame, root)
  m.box(x, y - w.pitch * w.stem * half, z + w.stem * half, w.hub, w.hub, w.stem, fleetPaint.frame, root).rotation.x = w.pitch
}

function lowerCab(m: MeshFactory, root: TransformNode, cab: RoadCab, finish: string) {
  const { width, back, front, sill, seat, trim } = cab
  const { floor, pillar, backrest } = c
  const y = sill - floor.drop
  const span = (width - floor.trim) * across
  const length = front - back - floor.plank
  m.box(0, y - floor.depth * half, back + length * half, span, floor.depth, length, fleetPaint.frame, root)
  m.box(0, sill - floor.drop * half, back + floor.rear * half, width * across, floor.drop, floor.rear, finish, root)
  for (const sign of sides) {
    const x = sign * seat.x
    m.box(x, y + floor.cushion * half, seat.z, backrest.width, floor.cushion, floor.pad, trim, root)
    m.box(sign * (width - pillar.width), sill - floor.drop * half, back + length * half, floor.trim, floor.drop, length, fleetPaint.frame, root)
  }
}

export function buildRoadCab(m: MeshFactory, root: TransformNode, { panel }: VehicleBodywork, cab: RoadCab, finish: string) {
  const { width, back, top, sill, front, brow, seat, trim } = cab
  const { pillar, brow: rim, backrest: rest, seal, dash } = c
  lowerCab(m, root, cab, finish)
  const mid = (sill + top) * half
  const height = top - sill
  const span = width * across
  for (const sign of sides) {
    const x = sign * (width - pillar.width * half)
    panel('Windscreen pillar', pillar.width * half, [
      [front - pillar.foot, sill],
      [front, sill],
      [brow, top],
      [brow - pillar.rake, top],
    ], finish, x)
    m.box(x, mid, back + pillar.back * half, pillar.width, height, pillar.back, finish, root)
    m.box(x, top - rim.height * half, (brow - pillar.rake + back + pillar.back) * half, pillar.width, rim.height, brow - pillar.rake - back - pillar.back, fleetPaint.roofCream, root)
    m.box(x, sill + seal.height * half, (front - pillar.foot + back + pillar.back) * half, pillar.width, seal.height, front - pillar.foot - back - pillar.back, fleetPaint.frame, root)
    const cushion = m.box(sign * seat.x, sill + rest.lift, seat.z - rest.rear, rest.width, rest.height, rest.depth, trim, root)
    cushion.rotation.x = rest.lean
    m.box(sign * seat.x, sill + rest.lift + rest.height * half, seat.z - rest.rear + rest.lean * rest.height * half, rest.width, rest.welting, rest.depth, fleetPaint.roofCream, root)
  }
  for (const z of [back + rim.inset, brow - rim.inset]) {
    m.box(0, top - rim.height * half, z, span - across * pillar.width, rim.height, rim.depth, finish, root)
  }
  m.box(0, sill + seal.height * half, back + seal.depth * half, span, seal.height, seal.depth, fleetPaint.frame, root)
  m.box(0, sill + dash.lift * half, front - dash.inset, span - pillar.width * across, dash.lift, dash.depth, fleetPaint.frame, root)
  const mirror = c.rearview
  const post = brow - mirror.depth
  m.box(mirror.x, top - mirror.drop * half, post, mirror.strip, mirror.drop, mirror.strip, fleetPaint.frame, root)
  const frame = m.box(mirror.x, top - mirror.drop, post, mirror.breadth, mirror.height, mirror.thickness, fleetPaint.frame, root)
  frame.rotation.y = mirror.tilt
  // A sibling survives batching the steel bracket into the other trim.
  const x = mirror.x - mirror.thickness * half * Math.sin(mirror.tilt)
  const z = post - mirror.thickness * half * Math.cos(mirror.tilt)
  m.box(x, top - mirror.drop, z, mirror.breadth - mirror.rim, mirror.height - mirror.rim, mirror.rim, fleetPaint.doorGlass, root).rotation.y = mirror.tilt
  steering(m, root, cab)
  glaze(m, root, cab)
}

// The folded edge and the well use the same axle stations as the tyres.
// Keep the arc hollow. A single convex end cap would cover the entire wheel.
export function wing({ panel }: VehicleBodywork, side: number, x: number, z: number, radius: number, depth: number, finish: string, limit = Infinity) {
  const { arch: a } = c
  function at(angle: number, lift: number): [number, number] {
    return [z + Math.sin(angle) * (radius + lift), Math.min(limit, radius + Math.cos(angle) * (radius + lift))]
  }
  for (let i = 0; i < a.sections; i++) {
    const start = a.sweep * (across * i / a.sections - 1)
    const end = a.sweep * (across * (i + 1) / a.sections - 1)
    const outside = depth * half + a.trim
    panel('Wheel arch', outside, [at(start, a.inside), at(end, a.inside), at(end, a.outer), at(start, a.outer)], finish, side * x)
    panel('Turned mudguard lip', a.trim, [at(start, a.inside), at(end, a.inside), at(end, a.lip), at(start, a.lip)], fleetPaint.frame, side * (x + outside))
  }
}

export function countryTread(m: MeshFactory, wheel: TransformNode, radius: number, depth: number) {
  const t = c.tyre
  const diameter = radius * across * t.crown
  m.cylinder(0, 0, 0, diameter, diameter, depth * t.shoulder, t.steps, fleetPaint.rubber, wheel).rotation.z = Math.PI * half
  for (const sign of sides) {
    const taper = depth * (1 - t.shoulder) * half
    m.cylinder(sign * (depth - taper) * half, 0, 0, diameter * t.edge, diameter, taper, t.steps, fleetPaint.rubber, wheel).rotation.z = -sign * Math.PI * half
    for (let i = 0; i < t.steps; i++) {
      const angle = (i + half * sign * half) * Math.PI * across / t.steps
      const r = radius * (1 - t.depth * half)
      const block = m.box(depth * sign * t.offset, Math.cos(angle) * r, Math.sin(angle) * r, depth * t.width, radius * t.depth, radius * t.step, t.shade, wheel)
      block.rotation.x = angle
      block.rotate(Vector3.Up(), sign * t.angle)
    }
  }
}
