import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { ferryStages, type FerryRepair } from '../ferry-repair'
import { distance, type Point } from '../world'
import { assembly } from './garden-room'
import { waitingRoom as t } from './geometry/packet-office'
import { keptParts, mortises } from './kept-parts'
import { ticketRoom } from './ticket-room'
import { stormBrace, lifeBelt, closed, ledge } from './packet-shutters'
import { windowWork } from './fare-press'
import { harbourColours } from './quay-colours'
import { regatta } from './geometry/quay'
import { oars, rails, signalRack } from './packet-signals'
import { pierFittings } from './pier-fittings'
import { paintedStock } from './painted-stock'

const half = 0.5
const { site, glow: g } = t
const boarded = 0
const braced = 1

const lantern = regatta.lantern
const bracket = { x: t.door.x, y: lantern.level, z: t.site.d * half + lantern.out }

function entrance(m: MeshFactory, root: TransformNode, glass: StandardMaterial) {
  const { x, y, z } = bracket
  const { trim, cap, post, sides } = lantern
  m.box(x, y, z - lantern.out, trim, trim, post, regatta.sleeve, root)
  m.box(x, y + trim, z - lantern.out * half, post, post, lantern.out + post, regatta.sleeve, root)
  m.box(x, y + trim, z - lantern.out, post, trim + post, post, regatta.sleeve, root)
  m.cylinder(x, y, z, ...lantern.body, sides, glass, root, false)
  m.cylinder(x, y + trim, z, ...lantern.hat, sides, regatta.sleeve, root)
  m.cylinder(x, y - trim, z, trim, trim + cap, cap, sides, regatta.sleeve, root)
}

export function packetOffice(m: MeshFactory, paving: AbstractMesh) {
  function fixture(label: string, draw: (root: TransformNode) => void) {
    const node = assembly(m, label, (root) => {
      draw(root)
      paintedStock(root)
    })
    node.position.set(site.x, 0, site.z)
    return node
  }
  pierFittings(m)
  const lamp = new StandardMaterial('Night crossing', m.scene)
  const colour = Color3.FromHexString(g.wick)
  lamp.diffuseColor.copyFrom(colour)
  lamp.emissiveColor.setAll(g.dim)
  const glass = new StandardMaterial('Clerk’s door', m.scene)
  glass.diffuseColor = Color3.FromHexString(t.pane.glint)
  glass.emissiveColor.setAll(g.dim)
  const room = fixture('Old packet office', (root) => {
    ticketRoom(m, root, glass)
    entrance(m, root, lamp)
    rails(m, root)
    oars(m, root)
    mortises(m, root)
    ledge(m, root)
    lifeBelt(m, root)
  })
  const cross = fixture('Waiting out the storm', (root) => stormBrace(m, root))
  const shutter = fixture('Closed for fitting', (root) => closed(m, root))
  const shelf = fixture('Ready for the mail boat', (root) => windowWork(m, root, lamp))
  const parts = keptParts(m)
  const play = signalRack(m, room)
  const at = new Vector3(site.x + (t.opening + t.ticket.penX) * half, g.at, site.z + g.spot)
  const light = new PointLight('Closing book', at, m.scene)
  light.includedOnlyMeshes = [...room.getChildMeshes(), ...shelf.getChildMeshes()]
  light.diffuse = Color3.FromHexString(g.flame)
  light.range = g.range
  light.setEnabled(false)
  const point = new Vector3(site.x + bracket.x, bracket.y, site.z + bracket.z + lantern.inside)
  const porch = new PointLight('Last ticket', point, m.scene)
  porch.includedOnlyMeshes = [paving]
  porch.diffuse = Color3.FromHexString(regatta.on)
  porch.range = regatta.throw
  porch.setEnabled(false)
  const flags = harbourColours(m)
  let open = false
  function set(repair: FerryRepair) {
    open = repair.stage === ferryStages.length
    cross.setEnabled(repair.stage === boarded)
    shutter.setEnabled(repair.stage <= braced)
    shelf.setEnabled(repair.stage > braced)
    parts(repair)
    play(repair)
  }
  function shine(daylight: number, camera: Point, time: number, choices?: readonly number[]) {
    const level = Math.min(1, Math.max(0, (g.high - daylight) / (g.high - g.low)))
    flags(open, choices ?? regatta.defaults, time, level, camera)
    const lit = open && level > 0 && distance(camera, site) < g.near
    if (lit !== light.isEnabled()) light.setEnabled(lit)
    if (lit !== porch.isEnabled()) porch.setEnabled(lit)
    porch.intensity = regatta.amber * level
    light.intensity = g.power * level
    colour.scaleToRef(lit ? g.high * level : g.dim, glass.emissiveColor)
    colour.scaleToRef(lit ? g.night * level : g.dim, lamp.emissiveColor)
  }
  return { set, shine }
}
