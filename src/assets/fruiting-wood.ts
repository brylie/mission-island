import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { MeshFactory } from '../island-meshes'
import { smoothstep } from '../math/smoothstep'
import { seededRandom } from '../seeded-random'
import { colonies, type Colony, type WoodVisit } from '../simulation/honey-wood'
import { distance, type Point } from '../world'
import { honeyWood as h } from './geometry/honey-wood'
import { barkSeat } from './bark-seat'
import { addPad, addTube, emptyMesh, type MeshData, type Rgb, type Vec3 } from './trees/tree-mesh'

const half = 0.5
const turn = Math.PI + Math.PI
const xyz = 3
const z = 2
const white = '#ffffff'
const sides = [-1, 1]

function mushroom(data: MeshData, random: () => number, size: number) {
  const lean = (random() - half) * h.tilt, warmth = 1 - random() * h.tilt
  const start = data.positions.length / xyz
  for (const [j, [lift, width, red, green, blue]] of h.flush.entries()) {
    for (let i = 0; i < h.sides; i++) {
      const t = i * turn / h.sides
      const scale = 1 + h.rib * Math.sin(t * xyz) + random() * h.rib
      const r = width * h.span * size * scale * (1 - Math.max(0, 1 - size) * h.closed)
      data.positions.push(Math.cos(t) * r + lean * lift * h.stem * size, lift * size * h.stem + r * lean * Math.cos(t), -Math.sin(t) * r)
      data.colors.push(red, green * warmth, blue * warmth, 1)
      if (!j) continue
      const a = start + (j - 1) * h.sides + i
      const b = start + (j - 1) * h.sides + (i + 1) % h.sides
      data.indices.push(a, a + h.sides, b, b, a + h.sides, b + h.sides)
    }
  }
}

const legSides = 4
const rings = 3
function shell(m: MeshFactory) {
  const data = emptyMesh()
  const pad = (center: Vec3, radius: Vec3, tint: Rgb) => addPad(data, {
    center,
    radius,
    segments: h.sides,
    rings,
    flatten: 0,
    jitter: () => 0,
    color: () => tint,
  })
  const [length, height, width] = h.body
  pad([-length, 0, 0], [height, height * h.button, height * h.button], h.head)
  for (const side of sides) {
    pad([0, 0, side * width * half], [length, height, width * half], h.carapace)
    pad([-height, height, side * width * half], [h.rib * length, h.rib * length, h.rib * length], h.fleck)
    for (const i of [-1, 0, 1]) {
      const x = length * i * half
      addTube(data, [
        { point: [x, 0, 0], radius: h.rib * length },
        { point: [x, 0, width * side], radius: h.rib * width },
        { point: [x + height * i, -height, width * side * (1 + half)], radius: h.rib * height },
      ], { sides: legSides, color: () => h.head })
    }
  }
  const mesh = m.surface('Bronze beetle', data.positions, data.indices, white)
  mesh.setVerticesData(VertexBuffer.ColorKind, data.colors)
  return mesh
}

function cluster(m: MeshFactory, site: Colony) {
  const seat = barkSeat(site.plant)
  const random = seededRandom(site.seed)
  const data = emptyMesh()
  const anchors: Vector3[] = []
  const side = random() < half ? -1 : 1
  const count = h.caps + Math.floor(random() * h.extra)
  const spread = h.stride * (1 + random() * half)
  for (let i = 0; i < count; i++) {
    const [offset, age, roll] = h.family[i]
    const t = site.start - spread * (offset + h.spacing * (random() - half))
    const cross = side * (h.arc + roll + (random() - half) * h.scatter * half)
    const root = seat(t, cross)
    const size = age * (1 + h.tilt * (random() - half))
    const begin = data.positions.length
    mushroom(data, random, size)
    for (let j = begin; j < data.positions.length; j += xyz) anchors.push(root)
  }
  const caps = m.surface('Honey caps', data.positions, data.indices, white)
  caps.setVerticesData(VertexBuffer.ColorKind, data.colors)
  const pos = new Float32Array(data.positions.length)
  caps.setVerticesData(VertexBuffer.PositionKind, pos, true)
  const beetle = site.beetle ? shell(m) : undefined
  let last = -1, out = 0, travel = 0
  function show(visit: WoodVisit, fade: number, dt: number) {
    const growth = fade * visit.growth
    if (growth !== last) {
      last = growth
      for (let i = 0; i < anchors.length; i++) {
        const root = anchors[i], j = i * xyz
        pos[j] = root.x + data.positions[j] * growth
        pos[j + 1] = root.y + data.positions[j + 1] * growth
        pos[j + z] = root.z + data.positions[j + z] * growth
      }
      caps.updateVerticesData(VertexBuffer.PositionKind, pos, true)
    }
    if (!beetle) return
    const blend = 1 - Math.exp(-dt / h.stride)
    travel += (visit.travel - travel) * (travel ? blend : 1)
    out += (visit.out - out) * blend
    const phase = travel * h.speed
    const along = site.start + h.edge + h.stride * (1 + Math.cos(phase)) * half * out
    const across = side * (h.arc * (1 - out) + h.wander * Math.sin(phase * xyz))
    const p = seat(along, across)
    const forward = seat(along + h.rib * h.edge, across).subtract(p).normalize()
    const right = seat(along, across + h.edge).subtract(p).normalize()
    const up = Vector3.Cross(right, forward).normalize()
    beetle.position.copyFrom(p).addInPlace(up.scale(h.crown * growth - h.dip * (1 - out)))
    beetle.scaling.setAll(growth)
    beetle.rotationQuaternion = null
    beetle.rotation.copyFrom(Vector3.RotationFromAxis(forward, up, Vector3.Cross(forward, up)))
    beetle.rotate(Vector3.Up(), Math.atan2(Math.cos(phase) * h.wander, Math.sin(phase)))
  }
  return { show, dispose() {
    caps.dispose()
    beetle?.dispose()
  } }
}

export function fruitingWood(m: MeshFactory) {
  const visible = new Map<Colony, ReturnType<typeof cluster>>()
  return (camera: Point, visits: WoodVisit[] | undefined, dt: number) => {
    if (!visits && !visible.size) return
    const keep = new Set<Colony>()
    for (const visit of visits ?? []) {
      const site = colonies().get(visit.seed)
      if (!site) continue
      const fade = smoothstep((h.view - distance(camera, site)) / h.fade)
      if (!fade) continue
      const group = visible.get(site) ?? cluster(m, site)
      visible.set(site, group)
      keep.add(site)
      group.show(visit, fade, dt)
    }
    for (const [site, group] of visible) if (!keep.has(site)) {
      group.dispose()
      visible.delete(site)
    }
  }
}
