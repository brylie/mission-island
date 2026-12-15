import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { postSeats } from '../post-perches'
import { stationers } from './geometry/stationers'
import { islandRocks } from '../scenery'
import { coastalCanopy } from '../green-planting'
import type { MeshFactory } from '../island-meshes'
import type { ForestFrame } from '../simulation/forest-life'
import { woodland } from '../worlds/starter/layout/wildlife'
import { deckTop } from '../ferry-repair'
import { routeContactHeight } from '../route-contact'
import { groundHeight } from '../terrain'
import { buildings, distance, extinguisherStations, offset, type Pose, type Point } from '../world'
import { lampPostSites } from '../worlds/starter/layout/sites'
import { groundContact as g } from './geometry/contact-shade'
import { contactShader } from './effects/contact-shade'
import { waitingRoom } from './geometry/packet-office'
import { tallyBoard, yardDrop } from '../worlds/starter/ferry-terminal'
import { ferryTallyModel, ferryYardModel } from './geometry/ferry-terminal-model'
import { gathering } from './geometry/green-life'
import { sailLoftSite } from './geometry/sailmakers-walk'
import { cuttingBeds } from './geometry/seabrook-gardens'

const sides = [-1, 1]
const coordinates = 3
const secondSide = 2
const lastCorner = 3
const quad = [0, 1, secondSide, 1, lastCorner, secondSide]
const half = 0.5
const { walk } = g

export function patches() {
  const pos: number[] = [], uv: number[] = [], faces: number[] = [], shape: number[] = []
  function add(x: number, y: number, z: number, w: number, d: number, { edge, dark }: { edge: number, dark: number }, sections = 1) {
    const start = pos.length / coordinates
    const stride = sections + 1
    for (const i of sides) for (let j = 0; j <= sections; j++) {
      const dx = (w + edge) * i, dz = (d + edge) * (secondSide * j / sections - 1)
      pos.push(x + dx, y, z + dz)
      uv.push(dx, dz)
      shape.push(w, d, edge, dark)
    }
    for (let j = 0; j < sections; j++) {
      const row = start + j
      faces.push(row, row + 1, row + stride, row + 1, row + stride + 1, row + stride)
    }
  }
  // Fit a soft skirt to the actual ground. One small patch per rock in
  // the existing contact batch also keeps the feet dark on cloudy days.
  function bed({ x, z, size }: Point & { size: number }, style: { dark: number, edge: number, steps: number, fill: number, breathe: number } = g.boulder) {
    const { dark, edge, steps, fill, breathe } = style
    const radius = fill * size
    const gap = size * edge
    const step = (radius + gap) * secondSide / steps
    const stride = steps + 1
    for (let i = 0; i <= steps; i++) for (let j = 0; j <= steps; j++) {
      const dx = (i - steps * half) * step, dz = (j - steps * half) * step
      const at = { x: x + dx, z: z + dz }
      const start = pos.length / coordinates
      pos.push(at.x, groundHeight(at) + breathe, at.z)
      uv.push(dx, dz)
      shape.push(radius, radius, gap, dark)
      if (i < steps && j < steps) {
        faces.push(start, start + 1, start + stride, start + 1, start + stride + 1, start + stride)
      }
    }
  }
  function draw(m: MeshFactory, material: ShaderMaterial, name: string) {
    const mesh = m.surface(name, pos, faces, material, undefined, uv)
    mesh.setVerticesData(VertexBuffer.ColorKind, shape)
    return mesh
  }
  return { add, draw, bed }
}

function village(m: MeshFactory, material: ShaderMaterial) {
  const batch = patches()
  const { site } = waitingRoom
  const { pallet, pad } = ferryYardModel
  batch.add(site.x, g.lift, site.z, site.w * half, site.d * half, g.wall)
  batch.add(yardDrop.x, pad.height + g.lift, yardDrop.z, pallet.width * half, pallet.depth * half, g.runner)
  for (const x of ferryTallyModel.uprights.x) batch.add(tallyBoard.x + x, g.lift, tallyBoard.z, g.station.half, g.station.half, g.station)
  const { books } = postSeats
  const { shoe, lateral } = stationers.legs
  for (const side of sides) batch.add(books.x + side * lateral, groundHeight(books) + g.lift, books.z, shoe * half, shoe * half, g.station)
  for (const site of buildings) batch.add(site.x, groundHeight(site) + g.lift, site.z, site.w * half, site.d * half, g.wall)
  for (const site of [...sailLoftSite.fragments, gathering.stall, gathering.bell, gathering.bench]) batch.add(site.x, groundHeight(site) + g.lift, site.z, site.w * half, site.d * half, g.fitting)
  for (const [x, z, width, vertical] of cuttingBeds) {
    const long = width * half
    batch.add(x, groundHeight({ x, z }) + g.lift, z, vertical ? g.flower.half : long, vertical ? long : g.flower.half, g.flower)
  }
  for (const site of [...lampPostSites, ...extinguisherStations]) batch.add(site.x, groundHeight(site) + g.lift, site.z, g.station.half, g.station.half, g.station)
  for (const rock of islandRocks()) batch.bed(rock)
  for (const tree of coastalCanopy()) {
    const y = groundHeight(tree)
    if (Math.abs(y) > g.land) continue
    batch.add(tree.x, y + g.lift, tree.z, g.trunk.half, g.trunk.half, g.trunk)
    const r = tree.scale * g.crown.radius
    batch.add(tree.x, y + g.lift, tree.z, r, r * g.crown.depth, g.crown)
  }
  batch.draw(m, material, 'Pavement contact').freezeWorldMatrix()
}

export function contactMaterial(m: MeshFactory) {
  const material = new ShaderMaterial('Soft contact', m.scene, contactShader, {
    attributes: ['position', 'color', 'uv'],
    uniforms: ['worldViewProjection'],
    needAlphaBlending: true,
  })
  material.backFaceCulling = false
  material.disableDepthWrite = true
  return material
}

export function createContactShade(m: MeshFactory) {
  const material = contactMaterial(m)
  village(m, material)
  return material
}

export function groundWalkers(m: MeshFactory, material: ShaderMaterial, actors: { root: TransformNode }[]) {
  const soles = patches()
  soles.add(0, 0, 0, walk.step, 0, { edge: walk.body, dark: walk.shade })
  for (const side of sides) soles.add(side * walk.step, 0, 0, walk.heel, walk.toe, walk)
  const feet = actors.map(({ root }) => ({ root, patch: soles.draw(m, material, 'Foot contact') }))
  return (camera: Point, ferryOpen = false, crew?: readonly { id: number, swimming?: boolean, seat?: string | null }[]) => {
    for (const [i, { root, patch }] of feet.entries()) {
      const at = root.position
      const near = root.isEnabled() && distance(at, camera) < walk.range && !crew?.some((p) => p.id === i && (p.swimming || p.seat))
      const floor = near ? Math.max(routeContactHeight(at), ferryOpen ? deckTop(at) : -Infinity) : 0
      const strength = 1 - Math.abs(at.y - floor) / walk.fade
      patch.setEnabled(near && strength > 0)
      if (!patch.isEnabled()) continue
      patch.position.set(at.x, floor + walk.lift, at.z)
      patch.rotation.y = root.rotation.y
      patch.scaling.setAll(Math.min(1, strength + walk.soft))
    }
  }
}

// A single updatable mesh for all visible hoofprints and the moving
// contact beneath the deer. Drape every corner over the production height.
export function deerSign(m: MeshFactory, material: ShaderMaterial) {
  const { hoof } = g
  const toeCount = 2
  const bodyCount = 1
  const budget = woodland.roe.trackLimit * toeCount + bodyCount
  const components = 4
  const pos = new Float32Array(budget * quad.length * coordinates)
  const shape = new Float32Array(budget * quad.length * components)
  const uv = new Float32Array(budget * quad.length * secondSide)
  const faces = Array.from({ length: budget * quad.length }, (_, i) => i)
  const mesh = m.surface('Cloven tracks', Array.from(pos), faces, material, undefined, Array.from(uv))
  mesh.setVerticesData(VertexBuffer.PositionKind, pos, true)
  mesh.setVerticesData(VertexBuffer.ColorKind, shape, true, components)
  mesh.setVerticesData(VertexBuffer.UVKind, uv, true)
  let cursor = 0

  function mark(at: Pose, w: number, d: number, edge: number, shade: number) {
    for (const index of quad) {
      const dx = (w + edge) * sides[Math.floor(index / secondSide)], dz = (d + edge) * sides[index % secondSide]
      const point = offset(at, dx, dz)
      pos.set([point.x, groundHeight(point) + g.lift, point.z], cursor * coordinates)
      shape.set([w, d, edge, shade], cursor * components)
      uv.set([dx, dz], cursor * secondSide)
      cursor++
    }
  }

  return (camera: Point, snapshot?: ForestFrame, deer?: ForestFrame['animals'][number]) => {
    cursor = 0
    if (deer && distance(deer, camera) < walk.range) mark(deer, hoof.width, hoof.body, hoof.blur, hoof.dim)
    for (const track of snapshot?.tracks ?? []) {
      if (distance(track, camera) > hoof.range || cursor > (budget - toeCount) * quad.length) continue
      const fade = 1 - track.time / woodland.roe.trackSeconds
      for (const side of sides) {
        const toe = offset(track, side * hoof.split, 0)
        mark({ ...toe, heading: track.heading - side * hoof.turn }, 0, hoof.depth, hoof.edge, fade * hoof.dark)
      }
    }
    mesh.setEnabled(cursor > 0)
    if (!cursor) return
    // Collapse unused triangles at a live vertex to keep culling bounds local.
    for (let k = cursor * coordinates; k < pos.length; k++) pos[k] = pos[k % coordinates]
    mesh.updateVerticesData(VertexBuffer.PositionKind, pos, true)
    mesh.updateVerticesData(VertexBuffer.ColorKind, shape)
    mesh.updateVerticesData(VertexBuffer.UVKind, uv)
  }
}
