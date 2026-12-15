import { farmShade, meadowFloor } from './pasture-site'
import { calendarRate } from '../weather'
import type { Snapshot } from '../protocol'
import type { WildlifeFrame } from '../wildlife'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { batchJoint } from '../animals/joint-batch'
import type { MeshFactory } from '../island-meshes'
import { groundHeight } from '../terrain'
import { patches } from './contact-shade'
import { croft as c, meadow } from './geometry/pasture'
import type { Pasture } from '../simulation/pasture'

function hurdle(m: MeshFactory, shade: ShaderMaterial, index: number) {
  const post = meadow.calls[index]
  const sign = index ? 1 : -1
  const root = new TransformNode('Bell above the ' + post.name + ' grass', m.scene)
  const contact = patches()
  const across = c.run * c.middle
  m.box(0, c.top, 0, ...c.upright, c.timber, root)
  m.box(0, c.height, 0, ...c.crown, c.sap, root)
  m.box(0, c.reach - c.arm, 0, ...c.vane, post.paint, root)
  m.box(0, c.reach - c.off, 0, ...c.ring, c.tie, root)
  for (const x of [0, across, c.run]) {
    if (x) m.box(sign * x, c.dip, 0, ...c.stud, x === across ? c.grain : c.timber, root)
    contact.add(sign * x, c.plateY, 0, c.half, c.half, c.shade)
    for (const y of c.rails) m.sphere(sign * x, y, c.face, ...c.nails, c.end, root)
  }
  for (const y of c.rails) m.box(sign * across, y, c.step, ...c.rail, y === c.rails[0] ? c.grain : c.sap, root)
  m.box(sign * c.arm, c.reach, 0, ...c.brace, c.timber, root)
  m.cylinder(sign * c.over, c.reach, 0, ...c.strap, c.end, root).rotation.x = Math.PI * c.middle
  batchJoint(m, root)
  contact.draw(m, shade, 'Old fence feet').parent = root
  root.position.set(post.x, groundHeight(post), post.z)

  const bell = new TransformNode('Farm bell', m.scene)
  m.cylinder(0, c.tooth, 0, ...c.bow, c.patina, bell)
  m.cylinder(0, c.neck, 0, ...c.cap, c.brass, bell)
  m.cylinder(0, c.body, 0, ...c.dome, c.brass, bell)
  m.cylinder(0, c.skirt, 0, ...c.edge, c.lip, bell)
  m.sphere(0, c.chin, 0, ...c.jaw, c.end, bell)
  batchJoint(m, bell)
  bell.parent = root
  bell.position.set(sign * c.over, c.bearing, 0)
  const sash = m.box(0, c.axis, c.endZ, ...c.ribbon, post.paint, root)

  return (time: number, elapsed: number, field?: Pasture) => {
    const current = field?.side === index
    const sounded = (field?.side ?? field?.lastBell) === index
    bell.rotation.z = sounded ? Math.sin(c.peal * elapsed) * c.swing * Math.exp(-elapsed * c.damp) : 0
    sash.position.y = current ? c.reach : c.axis
    sash.rotation.z = (current ? sign * c.bearing : -sign * c.off) + c.fray * Math.sin(time + index)
  }
}

export function vergeBells(m: MeshFactory, shade: ShaderMaterial) {
  const posts = meadow.calls.map((_, i) => hurdle(m, shade, i))
  farmShade(m, shade)
  const turf = meadowFloor(m)
  return ({ time, farmTime, pasture }: WildlifeFrame, state?: Snapshot) => {
    const field = state ? state.greenLife?.pasture : pasture
    const elapsed = ((state?.islandTime ?? farmTime ?? time) - (field?.rang ?? -Infinity)) / calendarRate(state?.dayMinutes)
    turf(field?.grass)
    for (const post of posts) post(time, Math.max(0, elapsed), field)
  }
}
