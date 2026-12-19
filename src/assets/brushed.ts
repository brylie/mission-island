import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { CrewAppearance } from '../crew-appearance'
import { locks as h } from './geometry/crew-hair.ts'
import { coilDepth, fittedHaircut } from './crew-haircuts.ts'
import { headSection } from './crew-scalp.ts'

const twice = 2
const tau = twice * Math.PI
const components = 3
const { sin, cos, abs, max, min, pow } = Math
const crownShift = (clipped: boolean, t: number) => clipped ? 0 : h.under * (1 - t)
const rounded = (x: number) => Math.sign(x) * pow(abs(x), h.soft)
const flat = (x: number) => min(1, max(0, x))

// Use a single indexed mesh per cut. Areas between ridges are darker
// so the direction of the comb still reads in diffuse evening light.
function bundle() {
  const pos: number[] = [], indices: number[] = [], tones: number[] = []
  function knot(x: number, y: number, z: number, tone: number, row: number, col: number, columns: number) {
    const i = pos.length / components
    pos.push(x, y, z)
    tones.push(tone, tone, tone, 1)
    if (!row || !col) return
    const a = i - columns - 1
    indices.push(a - 1, a, i - 1, a, i, i - 1)
  }
  return { knot, pos, indices, tones }
}

function finish(m: MeshFactory, parent: TransformNode, shade: string, pos: number[], indices: number[], tones: number[]) {
  const mesh = m.surface('Combed locks', pos, indices, shade, parent)
  mesh.setVerticesData(VertexBuffer.ColorKind, tones)
  mesh.receiveShadows = false
  m.shadows.addShadowCaster(mesh, false)
  return mesh
}

function crownShape(cap: boolean, swept: boolean, angle: number) {
  const loft = cap ? h.ripple : swept ? h.full : h.pulled
  const split = Math.tanh((sin(angle) + h.parting) / h.fan)
  const sweep = cap ? h.worn : swept ? h.sweep.comb * split : h.sweep.comb * sin(angle)
  return { loft, sweep }
}

// Start at the whorl, sweep off centre towards a temple and let the
// last section hang free of the skull. The sideburn and nape are separate
// lengths, so a cap still has a visible broken fringe below its band.
export function brushed(m: MeshFactory, parent: TransformNode, shade: string, style: CrewAppearance['hair'], cap: boolean) {
  if (!cap && (style === 'coils' || style === 'puff')) return fittedHaircut(m, parent, 'coils', shade)
  const { knot, pos, indices, tones } = bundle()
  const bob = style === 'waves', swept = style === 'short' || bob
  const { count, rows, columns, curl } = h.sweep
  const start = cap ? h.cap : h.top
  const pitch = tau / count
  for (let i = 0; i < count; i++) {
    const angle = pitch * i, front = max(0, cos(angle)), back = max(0, -cos(angle))
    const side = abs(sin(angle)), phase = h.pitch * i, wave = sin(phase)
    const temple = pow(side, h.templePower) * h.down
    const length = h.nape + (h.bang - h.nape) * pow(front, h.part) + h.lower * side - temple
    const fringe = swept ? h.fringe * max(0, sin(angle + h.combOffset)) * front + h.under * side * front : 0
    const long = bob && (back || side > h.side)
    const hairline = length - fringe + h.wave * (wave + cos(h.ruffle * i))
    const end = long ? h.long + wave * h.bob : cap ? min(h.cap - h.under, hairline) : hairline
    const { loft, sweep } = crownShape(cap, swept, angle)
    const volume = loft * (1 + wave * h.fall)
    const bend = sin(angle * Math.PI) * h.drift
    const longWeight = Number(Boolean(long))
    const taper = h.roll - longWeight * h.part
    const turn = h.turn * wave * front
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, tip = flat((t - h.taper) / (1 - h.taper))
      const weight = sin(t * Math.PI)
      const y = start + (end - start) * t * t
      const floor = long ? h.clip : h.lower
      const section = headSection(max(floor, y))
      const tuck = cap ? h.band.inset * flat((y - h.band.start) / h.band.span) : 0
      const direction = angle - sweep * (1 - t) - (swept ? (h.break * front + bend * side) * weight : 0) + turn * tip * tip + weight * curl * sin(t * tau + phase)
      const arc = pitch * h.width * (1 - taper * tip * tip)
      const projection = (cap ? 0 : h.full * (1 - t) * (1 - t)) + (long ? h.curl * sin(t * h.waveRate + back) * t - h.inward * tip * tip : 0)
      const crest = loft * (cap ? 0 : 1 - t) + volume * weight * front * h.fall + h.whorl * weight * front * wave * loft / h.full
      for (let k = 0; k <= columns; k++) {
        const part = Math.round(k * (h.sculpt.length - 1) / columns)
        const a = direction + (twice * k / columns - 1) * arc
        const flare = h.sculpt[part] * (h.padding + volume * (h.fall + weight)) * (1 - tip * h.taper)
        const pad = (cap ? h.thread : h.stroke) + projection + flare - tuck - (long ? 0 : h.tuck * tip * tip * tip)
        const root = flat(t / h.partDrop)
        const x = rounded(sin(a)) * (section.width + pad) * root - crownShift(!swept || cap, t) * root
        const z = rounded(cos(a)) * (section.depth + pad) * root + section.center
        const lift = crest - h.under * tip * longWeight * h.sculpt[part] + flare * weight * (1 - t) - h.arch * weight * side * volume / h.full * h.part
        const tone = (h.base + h.glow * weight + h.worn * wave) * h.ink[part]
        knot(x, y + lift * root + loft * (1 - root), z, tone, j, k, columns)
      }
    }
  }
  return finish(m, parent, shade, pos, indices, tones)
}

// A closed shell keeps each puff full even when its edge is backlit.
// The same rounded coils continue across the crown and each moving tie.
function puffShell() {
  const { knot, pos, indices, tones } = bundle()
  const { rows, sides, size, lift } = h.clump
  for (let row = 0; row <= rows; row++) {
    const latitude = Math.PI * row / rows
    const y = cos(latitude), radial = sin(latitude)
    for (let col = 0; col <= sides; col++) {
      const angle = tau * col / sides
      const x = radial * sin(angle), z = radial * cos(angle)
      const relief = coilDepth(x, y, z)
      const radius = size + lift * relief
      knot(x * radius, y * radius, z * radius, h.base + h.glow * relief, row, col, sides)
    }
  }
  return { pos: Object.freeze(pos), indices: Object.freeze(indices), tones: Object.freeze(tones) }
}

// Only the local shape is shared. Each tie owns its mesh and vertex buffers.
let shell: ReturnType<typeof puffShell> | undefined
export function cloud(m: MeshFactory, parent: TransformNode, color: string) {
  const { pos, indices, tones } = shell ??= puffShell()
  return finish(m, parent, color, pos.slice(), indices.slice(), tones.slice())
}
