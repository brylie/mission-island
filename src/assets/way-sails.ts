import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { groundHeight } from '../terrain'
import type { MeshFactory } from '../island-meshes'
import { westSails } from '../west-track'
import { westWalk as w } from './geometry/west-track'
import { facetBatch, type Corner } from './stone-facets'
import { createIslandMaterial } from '../materials'
import { Color3 } from '@babylonjs/core/Maths/math.color'

const stripe = 3
const clothBase = '#ffffff'
const both = 2
const halves = [0, Math.PI / both, Math.PI, Math.PI + Math.PI / both]
export function waySails(m: MeshFactory, part: TransformNode) {
  const batch = facetBatch()
  const cloth = createIslandMaterial(m.scene, 'Faded cotton', clothBase)
  cloth.emissiveColor = Color3.FromHexString(w.shine)
  for (const [i, mark] of westSails.entries()) {
    const { x, z, dx, dz, side } = mark
    const size = i === 0 ? w.head : 1
    const height = w.high * size + Math.sin(i * w.high) * w.bend
    const tilt = Math.cos(i * w.step) * w.bend
    const base = groundHeight(mark)
    const at = (out: number, drop: number, wave: number): Corner => {
      const along = side * out + tilt * (height - drop) / height
      return [x + along * dz + wave * dx, base + height - drop, z - along * dx + wave * dz]
    }
    const ring = (drop: number) => halves.map((a) => at(w.thick * Math.sin(a), drop, w.thick * Math.cos(a)))
    const foot = ring(height + w.buried), top = ring(-w.border)
    const face = (points: Corner[], tone: Corner | readonly [number, number, number]) => {
      batch.face(points, tone)
      batch.face([...points].reverse(), tone)
    }
    face(top, w.spar)
    for (const [k, p] of top.entries()) {
      const j = (k + 1) % top.length
      face([p, foot[k], foot[j], top[j]], w.spar)
    }
    const hem = w.crease[w.crease.length - 1][1] * size
    for (const y of [0, hem]) {
      const row = (drop: number) => halves.map((a) => at(w.lacing * Math.sin(a), drop, w.lacing * Math.cos(a)))
      const collar = row(y - w.lacing), base = row(y)
      for (const [index, corner] of collar.entries()) {
        const next = (index + 1) % collar.length
        face([corner, base[index], base[next], collar[next]], w.binding)
      }
    }
    let previous: Corner[] | undefined
    for (const [j, [width, drop, wave, value]] of w.crease.entries()) {
      const line = [at(0, drop * size, 0), at(width * size, drop * size, wave)]
      if (previous) {
        const [r, g, b] = j === stripe ? (i % both ? w.stripe : w.stitch) : w.canvas
        const strip = [previous[1], line[1], line[0]]
        if (j > 1) strip.push(previous[0])
        face(strip, [r * value, g * value, b * value])
      }
      previous = line
    }
  }
  batch.mesh(m, 'Old sailcloth by the track', cloth, part)
}
