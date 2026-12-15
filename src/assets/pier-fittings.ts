import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { ferryTerminal } from '../world'
import { ferryBarrier, ferryYard } from '../worlds/starter/ferry-terminal'
import { ferryGantryModel as gantry, ferryBarrierModel as gate } from './geometry/ferry-terminal-model'
import { approach as a, waitingRoom } from './geometry/packet-office'
import { assembly } from './garden-room'
import { paintedStock } from './painted-stock'

const half = 0.5
const across = [-1, 1]

// Leave the driving envelope and the full height of the chase camera clear.
function crossing(m: MeshFactory, root: TransformNode) {
  const { x, z, width } = ferryTerminal
  const head = z + gantry.offsetZ
  const y = gantry.crossbeam.y - gantry.crossbeam.size[1] * half
  for (const sign of across) {
    const post = x + sign * gantry.uprights.x
    const cap = post - sign * a.bracket * half
    m.box(post, a.base * half, head, a.flange, a.base, a.flange, a.iron, root)
    m.box(post, a.base, head, a.flange + a.plate, a.cap, a.flange + a.plate, a.rust, root)
    m.box(cap, y - a.bracket * half, head, a.knee, a.bracket * Math.SQRT2, a.knee, a.iron, root).rotation.z = sign * Math.PI * half * half
    for (const row of a.rivets) {
      for (const side of across) {
        const at = head + a.flange * half
        m.cylinder(post + side * a.rivet, row, at, a.nail, a.nail, a.plate, a.sides, a.bolt, root).rotation.x = half * Math.PI
      }
    }
    const l = gantry.lamps
    const lamp = x + sign * l.x
    m.box(lamp, y, head + l.z, l.size[0] + a.light, a.rim, l.size[2] + a.light, a.iron, root)
    m.box(lamp, l.y, head + l.z * half, l.size[0] + a.rim, l.size[1] + a.light, a.plate, a.rust, root)
    const end = x + sign * (width * half - gate.postInset)
    m.box(end, ferryBarrier.height, z, a.brace, a.cap, a.brace, a.iron, root)
    const mount = z + ferryBarrier.thickness * half
    m.box(end, gate.arm.centerY, mount, a.brace, a.socket, a.plate, a.iron, root)
    m.cylinder(end, gate.arm.centerY, mount + a.plate, a.hinge, a.hinge, a.cap, a.sides, a.rust, root).rotation.x = half * Math.PI
    m.cylinder(end, gate.arm.centerY, mount + a.cap, a.pin, a.pin, a.bevel, a.sides, a.white, root).rotation.x = half * Math.PI
  }
  const { sign } = gantry
  for (const side of across) {
    const top = sign.y + side * sign.size[1] * half
    m.box(x, top, head + sign.z, sign.size[0] + a.rim, a.rim, a.knee, a.pine, root)
  }
}

function threshold(m: MeshFactory, root: TransformNode) {
  const { site } = waitingRoom
  const edge = site.z + site.d * half
  const strip = ferryYard.minZ - edge
  const width = site.w / a.flags
  for (let i = 0; i < a.flags; i++) {
    const x = site.x - site.w * half + (i + half) * width
    m.box(x, a.lift - a.sleeper * half, edge + strip * half, width - a.seam, a.sleeper, strip, a.edge, root)
  }
  const { grate: g } = a
  const x = ferryYard.maxX - g.side
  const length = g.depth / g.bars
  for (const z of [ferryYard.minZ + g.tip, ferryYard.maxZ - g.tip]) {
    m.box(x, g.y, z, g.width, g.cap, g.depth, a.iron, root, false)
    for (let i = 0; i < g.bars; i++) m.box(x, g.y + g.cap, z + (i + half) * length - g.depth * half, g.width, g.cap, g.step, g.colour, root, false)
  }
}

export function pierFittings(m: MeshFactory) {
  assembly(m, 'Old quay · hinge, iron shoes and drains', (root) => {
    crossing(m, root)
    threshold(m, root)
    paintedStock(root)
  })
}
