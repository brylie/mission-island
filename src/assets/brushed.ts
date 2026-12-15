import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { CrewAppearance } from '../crew-appearance'
import { locks as h } from './geometry/crew-hair'
import { headSection } from './crew-scalp'

const twice = 2
const halves = 0.5
const tau = twice * Math.PI
const components = 3
const { sin, cos, abs, max, min, pow } = Math
const crownShift = (clipped: boolean, t: number) => clipped ? 0 : h.under * (1 - t)
const rounded = (x: number) => Math.sign(x) * pow(abs(x), h.soft)
const flat = (x: number) => min(1, max(0, x))

// Use a single indexed mesh per cut. Areas between ridges are darker
// so the direction of the comb still reads in diffuse evening light.
function bundle(m: MeshFactory, parent: TransformNode, shade: string) {
  const pos: number[] = [], indices: number[] = [], tones: number[] = []
  function knot(x: number, y: number, z: number, tone: number, row: number, col: number, columns: number) {
    const i = pos.length / components
    pos.push(x, y, z)
    tones.push(tone, tone, tone, 1)
    if (!row || !col) return
    const a = i - columns - 1
    indices.push(a - 1, a, i - 1, a, i, i - 1)
  }
  function finish() {
    const mesh = m.surface('Combed locks', pos, indices, shade, parent)
    mesh.setVerticesData(VertexBuffer.ColorKind, tones)
    mesh.receiveShadows = false
    m.shadows.addShadowCaster(mesh, false)
    return mesh
  }
  return { knot, finish }
}

// Start at the whorl, sweep off centre towards a temple and let the
// last section hang free of the skull. The sideburn and nape are separate
// lengths, so a cap still has a visible broken fringe below its band.
function loftFor(cap: boolean, coil: boolean, swept: boolean) {
  if (cap) return h.ripple
  if (coil) return h.curl
  return swept ? h.full : h.pulled
}

export function brushed(m: MeshFactory, parent: TransformNode, shade: string, style: CrewAppearance['hair'], cap: boolean) {
  const { knot, finish } = bundle(m, parent, shade)
  const bob = style === 'waves', swept = style === 'short' || bob
  const coil = style === 'coils' || style === 'puff'
  const { count, rows, columns, comb, curl } = coil ? h.coil : h.sweep
  const start = cap ? h.cap : h.top
  const pitch = tau / count
  for (let i = 0; i < count; i++) {
    const angle = pitch * i, front = max(0, cos(angle)), back = max(0, -cos(angle))
    const side = abs(sin(angle)), phase = h.pitch * i, wave = sin(phase)
    const temple = pow(side, h.coilPitch) * h.down
    const length = h.nape + (h.bang - h.nape) * pow(front, halves) + h.lower * side - temple
    const fringe = swept ? h.fringe * max(0, sin(angle + h.combOffset)) * front : 0
    const long = bob && (back || side > h.side)
    const end = (long ? h.long + wave * h.bob : length - fringe + wave * h.wave) + h.wave * cos(h.ruffle * i)
    const loft = loftFor(cap, coil, swept)
    const volume = loft * (1 + wave * h.fall)
    const sweep = cap ? h.worn : swept ? comb : comb * sin(angle)
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, tip = flat((t - h.taper) / (1 - h.taper))
      const weight = sin(t * Math.PI), ripple = sin(t * h.coilPitch + phase)
      const y = start + (end - start) * t * t
      const floor = long ? h.clip : h.lower
      const section = headSection(max(floor, y))
      const direction = angle - sweep * (1 - t) - (swept ? h.break * weight * front : 0) + weight * curl * sin(t * tau + phase) + (coil ? h.twist * ripple : 0)
      const arc = pitch * h.width * (1 - h.roll * tip * tip)
      const projection = (cap ? 0 : h.full * (1 - t) * (1 - t)) + (long ? h.curl * sin(t * tau + phase) * t : 0)
      const crest = volume * (cap ? 0 : 1 - t) + (coil ? h.stroke * ripple : 0)
      for (let k = 0; k <= columns; k++) {
        const part = Math.round(k * (h.sculpt.length - 1) / columns)
        const a = direction + (twice * k / columns - 1) * arc
        const flare = h.sculpt[part] * (h.padding + volume * (h.fall + weight)) * (1 - tip * h.taper)
        const pad = (cap ? h.thread : h.stroke) + projection + flare + (coil ? h.stroke * ripple : 0)
        const root = flat(t / h.partDrop)
        const x = rounded(sin(a)) * (section.width + pad) * root - crownShift(!swept || cap, t) * root
        const z = rounded(cos(a)) * (section.depth + pad) * root + section.center
        const lift = crest + flare * (1 - t) - h.arch * weight * side * volume / h.full * h.part
        const tone = (h.base + h.glow * weight + h.worn * wave) * h.ink[part]
        knot(x, y + lift * root + loft * (1 - root), z, tone, j, k, columns)
      }
    }
  }
  return finish()
}

// Tightly curled ends around a common tie. Each loop has a tapered,
// shaded edge; the whole cluster follows the moving tie.
export function cloud(m: MeshFactory, parent: TransformNode, color: string) {
  const { knot, finish } = bundle(m, parent, color)
  const c = h.clump
  for (let i = 0; i < c.count; i++) {
    const y = 1 - twice * (i + halves) / c.count
    const angle = i * c.angle, radial = Math.sqrt(1 - y * y)
    const n = new Vector3(radial * cos(angle), y, radial * sin(angle))
    const u = new Vector3(-sin(angle), 0, cos(angle))
    const v = Vector3.Cross(n, u)
    for (let j = 0; j <= c.segments; j++) {
      const t = j / c.segments, a = angle + c.twist * t
      for (let k = 0; k <= c.sides; k++) {
        const across = twice * k / c.sides - 1
        const hill = 1 - across * across
        const dist = c.size + c.rough * sin(angle) + c.width * hill - c.width * cos(t * tau)
        const p = n.scale(dist).addInPlace(u.scale(c.orbit * cos(a) + c.width * across)).addInPlace(v.scale(c.orbit * sin(a) + c.width * t))
        knot(p.x, p.y, p.z, h.base + h.glow * hill + h.worn * sin(a), j, k, c.sides)
      }
    }
  }
  return finish()
}
