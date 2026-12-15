import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { bladeHeight } from '../simulation/turf'
import { groundHeight } from '../terrain'
import { patches } from './contact-shade'
import { meadow as m, paddock as g } from './geometry/pasture'
import { buildTreeTemplate } from './trees/tree-template'

const components = 4
const half = 0.5
const halfStep = half * m.step
const lift = 0.012
const edge = 0.32
const fade = 0.65
const cross = 0.23
const { straw, mossTone: moss } = g
const seed = 11614
const variance = 0.174
const base = 0.876
const margin = 1
const alternate = 2

export function meadowFloor(meshes: MeshFactory) {
  // A low continuous thatch under the blade geometry, including the
  // distant tier. Dither the sampling points, feather the four margins.
  const points: number[] = [], faces: number[] = []
  const random = seededRandom(seed)
  const stride = m.columns + margin + margin
  const cells: { index: number, gleam: number, alpha: number }[] = []
  for (let j = -margin; j <= m.rows; j++) for (let i = -margin; i <= m.columns; i++) {
    const x = m.x + i * m.step + halfStep + (random() - half) * cross
    const z = m.z + j * m.step + halfStep + (random() - half) * cross
    const k = cells.length
    const border = Math.min(i, j, m.columns - i - 1, m.rows - j - 1)
    points.push(x, groundHeight({ x, z }) + lift, z)
    cells.push({ index: border < 0 ? -1 : j * m.columns + i, gleam: base + random() * variance, alpha: Math.max(0, Math.min(fade, edge * (border + random()))) })
    if (i < m.columns && j < m.rows) faces.push(k, k + 1, k + stride, k + stride, k + 1, k + stride + 1)
  }
  const colours = new Float32Array(cells.length * components)
  const mesh = meshes.surface('Clipped turf', points, faces, '#ffffff')
  mesh.setVerticesData(VertexBuffer.ColorKind, colours, true, components)
  mesh.hasVertexAlpha = true
  mesh.freezeWorldMatrix()
  let previous = ''
  return (grass?: string) => {
    if (!grass || grass === previous) return
    previous = grass
    let index = 0
    for (const cell of cells) {
      const green = bladeHeight(grass, cell.index)
      for (let c = 0; c < moss.length; c++) colours[index++] = (straw[c] * (1 - green) + green * moss[c]) * cell.gleam
      colours[index++] = cell.alpha
    }
    mesh.updateVerticesData(VertexBuffer.ColorKind, colours)
  }
}

export function farmShade(m: MeshFactory, shade: ShaderMaterial) {
  const { tree, trough } = g
  const contact = patches()
  const plant = (species: 'rowan' | 'bilberry' | 'juniper', spot: { x: number, z: number, scale: number }, i: number) => {
    const { root } = buildTreeTemplate(m, { species, exposure: 'exposed', tier: 'near', seed: tree.seed + i, age: 'mature' })
    root.position.set(spot.x, groundHeight(spot), spot.z)
    root.rotation.y = tree.heading + i
    root.scaling.setAll(spot.scale)
    m.batchModel(root)
    contact.add(spot.x, root.position.y + g.lift, spot.z, 0, 0, { edge: spot.scale * g.tuft, dark: g.tint })
  }
  plant('rowan', tree, 0)
  g.bramble.forEach((b, i) => void plant(i % alternate ? 'juniper' : 'bilberry', b, i + 1))
  const { x, z } = trough
  const y = groundHeight(trough)
  m.box(x, y + g.join, z, ...g.basin, g.algae)
  m.box(x, y + g.line, z, ...g.water, g.wet, undefined, false)
  for (const sign of [-1, 1]) {
    m.box(x + g.lip * sign, y + g.course, z, ...g.along, sign < 0 ? g.stone : g.light)
    m.box(x, y + g.course, z + g.end * sign, ...g.across, sign < 0 ? g.light : g.stone)
  }
  contact.add(x, y + g.lift, z, g.foot, g.end, { edge: g.edge, dark: g.tint })
  contact.draw(m, shade, 'Shade behind the farm')
}
