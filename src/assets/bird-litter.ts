import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { MeshFactory } from '../island-meshes'
import { smoothstep } from '../math/smoothstep'
import { seededRandom } from '../seeded-random'
import type { BirdTrace } from '../simulation/bird-traces'
import { groundHeight } from '../terrain'
import { distance, type Point } from '../world'
import { litter as l } from './geometry/bird-litter'
import { addPad, emptyMesh, type Rgb, type Vec3 } from './trees/tree-mesh'
import { buildTreeTemplate } from './trees/tree-template'

const half = 0.5
const white = '#ffffff'
const stride = 3

function scatter(m: MeshFactory, mark: BirdTrace) {
  const y = groundHeight(mark)
  const seed = Math.floor(mark.x * l.salt + mark.z)
  const random = seededRandom(seed)
  const data = emptyMesh()
  const slopeX = (groundHeight({ x: mark.x + l.rim, z: mark.z }) - groundHeight({ x: mark.x - l.rim, z: mark.z })) * half / l.rim
  const slopeZ = (groundHeight({ x: mark.x, z: mark.z + l.rim }) - groundHeight({ x: mark.x, z: mark.z - l.rim })) * half / l.rim
  const at = (x: number, z: number) => x * slopeX + z * slopeZ
  function pad(center: Vec3, radii: readonly number[], angle: number, scale: number, top: Rgb, base: Rgb) {
    const start = data.positions.length
    const [a, b, c] = radii
    const radius: Vec3 = [a * scale, b * scale, c * scale]
    addPad(data, { center: [0, 0, 0], radius, segments: l.segments, rings: l.rings, flatten: 0, jitter: () => (random() - half) * l.rough, color: (t) => t > random() ? top : base })
    const p = data.positions
    for (let i = start; i < p.length; i += stride) {
      const j = i + stride - 1
      const x = center[0] + Math.cos(angle) * p[i] - Math.sin(angle) * p[j]
      const z = center[2] + Math.sin(angle) * p[i] + Math.cos(angle) * p[j]
      p[i] = x
      p[i + 1] += center[1] + at(x, z)
      p[j] = z
    }
  }
  function pellet(x: number, z: number, angle: number, size: number) {
    const [long, high, wide] = l.bolus
    const lift = high * size - l.recess
    pad([x, lift, z], l.bolus, angle, size, l.fur, l.felt)
    for (let i = 0; i < l.flecks; i++) {
      const t = i * l.twist
      const u = Math.cos(t) * random(), v = Math.sin(t) * random()
      const a = u * long * size, b = v * wide * size
      const top = lift + high * size * Math.sqrt(1 - u * u - v * v)
      pad([x + a * Math.cos(angle) - b * Math.sin(angle), top, z + a * Math.sin(angle) + b * Math.cos(angle)], l.fibre, t, size, l.dust, l.fur)
    }
  }
  if (mark.kind === 'pellets') {
    for (const [x, z, angle, size] of l.pellets) pellet(x, z, angle + random(), size)
  }
  else {
    pad([0, 0, 0], l.soil, seed, 1, l.dirt, l.humus)
    for (let i = 0; i < l.clods; i++) {
      const t = i * l.twist, r = l.rim * (half + random() * half)
      const leaf = random() < half
      pad([Math.sin(t) * r, l.recess, Math.cos(t) * r], leaf ? l.leaves : l.crumb, t, half + random(), leaf ? l.straw : l.dirt, leaf ? l.oak : l.humus)
    }
  }
  const base = m.surface('Under the bough', data.positions, data.indices, white)
  base.setVerticesData(VertexBuffer.ColorKind, data.colors)
  base.position.set(mark.x, y, mark.z)
  let pine: ReturnType<typeof buildTreeTemplate> | undefined
  function show(fade: number, growth: number) {
    base.scaling.setAll(fade)
    if (!growth && !pine) return
    pine ??= buildTreeTemplate(m, { species: 'pine-sapling', seed, age: 'young', tier: 'near', exposure: 'sheltered' })
    pine.root.position.copyFrom(base.position)
    pine.root.scaling.setAll(fade * growth)
  }
  return { show, dispose() {
    pine?.root.dispose()
    base.dispose()
  } }
}

export function birdLitter(m: MeshFactory) {
  const active = new Map<string, ReturnType<typeof scatter>>()
  return (camera: Point, signs: BirdTrace[] = []) => {
    if (!signs.length && !active.size) return
    const keep = new Set<string>()
    for (const mark of signs) {
      const fade = smoothstep((l.reach - distance(mark, camera)) / l.fade) * mark.size
      if (!fade) continue
      const group = active.get(mark.id) ?? scatter(m, mark)
      group.show(fade, mark.growth)
      active.set(mark.id, group)
      keep.add(mark.id)
    }
    for (const [id, group] of active) if (!keep.has(id)) {
      group.dispose()
      active.delete(id)
    }
  }
}
