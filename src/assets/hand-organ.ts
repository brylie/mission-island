import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { MeshFactory } from '../island-meshes'
import { goldfinch as g, organKit as k } from './geometry/goldfinch'
import { assembly } from './garden-room'
import { patches } from './contact-shade'

const half = 0.5
const across = Math.PI * half
const turn = Math.PI + Math.PI
const sides = [-1, 1]

function band(m: MeshFactory, node: TransformNode, rim: typeof k.wheel.rim | typeof k.wheel.bead | typeof k.hoop, tint: string) {
  const ring = CreateTorus('Turned ring', rim, m.scene)
  ring.parent = node
  ring.material = m.paint(tint)
  ring.receiveShadows = true
  m.shadows.addShadowCaster(ring)
  return ring
}

function wheels(m: MeshFactory, root: TransformNode) {
  const w = k.wheel
  return sides.map((sign) => {
    const wheel = assembly(m, 'Felloe', (node) => {
      band(m, node, w.rim, k.iron).rotation.z = across
      band(m, node, w.bead, k.copper).rotation.z = across
      m.cylinder(0, 0, 0, ...w.hub, k.wine, node).rotation.z = across
      m.cylinder(sign * w.tip, 0, 0, ...w.cap, k.gold, node).rotation.z = across
      for (let i = 0; i < w.spokes; i++) m.box(0, 0, 0, ...w.spoke, k.cherry, node).rotation.x = i * Math.PI / w.spokes
    })
    wheel.parent = root
    wheel.position.set(sign * g.axle, g.roll, 0)
    return wheel
  })
}

function pipes(m: MeshFactory, node: TransformNode) {
  const r = k.rank
  for (let i = 0; i < r.notes; i++) {
    const slot = i - Math.floor(r.notes * half)
    const x = slot * r.gap, h = r.height[Math.abs(slot)], y = r.base + h
    m.cylinder(x, r.base + half * h, r.z, r.diameter, r.root, h, r.sides, i % sides.length ? k.gold : k.ivory, node)
    m.cylinder(x, y, r.z, ...r.lip, k.copper, node)
    m.cylinder(x, y + r.cap, r.z, ...r.dark, k.dark, node)
    m.box(x, r.base + r.notchY, r.z + r.notchZ, ...r.notch, k.dark, node)
  }
  m.cylinder(0, k.rollY, k.rollZ, ...k.roll, k.ivory, node).rotation.z = across
  m.box(0, k.rollY - k.stagger, k.paperZ, ...k.paper, k.ivory, node)
  for (let i = 0; i < k.keys; i++) {
    const x = (i - (k.keys - 1) * half) * k.keyX
    m.box(x, k.keyY, k.keyZ, ...k.key, k.ivory, node)
    if (k.skip.some((n) => n === i % k.gap)) continue
    m.box(x + half * k.keyX, k.keyY + k.keyLift, k.keyZ + k.stagger, ...k.darkKey, k.iron, node)
  }
}

function cabinet(m: MeshFactory, node: TransformNode) {
  const f = k.motif
  for (const [y, z, width, height, depth, finish] of k.case) {
    m.box(0, y, z, width, height, depth, m.paintSurface('wood', k[finish]), node)
  }
  for (const sign of sides) {
    for (const end of sides) {
      m.box(sign * k.edge, f.y, end * k.side, ...k.corners, k.gold, node)
      m.cylinder(sign * k.edge, k.footY, end * k.shoe, ...k.feet, k.oak, node)
    }
    for (let i = 0; i < f.group; i++) {
      m.sphere(sign * (f.x + i * f.increment), f.y, f.z, ...f.leaf, k.grass, node).rotation.z = sign * f.tilt
    }
  }
  for (let i = 0; i < f.petals; i++) {
    const angle = turn * i / f.petals
    m.sphere(Math.sin(angle) * f.radius, f.y + Math.cos(angle) * f.radius, f.z, ...f.floret, k.ivory, node).rotation.z = -angle
  }
  m.sphere(0, f.y, f.z, ...f.head, k.gold, node)
  m.cylinder(0, g.roll, 0, ...k.wheel.axle, k.iron, node).rotation.z = across
  pipes(m, node)
}

function rings(m: MeshFactory, root: TransformNode, doubled: boolean) {
  const pair = assembly(m, 'Spliced traces', (node) => {
    for (const [i, x] of g.handles.entries()) {
      const ring = band(m, node, k.hoop, k.cords[i])
      ring.rotation.x = across
      ring.position.set(x, g.towHeight - (doubled ? k.row : 0), g.pad)
      m.cylinder(x, ring.position.y, k.start, ...k.knot, k.gold, node).rotation.x = across
    }
  })
  pair.parent = root
  return pair
}

function finials(m: MeshFactory, root: TransformNode) {
  const b = k.birds
  return sides.map((sign, i) => {
    const bird = assembly(m, 'Singing finch', (node) => {
      const colour = k.cords[i]
      m.cylinder(0, -b.drop, 0, ...b.pin, k.gold, node)
      m.sphere(0, 0, 0, ...b.body, colour, node).rotation.z = -sign * b.pitch
      m.sphere(-sign * b.face[0], b.face[1], 0, ...b.cap, colour, node)
      m.cylinder(-sign * b.bill, b.face[1], 0, ...b.beak, k.gold, node).rotation.z = sign * across
      m.box(sign * b.tailX, b.tailY, 0, ...b.tail, k.dark, node).rotation.z = sign * b.pitch
      for (const front of sides) {
        m.sphere(-sign * b.face[0], b.face[1], front * b.tuck * half, ...b.cheek, k.ivory, node)
        m.sphere(-sign * b.eye[0], b.eye[1], front * b.eye[2], ...b.iris, k.iron, node)
        m.sphere(sign * b.tuck, 0, front * b.tuck, ...b.wing, k.gold, node).rotation.z = -sign * b.pitch
      }
    })
    bird.parent = root
    bird.position.set(sign * b.x, b.perch, b.z)
    return bird
  })
}

function footboard(m: MeshFactory, root: TransformNode) {
  const c = k.keysAtMarket
  const stop = assembly(m, 'Market footboard', (node) => {
    m.box(0, c.boardY, c.boardZ, ...c.board, k.oak, node)
    for (const [i, sign] of sides.entries()) {
      m.box(sign * k.edge, c.under, c.mount, ...c.support, k.iron, node)
      m.box(sign * c.reachX, c.foot, c.boardZ, ...c.leg, k.oak, node)
      m.box(sign * c.reachX, c.guideY, c.boardZ, ...c.guide, k.cords[i], node)
    }
  })
  stop.parent = root
  return stop
}

function concertHandles(m: MeshFactory, root: TransformNode) {
  const c = k.keysAtMarket
  return sides.map((sign, i) => {
    const handle = assembly(m, 'Market winding key', (node) => {
      m.cylinder(0, 0, c.inset, ...c.plate, k.gold, node).rotation.x = across
      m.cylinder(0, 0, c.spindleBase, ...c.spindle, k.iron, node).rotation.x = across
      m.box(0, c.sweep * half, 0, ...c.link, k.cords[i], node)
      m.cylinder(0, c.sweep, c.reach * half, ...c.pin, k.gold, node).rotation.x = across
      m.sphere(0, c.sweep, c.reach, ...c.handle, k.cords[i], node, true, c.segments)
    })
    handle.parent = root
    handle.position.set(sign * c.x, c.y, c.z)
    return handle
  })
}

export function handOrgan(m: MeshFactory, contact: ShaderMaterial) {
  const root = new TransformNode('Goldfinch', m.scene)
  const box = assembly(m, 'Winter daisies', (node) => cabinet(m, node))
  box.parent = root
  const runners = wheels(m, root)
  const shadows = patches()
  shadows.add(0, k.lift, 0, k.width, k.length, k.shade)
  for (const w of runners) shadows.add(w.position.x, k.lift, 0, k.wheel.width, k.wheel.length, k.wheel.shade)
  shadows.draw(m, contact, 'Wheel shade').parent = root
  const handles = rings(m, root, false), double = rings(m, root, true)
  const c = k.crank
  const turns = sides.map((sign, i) => {
    const turner = assembly(m, 'Hand crank', (node) => {
      m.cylinder(sign * c.in, 0, 0, ...c.axle, k.gold, node).rotation.z = across
      m.box(0, c.lever[1] * half, 0, ...c.lever, k.cords[i], node)
      m.cylinder(sign * c.out, c.lever[1], 0, ...c.grip, k.cords[i], node).rotation.z = across
    })
    turner.parent = root
    turner.position.set(sign * c.x, c.y, c.z)
    return turner
  })
  return { root, runners, handles, double, turns, stop: footboard(m, root), leaders: concertHandles(m, root), birds: finials(m, root) }
}
