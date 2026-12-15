import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { fullTurnRadians } from '../math/angles'
import type { MeshFactory } from '../island-meshes'
import { assembly } from './garden-room'
import { rope } from './boat-loft'
import { vane as v } from './geometry/windfish'

const half = 0.5
const across = Math.PI * half
const sides = [-1, 1]
const xyz = 3

// Tove's class riveted a little weather fish out of tea tins. Two halves
// meet at the back and belly. Flared plates keep the silhouette in mist.
function fishPaint() {
  const d = v.stripe
  const back = Color3.FromHexString(d.back), chine = Color3.FromHexString(d.chine), belly = Color3.FromHexString(d.belly)
  return (i: number, t: number) => {
    const y = Math.cos(t)
    const light = 1 - d.age * Math.sin(i * d.scuff + t * d.n)
    const paint = y > d.bias
      ? Color3.Lerp(chine, back, Math.min(1, (y - d.bias) / d.flare))
      : Color3.Lerp(chine, belly, Math.max(0, -y))
    return [paint.r * light, paint.g * light, paint.b * light, 1]
  }
}

function hammered(m: MeshFactory, root: TransformNode) {
  const pos: number[] = [], indices: number[] = [], paint: number[] = []
  const tint = fishPaint()
  const stride = v.sides + 1
  for (const [i, [x, y, arch, beam]] of v.skin.entries()) {
    for (let j = 0; j <= v.sides; j++) {
      const t = fullTurnRadians * j / v.sides
      const k = pos.length / xyz
      paint.push(...tint(i, t))
      pos.push(x, y + arch * Math.cos(t), beam * Math.sin(t))
      if (j && i)indices.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride)
    }
  }
  const body = m.surface('Hammered copper belly', pos, indices, '#ffffff', root)
  body.setVerticesData(VertexBuffer.ColorKind, paint)
  const { x, y, w, h, d } = v.nose
  m.sphere(x, y, 0, w, h, d, v.brass, root)
  for (const sign of sides) {
    let last: Vector3 | undefined
    for (const [px, py, pz] of v.gill) {
      const pin = new Vector3(px, py, sign * pz)
      if (last) rope(m, root, v.milk, v.belt.nib)(last, pin)
      last = pin
    }
  }
}

type Profile = readonly (readonly [number, number])[]
function tin(m: MeshFactory, root: TransformNode, outline: Profile, color: string) {
  const count = outline.length
  const side = v.belt.nib * half
  const points: number[] = [], faces: number[] = []
  for (const z of [-side, side]) {
    for (const [x, y] of outline) points.push(x, y, z)
  }
  for (let index = 0; index < count; index++) {
    const next = (index + 1) % count
    const a = index, b = next, c = index + count, d = next + count
    faces.push(a, b, d, d, c, a)
    if (index && next) faces.push(0, next, index, count, c, d)
  }
  return m.surface('Clipped tin fin', points, faces, color, root)
}

export function weatherFish(m: MeshFactory) {
  const { spindle, y, length, joint, hole, collar } = v.vane
  const { from, gap, centre, dot, nib } = v.belt
  return assembly(m, 'The fish that flew', (node) => {
    hammered(m, node)
    m.cylinder(0, y, 0, spindle, joint, length, v.sides, v.brass, node)
    m.cylinder(0, y - half * length, 0, hole, hole, collar, v.sides, v.repair, node)
    for (const fin of v.plates) tin(m, node, fin, v.brass)
    const ink = [v.milk, v.eye, v.milk]
    for (const sign of sides) {
      const painted = tin(m, node, v.sideFin, v.repair)
      painted.position.z = sign * v.lateral.at(-1)!
      painted.rotation.x = -sign * across * half
      for (const [i, [x, up, z, size, depth]] of v.accent.entries()) {
        m.sphere(x, up, sign * z, size, size, depth, ink[i], node)
      }
      for (const [x, y, z, w, h, d] of v.blot) m.sphere(x, y, sign * z, w, h, d, v.milk, node)
      for (const [i, beam] of v.lateral.entries()) {
        const offset = i === v.belt.blip ? nib : 0
        m.sphere(from + gap * i, centre + offset, sign * beam, dot, dot, nib, i === v.belt.blip ? v.milk : v.brass, node)
      }
    }
  })
}

export function bridleRing(m: MeshFactory, color: string) {
  const { eye, stock, segments, sleeve } = v.cuff
  return assembly(m, 'Braided eye', (root) => {
    const braid = CreateTorus('Whipped line', { diameter: eye + eye, thickness: stock, tessellation: segments }, m.scene)
    braid.rotation.x = across
    braid.material = m.paint(color)
    braid.parent = root
    braid.isPickable = false
    braid.receiveShadows = true
    for (const sign of sides) {
      m.cylinder(sign * eye, 0, 0, v.cuff.band, v.cuff.band, v.cuff.whip, v.cuff.wraps, v.milk, root)
    }
    m.cylinder(0, -eye, 0, stock, stock + v.belt.nib, sleeve, segments, v.brass, root)
  })
}
