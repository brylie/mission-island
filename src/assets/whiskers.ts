import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { CrewAppearance } from '../crew-appearance'
import type { MeshFactory } from '../island-meshes'
import { sweptDetail } from './crew-shapes'
import { faceDepth } from './face-surface'
import { growth as g } from './geometry/salon'

const components = 3
const pair = 2
const forward = [0, 0, 1] as const

export function whiskers(m: MeshFactory, root: TransformNode, a: CrewAppearance, color: string) {
  const style = a.whiskers
  if (!style || style === 'none') return
  const positions: number[] = [], indices: number[] = [], tones: number[] = []
  function knot(x: number, y: number, z: number, shade: number) {
    positions.push(x, y, z)
    tones.push(shade, shade, shade, 1)
  }
  for (const side of [-1, 1]) {
    if (style !== 'shadow') {
      const curve = g.moustache.map(([x, y, w, d]) => [side * x, y, faceDepth(x, y, a) + d * g.shade, w, d] as const)
      const lock = sweptDetail(m, root, 'Curled moustache', color, curve, forward)
      lock.receiveShadows = false
    }
    if (style === 'tache') continue
    const columns = (g.beard.length - 1) * g.samples
    for (let i = 0; i <= columns; i++) {
      const index = Math.min(Math.floor(i / g.samples), g.beard.length - pair)
      const part = i / g.samples - index
      const [x, top, base] = g.beard[index].map((v, k) => v + (g.beard[index + 1][k] - v) * part)
      const wave = Math.sin(i * g.grain + Math.cos(i * g.gleam))
      for (let j = 0; j <= g.rows; j++) {
        const t = j / g.rows, roll = Math.sin(t * Math.PI)
        const grain = Math.cos((j + side * i) * g.grain)
        const u = x - g.sweep * t * i / columns
        const y = top + (base - top) * t + g.rough * (wave + grain)
        const z = faceDepth(u, y, a) + g.lift
        const k = positions.length / components
        const shade = g.shade + g.gleam * roll + g.ripple * wave
        if (style === 'shadow') {
          if (grain < 0 || !i) continue
          knot(side * u - g.blade, y, z, shade)
          knot(side * u + g.blade, y, z, shade)
          knot(side * u + g.blade * grain, y - g.bristle, z + g.lift, shade)
          indices.push(k, k + 1, k + pair)
          continue
        }
        knot(side * u, y - g.length * t * (1 - i / columns), z + g.fullness * roll * shade, shade)
        if (!i || !j) continue
        const prev = k - g.rows - 1
        if (side > 0) indices.push(prev - 1, k - 1, k, prev - 1, k, prev)
        else indices.push(prev - 1, k, k - 1, prev - 1, prev, k)
      }
    }
  }
  if (!positions.length) return
  const jaw = m.surface('Jawline', positions, indices, color, root)
  jaw.setVerticesData(VertexBuffer.ColorKind, tones)
  jaw.receiveShadows = false
}
