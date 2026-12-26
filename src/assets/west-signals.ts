import { Constants } from '@babylonjs/core/Engines/constants'
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { pineSnag } from './geometry/shrub-species'
import { addTube, emptyMesh, facet } from './trees/tree-mesh'
import { tint } from './trees/tree-kit'
import { wobble } from './trees/tree-catalog'
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MeshFactory } from '../island-meshes'
import { createIslandMaterial } from '../materials'
import { groundHeight, walkingHeight } from '../terrain'
import type { Point } from '../world'
import { assembly } from './garden-room'
import { signals as s, splitPine as pine } from './geometry/west-signals'
import { facetBatch, type Corner } from './stone-facets'

const half = 0.5
const pair = 2
const { staff, loop, roll, ring, lamp: l } = s

function spar(m: MeshFactory, root: TransformNode) {
  m.cylinder(0, staff.centre, 0, staff.tip, staff.base, staff.high, staff.sides, s.wood, root)
  for (const y of loop.rows) m.cylinder(0, y, 0, loop.wide, loop.wide, loop.high, staff.sides, s.brass, root)
}

function hoop(m: MeshFactory, root: TransformNode) {
  const mesh = CreateTorus('Rope eye', { diameter: ring.outer, thickness: ring.thick, tessellation: ring.sides }, m.scene)
  mesh.rotation.x = Math.PI * half
  mesh.parent = root
  mesh.position.set(ring.outer * half, ring.y, 0)
  mesh.isPickable = false
  const rope = createIslandMaterial(m.scene, 'Flax rope', ring.flax)
  rope.emissiveColor = Color3.FromHexString(ring.reflection)
  mesh.material = rope
}

function bundle(m: MeshFactory, root: TransformNode) {
  for (const side of [-1, 1]) {
    const x = side * roll.x
    m.cylinder(x, roll.y, 0, roll.radius, roll.radius, roll.h, roll.sides, s.sun, root)
    m.cylinder(x, roll.y, 0, roll.cord, roll.cord, loop.high, roll.sides, s.dark, root)
    m.cylinder(x, roll.y + roll.h * half, 0, roll.radius, roll.radius, loop.high, roll.sides, s.hem, root)
  }
}

// Cut the contrasting stitches into the stripe. No second surface hovering
// over the folds, even when sighting back down the trail with binoculars.
function pennant(m: MeshFactory, parent: TransformNode) {
  const batch = facetBatch(1, ([,, fold]) => {
    const value = s.foldShade + fold * s.foldLight
    return [value, value, value]
  })
  const tones = [s.white, s.stripe, s.cloth, s.white]
  const point = (index: number, along: number, across: number): Corner => {
    const a = s.folds[index], b = s.folds[index + 1]
    const edge = (v: readonly number[]) => v[1] + (v[2] - v[1]) * across
    return [a[0] + (b[0] - a[0]) * along, -(edge(a) + (edge(b) - edge(a)) * along), a[3] + (b[3] - a[3]) * along]
  }
  for (let i = 0; i < s.folds.length - 1; i++) {
    for (const [k, color] of tones.entries()) {
      const start = s.divisions[k], end = s.divisions[k + 1]
      const cuts = k === 1 ? [start, s.stitch - s.seam, s.stitch + s.seam, end] : [start, end]
      for (let row = 1; row < cuts.length; row++) {
        const a = cuts[row - 1], b = cuts[row]
        const seam = a > start && b < end
        const steps = seam ? [0, s.dash, s.gap, s.gap + s.dash, 1 - s.dash, 1] : [0, 1]
        for (let j = 1; j < steps.length; j++) {
          const left = steps[j - 1], right = steps[j]
          batch.face([point(i, left, a), point(i, right, a), point(i, right, b), point(i, left, b)], seam && j % pair ? s.white : color)
        }
      }
    }
  }
  const last = s.folds.length - pair
  for (const [i, tip] of s.tips.entries()) {
    const [x, drop, billow] = tip
    const end = point(last, 1, i)
    const next = point(last, 1, half)
    batch.face(i ? [next, [x, -drop, billow], end] : [end, [x, -drop, billow], next], i ? s.cloth : s.white)
  }
  const cloth = createIslandMaterial(m.scene, 'Kit’s sailcloth', '#ffffff')
  cloth.backFaceCulling = false
  cloth.twoSidedLighting = true
  const reflection = Color3.FromHexString(s.reflection)
  const moonlight = Color3.FromHexString(s.nightReflection)
  const flag = batch.mesh(m, 'Hand-stitched swallowtail', cloth, parent)
  flag.position.y = staff.top
  return (visible: boolean, time: number, opened: number, night: number, relay: boolean) => {
    flag.setEnabled(visible)
    if (!visible) return
    flag.scaling.x = opened ? Math.min(1, (time - opened) / s.unfurl) : 1
    const phase = s.beat * time + parent.position.x
    flag.rotation.y = s.swing * Math.sin(phase)
    flag.scaling.z = 1 + s.billow * Math.sin(pair * phase)
    flag.rotation.z = s.flutter * Math.cos(phase)
    const glow = relay ? s.relayGlow + s.relayPulse * Math.sin(l.pulse * time) : 1
    Color3.LerpToRef(reflection, moonlight, night, cloth.emissiveColor)
    if (relay) cloth.emissiveColor.scaleInPlace(glow)
  }
}

export function marker(m: MeshFactory, at: Point, type: 'tie' | 'bundle' | 'approach') {
  const post = assembly(m, 'Westfell spar', (root) => {
    spar(m, root)
    if (type === 'approach') hoop(m, root)
    if (type === 'bundle') bundle(m, root)
  })
  post.position.set(at.x, groundHeight(at), at.z)
  post.rotation.y = s.bearing
  if (type !== 'tie') return (visible: boolean) => post.setEnabled(visible)
  const flag = pennant(m, post)
  const loose = assembly(m, 'Waiting for a knot', (root) => hoop(m, root))
  loose.parent = post
  let tied: boolean | undefined, opened = 0
  return (visible: boolean, flying: boolean, time: number, night = 0, relay = false) => {
    post.setEnabled(visible)
    if (!visible) return
    loose.setEnabled(!flying)
    if (flying && tied === false) opened = time
    tied = flying
    flag(flying, time, opened, night, relay)
  }
}

export function fieldKit(m: MeshFactory, body: TransformNode, hand: TransformNode) {
  const c = s.camera
  m.box(...c.body, s.dark, body)
  m.box(...c.trim, s.brass, body)
  m.cylinder(...c.lens, '#101e2b', body).rotation.x = Math.PI * half
  const handle = new TransformNode('Lantern grip', m.scene)
  handle.parent = hand
  handle.position.set(...l.grip)
  handle.rotation.x = l.level
  handle.scaling.setAll(l.scale)
  const metal = assembly(m, 'Brass lantern', (part) => {
    m.box(0, 0, 0, l.wire, l.wire, l.arch + l.arch, s.dark, part)
    for (const sign of [-1, 1]) {
      m.box(0, l.legY, sign * l.arch, l.wire, l.leg, l.wire, s.dark, part)
      m.box(0, l.centre, sign * l.arch, l.wire, l.tall, l.wire, s.brass, part)
    }
    m.cylinder(0, l.lid, 0, l.cap, l.rim, l.lip, l.sides, s.brass, part)
    m.cylinder(0, l.foot, 0, l.rim, l.cap, l.lip, l.sides, s.dark, part)
  })
  metal.parent = handle
  const glass = createIslandMaterial(m.scene, 'Amber lamp', l.tint)
  const bulb = m.cylinder(0, l.centre, 0, l.glass, l.glass, l.tall, l.sides, glass, handle, false)
  return { bulb, glass }
}

// Branch from an existing, solid trunk. Keep the projecting limbs overhead.
export function brokenPine(m: MeshFactory) {
  const mesh = emptyMesh()
  const exposed = tint('bark', pine.scar)
  const bark = tint('bark', pineSnag.bark.lower)
  const flake = tint('bark', pineSnag.bark.upper)
  const tooth = wobble(pine.seed, pine.tooth)
  for (const [i, limb] of pine.limbs.entries()) {
    const spine = limb.map(([x, y, z, radius]) => ({ point: [x, y, z] as const, radius }))
    addTube(mesh, spine, {
      sides: pine.sides,
      roughness: wobble(pine.seed + i, pine.grain),
      color: (ring, _, side) => ring === spine.length - 1 ? exposed : tooth(ring, side) > 0 ? flake : bark,
      cap: { rise: (side) => Math.abs(tooth(i, side)), color: exposed },
    })
  }
  const part = new TransformNode('Split pine', m.scene)
  const data = facet(mesh)
  const limb = m.surface('Split leader', data.positions, data.indices, m.paintRecipe('bark'), part, data.uvs, data.normals)
  limb.setVerticesData(VertexBuffer.ColorKind, data.colors)
  part.position.set(pine.x, groundHeight(pine), pine.z)
  return part
}

// Fit the pool to the same diagonals as the near terrain. Refit only when
// the lamp crosses a grid line, sliding the feathered light within it.
export function lanternPool(m: MeshFactory) {
  const { cells, pitch, radius, lift, tint } = s.pool
  const size = cells * pitch
  const mesh = CreateGround('Lantern spill', { width: size, height: size, subdivisions: cells, updatable: true }, m.scene)
  const glow = createIslandMaterial(m.scene, 'Warm earth', tint)
  glow.disableLighting = true
  glow.emissiveColor = Color3.FromHexString(tint)
  glow.alphaMode = Constants.ALPHA_ADD
  glow.backFaceCulling = false
  mesh.material = glow
  mesh.isPickable = false
  mesh.hasVertexAlpha = true
  const stride = 3, depth = 2, rgba = 4
  const colors = new Float32Array(mesh.getTotalVertices() * rgba).fill(1)
  mesh.setVerticesData(VertexBuffer.ColorKind, colors, true)
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!
  for (let i = depth; i < pos.length; i += stride) pos[i] *= -1
  return (at: Point, strength: number) => {
    mesh.setEnabled(strength > 0)
    if (!strength) return
    const x = Math.round(at.x / pitch) * pitch, z = Math.round(at.z / pitch) * pitch
    const refit = x !== mesh.position.x || z !== mesh.position.z
    mesh.position.set(x, lift, z)
    for (let i = 0, v = 0; i < pos.length; i += stride, v++) {
      const px = x + pos[i], pz = z + pos[i + depth]
      if (refit) pos[i + 1] = walkingHeight({ x: px, z: pz })
      const falloff = Math.max(0, 1 - ((px - at.x) ** pair + (pz - at.z) ** pair) / (radius * radius))
      colors[(v + 1) * rgba - 1] = strength * falloff * falloff * falloff
    }
    if (refit) mesh.updateVerticesData(VertexBuffer.PositionKind, pos, true)
    mesh.updateVerticesData(VertexBuffer.ColorKind, colors)
  }
}
