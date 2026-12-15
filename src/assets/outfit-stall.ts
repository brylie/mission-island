import { paintedStock } from './painted-stock'
import { counterFitting, marketCover } from '../outfitter-site'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MeshFactory } from '../island-meshes'
import { shopTopFit } from './geometry/shop-top-fit'
import { buildTopBody } from './shop-tops'
import { shopTops } from '../wardrobe-stock'
import { sweptDetail, type SweepPoint } from './crew-shapes'
import { facetBatch, type Corner } from './stone-facets'
import { outfitter } from './geometry/outfitter'
import { quarterTurnRadians } from '../math/angles'
import { sitePropGeometry } from './geometry/site-props'
import { buildHat } from './shop-hats'
import { moonpoolBucket } from './geometry/shop-headwear'

const { color: c, garment: g, rail: r, counter, frame, bundle } = outfitter
const half = 0.5
const sides = [-1, 1]
const { body, positions } = sitePropGeometry.crates
type Bank = ReturnType<typeof facetBatch>

function rgb(dye: string): Corner {
  const { r, g, b } = Color3.FromHexString(dye)
  return [r, g, b]
}

function sweater(m: MeshFactory, root: TransformNode, bank: Bank, origin: Corner, index: number) {
  const [x, y, z] = origin
  const id = g.stock[index]
  const { color, trim, detail } = shopTops[id]
  const wool = rgb(color), cuff = rgb(id === 'beacon-top' ? trim : detail)
  const lean = index ? g.sway : -g.sway
  const wire = new TransformNode('Hanging by the neck', m.scene)
  wire.parent = root
  wire.position.set(x, y - g.collar, z)
  wire.rotation.set(-lean, -g.bend, lean)
  const shirt = new TransformNode('Empty ' + id, m.scene)
  shirt.parent = wire
  shirt.scaling.set(...g.compressed)
  shirt.position.y = -shopTopFit.body.neckline.at(-1)![0] * g.compressed[1]
  buildTopBody(m, id, shirt)
  // The sleeve turns away from the seam as it falls. Place both cuffs
  // with the same lean and fabric colours as the moving costume.
  for (const arm of sides) {
    let last: Corner[] | undefined
    for (const [drop, extent, depth, ribbed] of g.arms) {
      const row = g.shell.map(([u, v]): Corner => {
        const across = arm * extent + u * depth
        const fall = drop - g.collar
        return [x + across + lean * fall, y - drop + across * lean, z + depth * v + across * g.bend + fall * lean]
      })
      if (last) {
        for (const [i, start] of last.entries()) {
          const next = (i + 1) % last.length
          bank.face([start, last[next], row[next], row[i]], ribbed ? cuff : wool)
        }
      }
      else bank.face([...row].reverse(), wool)
      last = row
    }
    if (last) bank.face(last, cuff)
  }
}

function hangers(m: MeshFactory, root: TransformNode, x: number, z: number, wall: number) {
  const bank = facetBatch()
  const run = z - wall
  const peg = m.cylinder(x, r.y, z, r.diameter, r.diameter, r.width, r.spans, c.beam, root)
  peg.rotation.z = quarterTurnRadians
  for (const sign of sides) {
    const end = x + r.seat * sign
    m.box(end, r.y, wall, ...r.plate, c.shade, root)
    m.box(end, r.y, wall + run * half, r.bracket, r.bracket, run + r.inset, c.brass, root)
  }
  for (const [i, center] of r.centers.entries()) {
    const point = x + center
    const hook = r.hookPath.map(([u, d]): SweepPoint => [point, r.y - d, z + u, r.rod * half, r.rod * half])
    sweptDetail(m, root, 'Bent wire hanger', c.brass, hook, [1, 0, 0], r.spans)
    sweater(m, root, bank, [point, r.y, z], i)
  }
  bank.mesh(m, 'Sleeves', m.paint('#ffffff'), root)
}

function chest(m: MeshFactory, root: TransformNode, x: number, y: number, z: number) {
  const [width, height, depth] = body
  const bottom = y - height * half
  const wood = m.paintSurface('wood', c.beam)
  const front = z + depth * half
  m.box(x, y, z, width - frame.trim, height, depth - frame.trim, wood, root)
  const space = (height - frame.cap - frame.bottom) / frame.slats
  for (let k = 0; k < frame.slats; k++) {
    m.box(x, bottom + frame.bottom + (k + half) * space, front, width - frame.rail, space - frame.mortise, frame.trim, k % sides.length ? c.lath : c.trim, root)
  }
  for (const sign of sides) {
    const dy = sign * (height - frame.cap) * half
    m.box(x, y + dy, z, width, frame.rail, depth + frame.trim, c.shade, root)
    const end = x + sign * (width - frame.corner) * half
    m.box(end, y, front, frame.corner, height, frame.rail, c.beam, root)
    m.sphere(end, y + dy, front + frame.trim * half, frame.zinc, frame.zinc, frame.zinc, c.brass, root)
    m.box(x, bottom, z + sign * frame.pin, width - frame.corner, frame.feet, frame.feet, wood, root)
  }
  m.box(x, y + frame.trim, front + frame.trim * half, frame.lip, frame.rail, frame.zinc, c.seam, root)
}

function stillLife(m: MeshFactory, root: TransformNode, cloth: string) {
  const [seat,, cap] = positions
  const above = seat.y + body[1] * half
  for (const [k, dye] of [...bundle.patches, cloth].entries()) {
    const y = above + (k + half) * bundle.top
    const width = body[0] - bundle.neck - bundle.band * k
    m.box(seat.x, y, seat.z, width, bundle.top, bundle.fold, dye, root)
    m.cylinder(seat.x, y, seat.z + bundle.end, bundle.top, bundle.top, width, r.spans, dye, root).rotation.z = quarterTurnRadians
    m.box(seat.x + bundle.label, y, seat.z + bundle.end + bundle.top * half, bundle.band, bundle.top, bundle.band, c.sail, root)
  }
  // The actual wearable has its origin on the face. Work back from the
  // underside of its brim to set the hat down on a finished wooden lid.
  const hat = new TransformNode('Moonpool on display', m.scene)
  const top = cap.y + body[1] * half
  hat.parent = root
  hat.position.set(cap.x, top - moonpoolBucket.profile[0][0] * outfitter.hat.scale, cap.z)
  hat.scaling.setAll(outfitter.hat.scale)
  hat.rotation.y = outfitter.hat.turn
  buildHat(m, 'moon-hat', hat)
}

export function outfitStall(m: MeshFactory, root: TransformNode, cloth: string) {
  for (const { x, y, z } of positions) chest(m, root, x, y, z)
  stillLife(m, root, cloth)
  const { x: left, mount } = counterFitting
  const back = counter.back + mount
  const { cap } = outfitter
  const { w, h, d } = marketCover
  const face = mount + r.wall + d
  m.box(left, h - cap.skin * half, face - d * half, w, cap.skin, d, c.tide, root)
  const strip = w / cap.fluting
  for (let j = 0; j < cap.fluting; j++) {
    const dye = j % sides.length ? c.tide : c.sail
    const x = left - w * half + (j + half) * strip
    m.box(x, h - cap.fall * half, face, strip, cap.fall, cap.drip, dye, root)
  }
  for (const sign of sides) {
    const x = left + sign * r.seat
    m.box(x, h - cap.skin - cap.rail * half, face - d * half, cap.rail, cap.rail, d, c.beam, root)
    m.box(x, (h + r.y) * half, mount + r.z, cap.rail, h - r.y, cap.rail, c.brass, root)
  }
  const top = counter.shelf
  for (const sign of sides) m.box(left + sign * counter.side, top * half, back, counter.post, top, counter.post, c.tide, root)
  m.box(left, top, back, ...counter.timber, c.lath, root)
  for (const [k, dye] of bundle.bolts.entries()) {
    const x = left - k * bundle.roll, y = top + counter.timber[1] * half + bundle.roll * half
    m.cylinder(x, y, back, bundle.roll, bundle.roll, bundle.fold, r.spans, dye, root).rotation.x = quarterTurnRadians
    m.cylinder(x, y, back + bundle.end, bundle.centre, bundle.centre, bundle.band, r.spans, c.shade, root).rotation.x = quarterTurnRadians
  }
  hangers(m, root, left, r.z + mount, r.wall + mount)
  paintedStock(root)
}
