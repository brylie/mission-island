import { withdrawnHingeAngle } from '../island-render-settings'
import type { Snapshot } from '../protocol'
import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { distance, type Point } from '../world'
import type { MeshFactory } from '../island-meshes'
import { groundHeight } from '../terrain'
import { assembly } from './garden-room'
import { doorstep as f } from './geometry/cottage-threshold'
import { wardrobeModel as w } from './geometry/starter-furniture'

const { lid: c, locker: s, lamp: a, path: p } = f
const sides = [-1, 1]

export function chestWear(m: MeshFactory, body: TransformNode, top: TransformNode) {
  const feet = assembly(m, 'Brass hasps', (root) => {
    m.box(0, c.railY, 0, ...c.rail, f.cap, root)
    for (const sign of sides) {
      m.box(sign * c.x, c.buckleY, c.faceZ, ...c.buckle, f.coal, root)
      for (const y of c.rivets) m.sphere(sign * c.x, y, c.nailZ, ...c.nail, f.brass, root)
      m.box(sign * c.gripX, c.gripY, 0, ...c.grip, f.rope, root)
      for (const end of sides) m.box(sign * c.fittingX, c.gripY, end * c.fittingZ, ...c.fitting, f.brass, root)
    }
  })
  feet.parent = body
  const bands = assembly(m, 'Sea chest bindings', (root) => {
    for (const sign of sides) m.box(c.x * sign, c.y, c.z, ...c.strap, f.coal, root)
    m.box(0, c.trimY, c.z, ...c.trim, f.barley, root)
  })
  bands.parent = top
  const letter = assembly(m, 'Mara’s note', (root) => {
    m.box(0, c.y, c.z, ...c.paper, f.cream, root)
    for (const sign of sides) m.box(c.foldX * sign, c.foldY, c.foldZ, ...c.fold, f.rope, root).rotation.y = sign * c.angle
    m.cylinder(0, c.sealY, c.z, ...c.seal, c.facets, f.shell, root)
  })
  letter.parent = top
  return letter
}

export function seaLocker(m: MeshFactory, at: Point, y: number, colour: string) {
  const { body, cornice, door, panel, pull } = w
  const wood = m.paintSurface('wood', w.wood)
  const root = assembly(m, 'Oilskin locker', (node) => {
    m.box(0, body.y, 0, ...body.size, wood, node)
    m.box(0, cornice.y, 0, ...cornice.size, wood, node)
    for (const sign of sides) {
      const x = door.x * sign
      m.box(x, door.y, door.z, ...door.size, w.doorWood, node)
      m.box(x, panel.y, panel.z, ...panel.size, colour, node)
      for (const slot of s.slots) m.box(x, slot, s.z, ...s.louvre, f.cap, node).rotation.x = s.tilt
      m.box(sign * pull.x, pull.y, s.z, ...s.plate, f.cap, node)
      m.box(sign * pull.x, pull.y, pull.z, ...pull.size, pull.color, node)
      const foot = s.x - s.splay * sign
      m.sphere(foot, s.bootY, s.toeZ, ...s.boot, f.coal, node)
      m.sphere(foot, s.cuffY, s.backZ, ...s.cuff, f.moss, node)
      m.cylinder(foot, s.rimY, s.backZ, ...s.rim, c.facets, f.barley, node)
      m.cylinder(foot, s.soleY, s.backZ, ...s.lining, c.facets, f.coal, node)
    }
  })
  root.position.set(at.x, y, at.z)
  return root
}

export function porch(m: MeshFactory, chest: TransformNode, locker: TransformNode, side: number) {
  const x = chest.position.x - a.x
  const root = assembly(m, 'Hurricane lamp', (node) => {
    m.box(0, a.hookY, a.wall, ...a.plate, f.coal, node)
    m.box(0, a.hookY, a.hookZ, ...a.hook, f.coal, node)
    m.cylinder(0, a.topY, 0, ...a.top, a.facets, f.cap, node)
    m.cylinder(0, a.footY, 0, ...a.foot, a.facets, f.coal, node)
  })
  root.position.set(x, a.y, a.z)
  const wick = m.cylinder(0, a.wickY, 0, ...a.wick, a.facets, f.cream, root, false)
  const light = new PointLight('Returning light ' + side, new Vector3(x, a.y, a.z - a.offset), m.scene)
  light.range = a.range
  light.includedOnlyMeshes = [...chest.getChildMeshes(), ...locker.getChildMeshes(), ...root.getChildMeshes()]
  light.diffuse = Color3.FromHexString(a.shade)
  let lit: boolean | undefined
  return (eye: Point, hour: number) => {
    const near = distance(eye, chest.position) < a.reach
    root.setEnabled(near)
    locker.setEnabled(near)
    chest.setEnabled(near)
    const start = hour >= a.dusk ? a.dusk : a.rise
    const end = hour >= a.dusk ? a.end : a.sunrise
    const glow = Math.max(0, Math.min(1, (hour - start) * a.fade, (end - hour) * a.fade))
    light.intensity = near ? a.strength * glow : 0
    if (lit === Boolean(glow)) return
    lit = Boolean(glow)
    wick.material = m.paint(lit ? a.shade : f.cream, lit)
  }
}

export function loftWalk(m: MeshFactory) {
  const patches = assembly(m, 'Worn steps between cottages', (root) => {
    let n = 0
    for (let i = 1; i < p.points.length; i++) {
      const [x0, z0] = p.points[i - 1], [x1, z1] = p.points[i]
      const dx = x1 - x0, dz = z1 - z0
      const heading = Math.atan2(dx, dz)
      const count = Math.ceil(Math.hypot(dx, dz) / p.interval)
      for (let j = 0; j < count; j++, n++) {
        const offset = p.jitter * Math.sin(n * p.interval)
        const x = x0 + dx * j / count + offset * Math.cos(heading)
        const z = z0 + dz * j / count - offset * Math.sin(heading)
        const y = groundHeight({ x, z }) + p.level
        const colour = m.paintSurface('stone', p.colors[n % p.colors.length])
        m.sphere(x, y, z, ...p.slab, colour, root).rotation.y = heading + p.roll * Math.cos(n)
        const spread = p.side * sides[n % sides.length]
        m.sphere(x + spread * Math.cos(heading), y, z - spread * Math.sin(heading), ...p.chip, colour, root).rotation.y = heading + p.tilt * n
      }
    }
  })
  m.batchModel(patches)
}

export function swingLids(homeChests: { hinge: TransformNode, note: TransformNode }[], state: Snapshot, factor: number) {
  for (const [i, { hinge, note }] of homeChests.entries()) {
    const withdrawn = state.players.find((player) => player.id === i)?.inventory.length
    note.setEnabled(!withdrawn && !state.greenLife?.penny)
    hinge.rotation.x += ((withdrawn ? withdrawnHingeAngle : 0) - hinge.rotation.x) * factor
  }
}
