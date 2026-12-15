import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { BoundingInfo } from '@babylonjs/core/Culling/boundingInfo'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { fullTurnRadians } from '../math/angles'
import { smoothRange } from '../wildlife-motion'
import { gullGeometry as gull } from './geometry/gull'

const channels = 4
const half = 0.5
const aft = -0.46
const scallop = -0.87
const wrist = 0.38
const fan = 0.68
const counter = 0.41
const under = 0.87
const foldTension = 0.21
const flecked = 3
const speckle = 2
const fraction = 0.67
const taper = 0.59
const flankCurve = 0.009
const dorsal = 0.12
const white = '#ffffff'
const { sides } = gull
const quillSamples = 24

interface WingProfile {
  wingBase: readonly [number, number, number]
  adult: readonly string[]
  wings: readonly (readonly number[])[]
  mantleArch: number
  unit?: number
}

type Pigment = (row: number, along: number, around: number, ink: number) => number

// One sealed, cambered skin per wing. The trailing edge closes around the
// flank while the leading edge rises up and over the shoulder.
function sections(g: WingProfile, young: boolean, pigment?: Pigment) {
  const { wingBase: [shoulder, height, pivot], unit = 1 } = g
  const count = pigment ? quillSamples : gull.rimSegments
  const tones = (young ? gull.barred : g.adult).map((tone) => Color3.FromHexString(tone))
  const colours: number[] = []
  const rows = g.wings.map(([x, y, front, back, depth, z, flank, top, base, thickness, body, margin], row) => {
    const overlay = smoothRange(0, dorsal, x / unit) * (1 - smoothRange(fan * fraction, fan, x / unit))
    const rim = Array.from({ length: count }, (_, i) => {
      const t = i * fullTurnRadians / count
      const u = Math.cos(t), v = Math.sin(t)
      const ink = u < aft ? margin : body
      const mark = pigment ? pigment(row, u, v, ink) : ink
      const barred = young && x < fan && (row + i) % flecked === 0
      const { r, g: green, b } = tones[barred ? (i % speckle ? flecked : speckle) : mark]
      const tint = (v < 0 && !pigment ? under : 1) * (u < scallop ? under : 1)
      colours.push(r * tint, green * tint, b * tint, 1)
      return {
        spreadY: y - height + v * depth,
        spreadZ: half * (front + back + u * (front - back)) - pivot,
        // Span +X swings to -Z and chord +Z rolls to +Y. Thickness
        // must then face -X to preserve the winding of the closed skin.
        foldedX: flank - v * thickness - u * u * thickness * fraction + overlay * (flankCurve * unit - u * g.mantleArch - u * u * flankCurve * unit),
        foldedY: half * (top + base + u * (top - base)) - overlay * g.mantleArch * (1 - taper * u),
      }
    })
    return { x: x - shoulder, z, rim, flex: smoothRange(wrist, fan, x / unit) }
  })
  return { rows, colours, count }
}

export function gullWings(m: MeshFactory, parent: TransformNode, young: boolean) {
  return foldingWings(m, parent, gull, young)
}

export function foldingWings(m: MeshFactory, parent: TransformNode, g: WingProfile, young: boolean, pigment?: Pigment) {
  const { rows, colours, count } = sections(g, young, pigment)
  const { wingBase: [shoulder, height, pivot], unit = 1 } = g
  const points: number[] = [], indices: number[] = [], tone: number[] = []
  for (const [wing, side] of sides.entries()) {
    const base = wing * count * rows.length
    const triangle = (a: number, b: number, c: number) => indices.push(base + a, base + (side < 0 ? c : b), base + (side < 0 ? b : c))
    tone.push(...colours)
    for (let i = 0; i < count; i++) {
      for (let row = 1; row < rows.length; row++) {
        const a = (row - 1) * count + i, b = (row - 1) * count + (i + 1) % count
        triangle(a, b, a + count)
        triangle(b, b + count, a + count)
      }
      const last = (rows.length - 1) * count
      if (i && i < count - 1) {
        triangle(0, i + 1, i)
        triangle(last, last + i, last + i + 1)
      }
    }
  }

  function spread(flap: number, fold: number, sweep: number) {
    let v = 0
    const open = 1 - fold
    const roll = Math.sin(Math.PI * fold)
    for (const side of sides) {
      for (const { x, z, flex, rim } of rows) {
        const a = flap * (1 - flex * counter) + roll * foldTension
        const rise = Math.sin(a), reach = Math.cos(a)
        const backward = sweep + roll * flex * fraction
        const s = Math.sin(backward), c = Math.cos(backward)
        for (const p of rim) {
          const length = x * c + p.spreadZ * s
          points[v++] = side * (open * (shoulder + length * reach - p.spreadY * rise) + fold * p.foldedX)
          points[v++] = open * (height + length * rise + p.spreadY * reach) + fold * p.foldedY
          points[v++] = open * (pivot - x * s + p.spreadZ * c) + fold * z
        }
      }
    }
  }
  spread(0, 0, 0)
  const skin = m.surface('Coverts to primaries', points, indices, white, parent)
  const normals = skin.getVerticesData(VertexBuffer.NormalKind)!
  skin.setVerticesData(VertexBuffer.ColorKind, tone, false, channels)
  skin.setVerticesData(VertexBuffer.PositionKind, points, true)
  skin.setVerticesData(VertexBuffer.NormalKind, normals, true)
  skin.setBoundingInfo(new BoundingInfo(new Vector3(-unit, -unit, -unit), new Vector3(unit, unit, unit)))
  m.shadows.addShadowCaster(skin, false)
  let resting = false
  return (flap: number, fold: number, sweep: number) => {
    if (resting && fold === 1) return
    resting = fold === 1
    spread(flap, fold, sweep)
    VertexData.ComputeNormals(points, indices, normals)
    skin.updateVerticesData(VertexBuffer.PositionKind, points)
    skin.updateVerticesData(VertexBuffer.NormalKind, normals)
  }
}
