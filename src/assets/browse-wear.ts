import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { besideRun, browseRuns, type Run } from '../simulation/browse-runs'
import { highwoodGroundAt } from '../worlds/starter/highwood-habitat'
import { groundHeight } from '../terrain'
import { distance, offset, type Point } from '../world'
import { browseRun as b } from '../worlds/starter/layout/wildlife'

const leg = b.sample * b.steps
const half = 0.5
const across = [-1, -half, 0, half, 1]
const stride = across.length
const sides = [-1, 1]

// Route geometry is static. Sample only segments touching the grass tile.
export function wornGround(centre: Point, radius: number) {
  const segments: { a: Point, dx: number, dz: number, bed: boolean }[] = []
  for (const { run } of browseRuns()) {
    if (distance(run[0], centre) > (run.length - 1) * leg + radius + b.bed) continue
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], z = run[i]
      if (distance(a, centre) > radius + leg + b.bed) continue
      segments.push({ a, dx: z.x - a.x, dz: z.z - a.z, bed: i === 1 })
    }
  }
  return (p: Point) => {
    let factor = 1
    for (const { a, dx, dz, bed } of segments) {
      const t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (leg * leg)))
      const gap = Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz)
      const width = bed ? Math.max(b.throat, b.bed - t * leg) : b.throat
      factor = Math.min(factor, Math.max(b.pressed, (gap - width) / b.shoulder))
    }
    return factor
  }
}

// A feathered ribbon over the existing leaf litter. Give each side a
// separate ragged edge, widening into the flattened bed under cover.
function ribbon(m: MeshFactory, material: ShaderMaterial, { run, seed, before }: Run) {
  const pos: number[] = [], uv: number[] = [], faces: number[] = [], shape: number[] = []
  const random = seededRandom(seed)
  const count = (run.length - 1) * b.steps
  // One soft patch holds an old, eroded pair of slots. These never enter
  // the fresh print buffer or the observer's animal reports.
  let hollow = 1, softest = -Infinity
  for (let i = 1; i < run.length - 1; i++) {
    const { wetness, rock, slope } = highwoodGroundAt(run[i])
    const score = wetness - rock - slope
    if (score > softest) {
      softest = score
      hollow = i
    }
  }
  const lip = before[before.length - 1]
  for (let j = -sides.length; j <= count; j++) {
    const i = Math.max(0, Math.min(run.length - sides.length, Math.floor(j / b.steps)))
    const a = j < 0 ? lip : run[i], next = j < 0 ? run[0] : run[i + 1]
    const prev = j <= 0 ? lip : run[j % b.steps || !i ? i : i - 1]
    const heading = Math.atan2(next.x - prev.x, next.z - prev.z)
    const t = j < 0 ? 1 + j / b.steps : j / b.steps - i
    const at = { x: a.x + (next.x - a.x) * t, z: a.z + (next.z - a.z) * t, heading }
    const width = Math.max(b.bed - Math.abs(j) * b.sample * half, b.width)
    const edges = sides.map(() => width + random() * b.throat)
    const strength = b.shade * (half + random()) * Math.min(1, (count - j) / b.steps, 1 + j * half)
    for (const side of across) {
      const p = offset(at, side * edges[Number(side > 0)], 0)
      pos.push(p.x, groundHeight(p) + b.lift, p.z)
      uv.push(side, j * b.sample + seed % b.room)
      shape.push(-1, j * b.sample - hollow * leg, side * edges[Number(side > 0)], strength)
      if (j === count || side === 1) continue
      const k = uv.length / sides.length - 1
      faces.push(k, k + stride, k + 1, k + 1, k + stride, k + stride + 1)
    }
  }
  const mesh = m.surface('Worn deer run', pos, faces, material, undefined, uv)
  mesh.setVerticesData(VertexBuffer.ColorKind, shape)
  mesh.freezeWorldMatrix()
  return mesh
}

export function browseWear(m: MeshFactory, material: ShaderMaterial) {
  const active = new Map<Run, ReturnType<typeof ribbon>>()
  let previous: Run[] | undefined
  return (eye: Point) => {
    const sites = browseRuns()
    if (sites !== previous) {
      for (const mesh of active.values()) mesh.dispose()
      active.clear()
      previous = sites
    }
    for (const site of sites) {
      if (besideRun(eye, site, b.view)) {
        if (!active.has(site)) active.set(site, ribbon(m, material, site))
      }
      else if (active.has(site)) {
        active.get(site)?.dispose()
        active.delete(site)
      }
    }
  }
}
