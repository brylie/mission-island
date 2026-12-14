import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { aligned, lights, sides, type Lantern, type Rig } from '../boat-loft'
import type { MeshFactory } from '../island-meshes'
import { button } from './loft-kitten'
import { assembly } from './garden-room'
import { loft, loftFloor, loftLook as f } from './geometry/boat-loft'

const { wall: w, beds: bed, hull: h, rig: r } = f
const { line, berth } = loft
const half = 0.5
const across = Math.PI * half
const tick = 2
const split = 3
const quarter = 0.25
const stripe = 0.68

function sleepingDeck(m: MeshFactory, root: TransformNode) {
  const b = loftFloor
  m.box(0, b.joistY, b.joistZ, ...b.joist, f.tar, root)
  for (let i = 0; i < b.count; i++) {
    const z = b.first - i * b.depth
    m.box(0, b.y, z, ...b.stave, m.paintSurface('wood', b.tint[i % b.tint.length]), root)
    for (const sign of sides) m.cylinder(sign * b.edge, 0, z, b.peg, b.peg, b.floorY, r.lineN, b.steel, root)
  }
  m.box(0, b.matY, b.matZ, ...b.mat, b.matInk, root)
  for (const sign of sides) {
    for (const offset of b.braidEnds) m.box(0, b.matY, b.matZ + sign * offset, ...b.braid, b.thread, root)
    const bunk = sign * berth.offset
    m.box(bunk, b.shelfY, w.inset, ...b.shelf, f.oak, root)
    m.box(bunk, b.hemY, b.hemZ, ...b.quiltHem, f.linen, root)
    for (const side of sides) {
      m.box(bunk + side * b.arm, b.bracketY, w.inset, ...b.bracket, f.oak, root)
      for (const offset of r.studs) m.box(bunk + offset * b.spread, b.patchY, berth.z + bed.quiltZ + side * b.spread, ...b.patch, b.thread, root).rotation.y = b.arc
    }
    const lamp = bunk + sign * b.offset
    m.box(lamp, b.glowY, w.inset, ...b.lantern, m.paint(f.glow, true), root)
    m.box(lamp, b.shadeY, w.inset, ...b.shade, f.bronze, root)
    for (const [i, book] of b.books.entries()) {
      const x = bunk + sign * (b.start + b.slot * i)
      m.box(x, b.step + book[1] * half, w.inset, book[0], book[1], book[tick], b.bindings[i], root)
      m.box(x, b.step + b.spines, w.inset, book[0], b.spineW, book[tick] + b.spineW, b.thread, root)
    }
  }
}

function shelter(m: MeshFactory, root: TransformNode) {
  sleepingDeck(m, root)
  const timber = m.paintSurface('wood', f.oak)
  const wash = m.paintSurface('wood', f.spruce)
  const brick = m.paintSurface('wood', f.brick)
  const ashlar = m.paintSurface('stone', '#998975')
  m.box(0, w.baseY, 0, ...w.base, ashlar, root)
  m.box(0, w.clay[1] * half + w.base[1], w.face, ...w.clay, wash, root)
  m.box(0, w.lowerY, w.rib, ...w.lower, timber, root)
  for (let i = 0; i < w.studs; i++) m.box(w.startX + i * w.gap, w.clay[1] * half + w.base[1], w.rib, ...w.stud, f.keel, root)
  for (const y of w.levels) m.box(0, y, w.inset * -1, ...w.cladding, timber, root)
  m.box(0, w.lintelY, w.inset, ...w.head, timber, root)
  m.box(0, w.plaqueY, w.eaves, ...w.panel, timber, root)
  m.box(0, w.plaqueY, w.eaves, ...w.shelf, f.spruce, root)
  m.box(0, w.collarY, w.eaves, ...w.collar, timber, root)
  for (const sign of sides) {
    for (const [at, z] of [[w.post, w.inset], [w.outer, w.inset], [w.outer, bed.postZ]]) {
      m.box(sign * at, w.timber[1] * half, z, ...w.timber, timber, root)
      m.box(sign * at, w.baseY, z, ...w.baseStone, ashlar, root)
    }
    m.box(sign * w.cheekX, w.headY, w.eaves, ...w.cheek, timber, root)
    m.box(sign * w.kneeX, w.kneeY, w.eaves, ...w.knee, timber, root).rotation.z = sign * w.angle
    const angle = -w.pitch * sign, x = sign * w.offset
    m.box(sign * w.braceX, w.braceY, w.braceZ, ...w.fender, timber, root).rotation.z = sign * w.angle
    m.box(x, w.roofY, w.bay, ...w.gable, brick, root).rotation.z = angle
    for (let j = 0; j < w.seams; j++) m.box(x, w.roofY + w.gable[1] * half, w.lip + j * w.step, ...w.strip, f.tar, root).rotation.z = angle
    for (const z of [w.lip, w.bay + w.gable[tick] * half]) m.box(x, w.roofY, z, ...w.barge, f.linen, root).rotation.z = angle
    for (const z of [w.inset, w.eaves]) m.box(sign * w.joinX, w.joinY, z, ...w.join, timber, root).rotation.z = sign * w.angle
    const bunk = sign * berth.offset
    const colour = sign < 0 ? f.amber : f.blue
    m.box(bunk, bed.frameY, berth.z, ...bed.plank, timber, root)
    m.box(bunk, bed.storageY, berth.z, ...bed.storage, wash, root)
    m.box(bunk, bed.headY, bed.headZ, ...bed.head, timber, root)
    m.box(bunk, bed.padY, berth.z, ...bed.pad, f.linen, root)
    m.box(bunk, bed.quiltY, berth.z + bed.quiltZ, ...bed.quilt, colour, root)
    for (const offset of bed.stripes) m.box(bunk, bed.quiltY, berth.z + offset, ...bed.hem, f.linen, root)
    m.sphere(bunk, bed.pillowY, berth.z + bed.pillowZ, ...bed.pillow, f.linen, root).rotation.x = -bed.fold
    m.box(sign * bed.outerX, bed.panelY, berth.z, ...bed.panel, wash, root)
    m.box(sign * bed.outerX, bed.sillY, berth.z, ...bed.sill, timber, root)
    m.box(sign * bed.outerX, bed.foldY + bed.curtain[1] * half, berth.z, ...bed.rod, timber, root)
    for (let i = 0; i < bed.curls; i++) {
      m.box(sign * (bed.outerX + (i % tick ? bed.ripple : 0)), bed.foldY, bed.startZ + bed.repeat * i, ...bed.curtain, i % tick ? f.salt : f.linen, root)
    }
    m.cylinder(bunk, bed.cageY + bed.drop * half, bed.lampZ, bed.chain, bed.chain, bed.drop, r.lineN, f.keel, root)
    m.cylinder(bunk, bed.cageY, bed.lampZ, ...bed.shade, r.disc, f.bronze, root)
    m.sphere(bunk, bed.cageY - bed.lamp[1] * half, bed.lampZ, ...bed.lamp, m.paint(f.glow, true), root)
    const at = sign * line.x
    m.box(at, r.y, r.z, ...r.guide, f.bronze, root)
    m.box(at, line.h, line.z, ...r.cleat, timber, root)
    m.box(at, line.h, line.z - r.cleat[tick] * half, ...r.spare, colour, root)
    m.cylinder(at, r.top, line.z, r.wheel, r.wheel, r.width, r.disc, f.keel, root).rotation.x = across
    m.cylinder(at, r.top, line.z, r.hub, r.hub, r.width * tick, r.disc, f.bronze, root).rotation.x = across
  }
  m.box(0, w.ridgeY, w.bay, ...w.ridge, f.tar, root)
  for (const z of [w.inset, w.eaves]) m.box(0, w.roofY, z, ...w.peak, timber, root)
  m.sphere(0, w.roundelY, w.eaves, ...w.roundel, f.bronze, root)
  m.sphere(0, w.roundelY, w.centreZ, ...w.medallion, f.spruce, root)
  m.box(0, w.roundelY, w.inlayZ, ...w.diamond, f.linen, root).rotation.z = r.dial
}

function launch(m: MeshFactory, root: TransformNode) {
  // A hard chine loft with continuous gunwales and a transom.
  const positions: number[] = [], indices: number[] = []
  const count = 6
  for (const [x, y, bottom, beam, chine] of h.stations) {
    const start = positions.length / split
    const flared = bottom + quarter * (y - bottom)
    positions.push(x, y, -beam, x, flared, -chine, x, bottom, -chine * stripe, x, bottom, chine * stripe, x, flared, chine, x, y, beam)
    for (let j = 0; j < count; j++) {
      const current = start + j, next = start + (j + 1) % count
      if (start) indices.push(current - count, current, next, next, next - count, current - count)
      if (j > 0 && j < count - 1 && start === (h.stations.length - 1) * count) indices.push(start, current, next)
    }
  }
  m.surface('Clinker hull', positions, indices, f.brick, root)
  m.box(0, h.lip, 0, ...h.rail, f.linen, root)
  m.box(h.cabinX, h.cabinY, 0, ...h.cabin, f.linen, root)
  m.box(h.cabinX, h.roofY, 0, ...h.moulding, f.moss, root)
  for (let i = 0; i < h.panes; i++) m.box(h.cabinX + (i - (h.panes - 1) * half) * h.width, h.paneY, 0, ...h.window, f.keel, root)
  m.cylinder(h.funnelX, h.funnelY, 0, h.top, h.foot, h.height, h.sides, f.bronze, root).rotation.z = h.tilt
  m.cylinder(h.funnelX - h.tilt * h.height * half, h.capY, 0, h.flange, h.flange, h.cap, h.sides, f.keel, root).rotation.z = h.tilt
  for (const x of h.portholes) m.sphere(x, 0, h.z, ...h.glass, f.keel, root)
  for (const x of h.posts) m.box(x, h.postY, h.railZ, ...h.stanchion, f.keel, root)
  for (const sign of sides) {
    m.box(sign * h.flagX, h.railY, h.railZ, ...h.handrail, f.keel, root)
    m.box(sign * h.flagX, h.mastY, 0, ...h.mast, f.oak, root)
    m.box(sign * r.x, r.tipY, 0, ...h.lineTip, f.bronze, root)
  }
}

function rope(m: MeshFactory, root: TransformNode) {
  const mesh = m.cylinder(0, 0, 0, r.line, r.line, 1, r.lineN, f.rope, root, false)
  const direction = new Vector3()
  const up = Vector3.Up()
  mesh.rotationQuaternion = Quaternion.Identity()
  return (a: Vector3, b: Vector3) => {
    b.subtractToRef(a, direction)
    mesh.position.copyFrom(a).addInPlace(b).scaleInPlace(half)
    const length = direction.length()
    mesh.scaling.y = length
    mesh.setEnabled(length > r.line)
    if (length > r.line) Quaternion.FromUnitVectorsToRef(up, direction.normalize(), mesh.rotationQuaternion!)
  }
}

export function boatLoft(m: MeshFactory) {
  const root = new TransformNode('The Weather Boat', m.scene)
  const shed = assembly(m, 'Open loft', (node) => shelter(m, node))
  shed.parent = root
  const hull = assembly(m, 'Skylark', (node) => launch(m, node))
  hull.parent = root
  const passenger = button(m, root, hull)
  const windows = assembly(m, 'Cabin lights', (node) => {
    for (let i = 0; i < h.panes; i++) m.box(h.cabinX + (i - (h.panes - 1) * half) * h.width, h.paneY, h.z, ...h.lamp, m.paint(f.glow, true), node)
  })
  windows.parent = hull
  const progress = r.studs.map((k) => m.sphere(k * r.progress, w.lampsY, w.eaves - w.band[tick], ...r.pin, m.paint(f.glow, true), root))
  const ends = sides.map((sign) => {
    const x = sign * line.x
    const dial = m.box(x + sign * r.offset, 0, r.markerZ, ...r.plate, f.bronze, root)
    dial.rotation.z = r.dial
    const face = m.box(x + sign * r.offset, 0, r.markerZ - r.face[tick] * half, ...r.face, f.keel, root)
    face.rotation.z = r.dial
    const flag = m.box(sign * (h.flagX - h.offset), h.flagY, 0, ...h.flag, f.linen, hull)
    const stripe = m.box(sign * (h.flagX - h.stripeOffset), h.flagY, 0, ...h.stripe, f.bronze, hull)
    const tip = m.sphere(0, 0, 0, r.coil, r.coil, r.coil, f.bronze, root)
    const overhead = new Vector3(x, r.top, line.z)
    const cleat = new Vector3(x, line.h, line.z)
    const end = new Vector3()
    const hand = new Vector3()
    const hanger = rope(m, root), down = rope(m, root), free = rope(m, root)
    down(overhead, cleat)
    return (rig: Rig, lantern: Lantern, index: number, grips?: readonly TransformNode[]) => {
      const current = rig.lines[index]
      const target = lights(lantern)[lantern.rung]?.[index]
      dial.setEnabled(Boolean(target))
      face.setEnabled(Boolean(target))
      if (target) {
        face.position.y = dial.position.y = target + r.tipY
        const ready = aligned(current, target)
        face.material = m.paint(ready ? f.glow : f.linen, ready)
        face.rotation.z = ready ? 0 : r.dial
      }
      const cloth = loft.flags[lantern.flags[index]]
      flag.material = m.paint(cloth.dye)
      stripe.material = m.paint(cloth.trim)
      const angle = hull.rotation.z
      end.set(x * Math.cos(angle) - r.tipY * Math.sin(angle), current.height + r.tipY * Math.cos(angle), h.seat)
      tip.position.copyFrom(end)
      hanger(overhead, end)
      const grip = current.owner !== undefined ? grips?.[current.owner] : undefined
      if (grip) {
        grip.computeWorldMatrix(true)
        hand.copyFrom(grip.getAbsolutePosition()).subtractInPlace(root.position)
      }
      else hand.copyFrom(cleat)
      free(cleat, hand)
    }
  })
  function update(rig: Rig, lantern: Lantern, time: number, clock: number, grips?: readonly TransformNode[]) {
    const [left, right] = rig.lines
    hull.position.set(0, (left.height + right.height) * half, h.seat)
    hull.rotation.z = Math.asin((right.height - left.height) * half / line.x)
    passenger(rig, lantern, time, clock)
    windows.setEnabled(Boolean(lantern.voyages))
    for (const [i, lamp] of progress.entries()) lamp.material = lantern.rung > i ? m.paint(f.glow, true) : m.paint(f.tar)
    for (const [index, draw] of ends.entries()) draw(rig, lantern, index, grips)
  }
  return { root, update }
}
