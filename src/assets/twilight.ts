import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { MeshFactory } from '../island-meshes'
import type { Snapshot } from '../protocol'
import { batFlight } from '../simulation/twilight'
import { groundHeight } from '../terrain'
import { dawnHour, daySeconds, hoursPerDay } from '../weather'
import { distance } from '../world'
import type { WildlifeFrame } from '../wildlife'
import { roost as r } from './geometry/roost'
import { assembly } from './garden-room'

const half = 0.5
const across = 2
const coordinates = 3
const sides = [-1, 1]
const height = r.timber.high

function roost(m: MeshFactory, root: TransformNode) {
  const b = r.timber
  const diameter = r.radius * across
  const bark = m.paintRecipe('bark')
  const cut = m.paintSurface('wood', b.scar)
  m.cylinder(0, (height - b.sink) * half, 0, diameter * b.top, diameter * b.foot, height + b.sink, b.sides, bark, root)
  for (const [i, [y, length, angle]] of b.branches.entries()) {
    const x = Math.sin(angle) * length * half
    const base = y + Math.cos(angle) * length * half
    const arm = m.cylinder(x, base, 0, b.pitch, r.radius * b.top, length, b.sides, i === 1 ? cut : bark, root)
    arm.rotation.z = -angle
  }
  m.sphere(r.lean - b.pitch * across, r.opening, 0, ...b.rim, cut, root)
  m.sphere(r.lean - b.pitch, r.opening, 0, ...b.hole, b.dark, root)
}

// One dynamic buffer for the entire emergence. Positions are local to the
// roost, with a folded wrist and separate roll, pitch and stroke per animal.
export function duskFlight(m: MeshFactory) {
  const trunk = assembly(m, 'Split willow', (root) => roost(m, root))
  trunk.position.set(r.x, groundHeight(r), r.z)
  const perBat = r.membrane.length * across + r.chest.length
  const pos = new Array<number>(r.count * perBat * coordinates).fill(0)
  const faces: number[] = []
  function fan(base: number, n: number, reverse = false) {
    for (let i = 1; i < n - 1; i++) {
      if (reverse) faces.push(base, base + i + 1, base + i)
      else faces.push(base, base + i, base + i + 1)
    }
  }
  for (let i = 0; i < r.count; i++) {
    fan(i * perBat, r.chest.length)
    for (const j of [0, 1]) fan(i * perBat + r.chest.length + j * r.membrane.length, r.membrane.length, j === 1)
  }
  const shade = m.paint(r.fur, true)
  shade.backFaceCulling = false
  const flock = m.surface('Vespers', pos, faces, shade)
  flock.setVerticesData(VertexBuffer.PositionKind, pos, true)
  const normals = pos.slice()
  flock.setVerticesData(VertexBuffer.NormalKind, normals, true)
  flock.alwaysSelectAsActiveMesh = true
  const origin = new Vector3(r.x, groundHeight(r), r.z)
  flock.position.copyFrom(origin)
  flock.setEnabled(false)
  m.shadows.removeShadowCaster(flock, false)
  return ({ time, camera, weather }: WildlifeFrame, world?: Snapshot) => {
    const range = distance(camera, r)
    trunk.setEnabled(range < r.watch + r.watch)
    if (range > r.watch || weather.hour < r.departure || weather.hour > r.last) {
      flock.setEnabled(false)
      return
    }
    const islandTime = (weather.hour - dawnHour) * daySeconds / hoursPerDay
    const start = (r.departure - dawnHour) * daySeconds / hoursPerDay
    const span = (r.last - r.departure) * daySeconds / hoursPerDay
    const preview = start + (islandTime - start + time) % span
    const group = world ? batFlight(world, time) : batFlight({ islandTime, weather }, preview)
    let k = 0
    for (const bat of group) {
      if (!bat) {
        const to = k + perBat * coordinates
        pos.fill(0, k, to)
        k = to
        continue
      }
      const dx = Math.sin(bat.heading), dz = Math.cos(bat.heading)
      const climb = Math.sin(bat.pitch), forward = Math.cos(bat.pitch)
      const bank = Math.sin(bat.roll), flat = Math.cos(bat.roll)
      function vertex(x: number, y: number, z: number) {
        if (!bat) return
        const side = x * flat - y * bank
        const up = y * flat + x * bank
        const along = z * forward - up * climb
        pos[k++] = bat.x - origin.x + (side * dz + along * dx) * r.boost
        pos[k++] = bat.y - origin.y + (up * forward + z * climb) * r.boost
        pos[k++] = bat.z - origin.z + (along * dz - side * dx) * r.boost
      }
      for (const [x, y, z] of r.chest) vertex(x, y, z)
      for (const side of sides) for (const [x, z, flex] of r.membrane) {
        vertex(side * x * (1 - flex * bat.beat * bat.beat * r.high), bat.beat * r.stroke * flex, z)
      }
    }
    VertexData.ComputeNormals(pos, faces, normals)
    flock.updateVerticesData(VertexBuffer.NormalKind, normals)
    flock.updateVerticesData(VertexBuffer.PositionKind, pos)
    flock.setEnabled(group.some(Boolean))
  }
}
