import { withdrawnHingeAngle } from '../island-render-settings'
import type { Snapshot } from '../protocol'
import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { distance, type Point } from '../world'
import type { MeshFactory } from '../island-meshes'
import { assembly } from './garden-room'
import { quarterTurnRadians } from '../math/angles'
import { cottageWalk, doorstep as f } from './geometry/cottage-threshold'
import { wardrobeModel as w } from './geometry/starter-furniture'

const { lid: c, locker: s, lamp: a } = f
const sides = [-1, 1]

export function chestWear(m: MeshFactory, body: TransformNode, top: TransformNode, side: number) {
  const feet = assembly(m, 'Brass hasps', (root) => {
    const b = c.badge
    function stamp(z: number, diameter: number, colour: string) {
      m.cylinder(0, b.y, z, diameter, diameter, b.plate, c.facets, colour, root).rotation.x = quarterTurnRadians
    }
    const panel = b.z - b.plate
    const dye = panel - b.plate
    stamp(b.z, b.rim, f.cap)
    stamp(panel, b.face, b.tint[side])
    if (side) {
      for (const sign of sides) m.box(0, b.y, dye, b.mark, b.strip, b.plate, b.ink, root).rotation.z = sign * quarterTurnRadians * b.point / b.strip
    }
    else stamp(dye, b.inner, b.ink)
    m.box(0, b.wave, dye, b.length, b.depth, b.plate, b.ink, root)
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

export function seaLocker(m: MeshFactory, at: Point, y: number, colour: string, boots: boolean) {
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
      if (!boots) continue
      const ground = cottageWalk.paving.height - y
      const foot = s.x - s.splay * sign
      m.sphere(foot, ground + s.bootY, s.toeZ, ...s.boot, f.coal, node)
      m.sphere(foot, ground + s.cuffY, s.backZ, ...s.cuff, f.moss, node)
      m.cylinder(foot, ground + s.rimY, s.backZ, ...s.rim, c.facets, f.barley, node)
      m.cylinder(foot, ground + s.soleY, s.backZ, ...s.lining, c.facets, f.coal, node)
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
  // Reserve the first light slots for the sky, sun and player equipment.
  light.shadowEnabled = false
  light.renderPriority = -1
  light.setEnabled(false)
  light.diffuse = Color3.FromHexString(a.shade)
  let lit: boolean | undefined
  return (eye: Point, hour: number, porchWeight: number) => {
    const near = distance(eye, chest.position) < a.reach
    root.setEnabled(near)
    locker.setEnabled(near)
    chest.setEnabled(near)
    const start = hour >= a.dusk ? a.dusk : a.rise
    const end = hour >= a.dusk ? a.end : a.sunrise
    const glow = Math.max(0, Math.min(1, (hour - start) * a.fade, (end - hour) * a.fade))
    const fade = Math.min(1, Math.max(0, 1 - (distance(eye, root.position) - a.fadeAt) / a.tail))
    light.intensity = a.strength * glow * fade * porchWeight
    if (light.isEnabled() !== Boolean(light.intensity)) light.setEnabled(Boolean(light.intensity))
    if (lit !== Boolean(glow)) {
      lit = Boolean(glow)
      wick.material = m.paint(lit ? a.shade : f.cream, lit)
    }
    return Boolean(light.intensity)
  }
}

// The valley moon, sky and sun can leave only one slot on a standard
// surface. Fade out at the midline instead of swapping the lamps at full power.
export function lightHomes(porches: ReturnType<typeof porch>[], homes: readonly { chest: Point }[], eye: Point, hour: number, reserved: boolean) {
  const first = distance(eye, homes[0].chest), next = distance(eye, homes[1].chest)
  const weight = reserved ? 0 : Math.min(1, Math.abs(next - first) / a.turn)
  const amber = porches[0](eye, hour, first < next ? weight : 0)
  const blue = porches[1](eye, hour, next < first ? weight : 0)
  return amber || blue
}

export function swingLids(homeChests: { hinge: TransformNode, note: TransformNode }[], state: Snapshot, factor: number) {
  for (const [i, { hinge, note }] of homeChests.entries()) {
    const withdrawn = state.players.find((player) => player.id === i)?.inventory.length
    note.setEnabled(!withdrawn && !state.greenLife?.penny)
    hinge.rotation.x += ((withdrawn ? withdrawnHingeAngle : 0) - hinge.rotation.x) * factor
  }
}
