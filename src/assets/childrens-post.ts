import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { drawings as d } from './geometry/childrens-post'
import { civic as c } from './geometry/civic'
import { joinery } from './geometry/starter-house'
import type { Postbook } from '../island-post'

type Picture = 'weather' | 'garden' | 'tea' | 'leaves' | 'cups'
type Line = readonly (readonly [number, number])[]
const half = 0.5
const across = [-1, 1]
const circle = Math.PI + Math.PI

function paper(ctx: CanvasRenderingContext2D) {
  function bead(x: number, y: number, r: number, dye: string, ry = r) {
    ctx.fillStyle = dye
    ctx.beginPath()
    ctx.ellipse(x, y, r, ry, 0, 0, circle)
    ctx.fill()
  }
  function line(points: Line, dye: string, width: number = d.width) {
    ctx.strokeStyle = dye
    ctx.lineWidth = width
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.stroke()
  }
  function frog() {
    const f = d.frog
    line(f.reeds, d.pond)
    line(f.fly, d.white)
    for (const side of across) {
      ctx.save()
      if (side < 0) {
        ctx.translate(d.edge, 0)
        ctx.scale(side, 1)
      }
      line(f.foot, d.pond, d.width / half)
      line(f.finger, d.pond)
      ctx.restore()
    }
    for (const [x, y, w, h] of [f.body, f.face]) bead(x, y, w, d.pond, h)
    bead(f.body[0], f.body[1], f.body[2] * half, d.chalk, f.body[3] * half)
    for (const x of f.eyes) {
      bead(x, f.lid, f.eye, d.pond)
      bead(x, f.lid, f.iris, d.white)
      bead(x + f.glint, f.lid - f.glint, f.pupil, d.slate)
      bead(x, f.lid - f.pupil, f.glint, d.white)
    }
    for (const x of f.cheek) bead(x, f.mouth[0][1], f.blush, d.berry)
    line(f.mouth, d.slate)
  }
  function ford() {
    const f = d.ford
    line(f.sky, d.pond)
    line(f.road, d.sun)
    line(f.water, d.sky, d.width / half)
    for (const [x, y] of f.stones) bead(x, y, d.width, d.chalk, d.width * half)
    line(f.willow, d.pond)
    line(f.cloud, d.white)
    for (const [x, y] of f.rain) line([[x, y], [x - d.width, y + d.width / half]], d.sky)
  }
  function painting(picture: Picture) {
    ctx.fillStyle = d.slate
    ctx.fillRect(0, 0, d.edge, d.edge)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    if (picture === 'garden') frog()
    if (picture === 'weather') ford()
    if (picture === 'tea') {
      const t = d.harbour
      bead(...t.sun, d.sun)
      line(t.gull, d.white)
      line(t.boat, d.berry)
      line(t.sail, d.white)
      line(t.pennant, d.sun)
      line(t.bows, d.white)
      line(t.water, d.sky)
    }
    if (picture === 'leaves') {
      const { leaf: l } = d
      line(l.stem, d.pond)
      line(l.shaft, d.white)
      line(l.blade, d.pond)
      line(l.soil, d.sun)
      for (const [x, y] of l.pollen) bead(x, y, d.width, d.sun)
    }
    if (picture === 'cups') {
      const v = d.cups
      for (const [x, y] of v.positions) {
        const edge = x + v.edge
        bead(edge, y, v.handle, d.white)
        bead(edge, y, v.spoon, d.slate)
        bead(x, y, v.edge, d.white)
        bead(x, y, v.well, d.tea)
        bead(x - v.berry, y - v.berry, v.tea, d.gold)
      }
    }
    const rng = seededRandom(d.seed)
    ctx.globalAlpha = d.scuff
    for (let i = 0; i < d.grit; i++) bead(rng() * d.edge, rng() * d.edge, rng() * d.width * half, d.specks[i % d.specks.length])
    ctx.globalAlpha = 1
  }
  return painting
}

// Share the drawing and state in the island and the freestanding house
// study. Only redraw when an actual handoff changes the picture.
export function replySlate(m: MeshFactory, root: TransformNode, front: number, school: boolean) {
  const n = c.school.slate
  const { x, y, width: w, height: h } = school ? n : c.clinic.slate
  const backing = front + (school ? 0 : c.clinic.slate.inset)
  const z = backing - n.rack
  const width = w * half, height = h * half
  if (!school) {
    // Pack the centre panel out from the recessed battens, past the
    // continuous stone plinth that wraps the building.
    const inset = c.clinic.window.depth
    m.box(x, y, front + inset * half, w, h, inset, n.grain, root)
  }
  const tag = new DynamicTexture('Under the porch', d.edge, m.scene, true)
  const paint = paper(tag.getContext() as CanvasRenderingContext2D)
  const chalkboard = new StandardMaterial('Village chalk', m.scene)
  chalkboard.diffuseTexture = tag
  chalkboard.specularColor.setAll(0)
  chalkboard.emissiveColor.setAll(d.wink)
  m.box(x, y, backing - n.lip, w + n.lip, h + n.lip, n.lip, n.frame, root)
  for (const end of across) m.box(x, y + end * height, z, w + n.lip, n.lip, n.rack, n.grain, root)
  m.surface('Reply on the slate', [x - width, y - height, z, x + width, y - height, z, x + width, y + height, z, x - width, y + height, z], [...joinery.signIndices], chalkboard, root, [0, 0, 1, 0, 1, 1, 0, 1])
  let last: Picture | undefined
  function reply(round?: Postbook['last']) {
    const next = school ? round === 'garden' || round === 'weather' ? round : 'leaves' : round === 'tea' ? 'tea' : 'cups'
    if (last === next) return
    last = next
    paint(next)
    tag.update()
  }
  reply()
  return reply
}
