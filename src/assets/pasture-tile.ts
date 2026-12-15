import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { bladeHeight, pastureCell } from '../simulation/turf.ts'
import type { Plant } from './floor-community.ts'
import { instance } from './grass-spray.ts'
import { meadow as m } from './geometry/pasture.ts'
import { shade, blendColor } from './trees/tree-kit.ts'
import { groundLayer as g } from './geometry/ground-layer.ts'

const matrixStride = 16
const lift = 5
const half = 0.5
const band = 0.34
const length = 0.114
const growth = 0.08
const breadth = 0.233
const variety = 0.074
const deep = 0.61
const rim = 0.995
const scatter = 0.136
const sprayCount = 3

// Keep the familiar moving grass, but give each root in Island Farm one
// growth cell. Only those few tiles need mutable buffers.
export function pastureTile() {
  const stalks: { cell: number, base: number, index: number }[] = []
  function add(data: number[], tints: number[], at: Plant, random: () => number) {
    for (let n = 0; n < sprayCount; n++) {
      const x = at.x + (random() - half) * scatter
      const z = at.z + (random() - half) * scatter
      const cell = pastureCell({ x, z })
      if (cell < 0) continue
      const edge = Math.min(x - m.x, z - m.z, m.x + m.width - x, m.z + m.depth - z)
      const feather = Math.min(1, edge / rim)
      if (random() > feather + band) continue
      const height = (length + at.richness * growth + random() * variety) * (deep + band + (1 - feather) * deep)
      const width = breadth + random() * growth
      const hue = shade(blendColor(g.colour.green, at.hue, deep), deep + random() * band)
      const angle = at.angle + n * Math.PI * deep
      stalks.push({ cell, index: data.length + lift, base: height })
      instance(data, tints, { ...at, x, z, width, height, hue, angle })
    }
  }
  function bind(mesh: Mesh, buffer: Float32Array) {
    let last = ''
    const live = stalks.length > 0
    mesh.thinInstanceSetBuffer('matrix', buffer, matrixStride, !live)
    if (!live) return
    return (grass: string) => {
      if (last === grass) return
      let touched = false
      for (const { cell, index, base } of stalks) {
        const height = Math.fround(base * bladeHeight(grass, cell))
        if (height === buffer[index]) continue
        buffer[index] = height
        touched = true
      }
      last = grass
      if (touched) mesh.thinInstanceBufferUpdated('matrix')
    }
  }
  return { add, bind }
}
