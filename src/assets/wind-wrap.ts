import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { garment, sweptDetail } from './crew-shapes'
import { loom as l } from './geometry/loom'
import type { MeshFactory } from '../island-meshes'
import { createIslandMaterial } from '../materials'
import { inkCanvas } from '../ink-canvas'
import { threads, wrapKeys, unpackWrap, type Wrap } from '../wrap'

const front = [0, 0, 1] as const
const half = 0.5
function clasp(m: MeshFactory, root: TransformNode, w: Wrap) {
  garment(m, root, 'Gathered neckerchief', threads[w.ground], l.collar)
  garment(m, root, 'Contrast piping', threads[w.border], l.seam)
  m.sphere(...l.knot, threads[w.ground], root)
  m.sphere(...l.bead, threads[w.mark], root)
  m.sphere(...l.pin, threads[w.light], root)
  sweptDetail(m, root, 'Folded end', threads[w.border], l.ends, front)
}

function image(w: Wrap) {
  const n = l.pixels
  const pixels = inkCanvas(w).getContext('2d')!.getImageData(0, 0, n, n).data
  return new Uint8Array(pixels.buffer)
}

function face(w: Wrap, m: MeshFactory) {
  const tex = RawTexture.CreateRGBATexture(image(w), l.pixels, l.pixels, m.scene, true, false, Texture.TRILINEAR_SAMPLINGMODE)
  tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE
  tex.name = 'Crew cloth'
  const mat = createIslandMaterial(m.scene, 'Printed wrap', '#ffffff')
  mat.diffuseTexture = tex
  mat.backFaceCulling = false
  mat.twoSidedLighting = true
  mat.specularColor.setAll(l.gloss[w.fabric])
  return { dye: mat, stitch: (next: Wrap) => tex.update(image(next)) }
}

function cloth(m: MeshFactory, parent: TransformNode, w: Wrap, hood: boolean) {
  const root = new TransformNode('Wind wrap', m.scene)
  root.parent = parent
  clasp(m, root, w)
  const { dye, stitch } = face(w, m)
  const points: number[] = [], indices: number[] = [], uv: number[] = []
  const width = l.side[w.cut], height = l.drop[w.length]
  for (let j = 0; j <= l.rows; j++) {
    const v = j / l.rows
    for (let i = 0; i <= l.sides; i++) {
      const u = i / l.sides, x = u * l.turn - 1
      const end = w.cut === 'kerchief' ? l.tip * Math.abs(x) : w.cut === 'pennant' ? l.dart * (1 - Math.abs(x)) : l.depth * x * x
      const hem = Math.max(0, (v - l.dartStart) / (1 - l.dartStart))
      const neck = Math.min(1, v / l.warp)
      const span = width * (l.footprint + l.flare * v)
      const back = l.nape + (l.offset + (hood ? l.crest : 0)) * Math.sin(half * Math.PI * neck)
      const y = l.neck - height * v + end * hem * height - x * x * l.droop * (1 - neck)
      const z = -back + l.curve * x * x * v + l.noise * Math.sin(x * l.flutes + v) * v - l.crimp * Math.cos(x * l.cross) * x * x
      points.push(span * x, y, z)
      uv.push(u, v)
      if (!i || !j) continue
      const b = j * (l.sides + 1) + i, a = b - l.sides - 1
      indices.push(a - 1, b - 1, a, a, b - 1, b)
    }
  }
  const mesh = m.surface('Wind wrap', points, indices, dye, root, uv)
  const out = Float32Array.from(points), normals = new Float32Array(out.length)
  mesh.setVerticesData(VertexBuffer.PositionKind, out, true)
  mesh.setVerticesData(VertexBuffer.NormalKind, normals, true)
  const weight = l.flutter[w.fabric]
  function move(time: number, pace: number, damp: number) {
    const sway = weight * (1 - damp * l.damp)
    dye.diffuseColor.setAll(1 - l.shade * damp)
    for (let j = 0; j <= l.rows; j++) {
      const v = j / l.rows, tip = v * v
      const flutter = Math.sin(time * l.breeze - v * l.turn)
      const wave = Math.sin(time * l.speed - v * l.travel)
      const lean = tip * sway * (l.steady + pace)
      for (let i = 0; i <= l.sides; i++) {
        const k = (j * (l.sides + 1) + i) * l.step
        const x = points[k]
        const ridge = Math.sin(l.cross * x + wave + v)
        out[k] = x + lean * l.flap * flutter
        out[k + 1] = points[k + 1] + lean * (l.lift * pace + l.droop * ridge)
        out[k + l.turn] = points[k + l.turn] - tip * (l.depth + pace * l.lift) - lean * (l.flap * ridge + l.billow * wave + l.droop)
      }
    }
    VertexData.ComputeNormals(out, indices, normals)
    mesh.updateVerticesData(VertexBuffer.PositionKind, out)
    mesh.updateVerticesData(VertexBuffer.NormalKind, normals)
  }
  function dispose() {
    for (const piece of root.getChildMeshes())m.shadows.removeShadowCaster(piece, false)
    root.dispose()
    dye.dispose(false, true)
  }
  return { move, dispose, stitch }
}

export function personalWrap(m: MeshFactory, parent: TransformNode) {
  let active: ReturnType<typeof cloth> | undefined
  let previous: string | undefined, raised = false
  return {
    wear(code: string | undefined, hood: boolean) {
      if (previous === code && hood === raised) return
      const wrap = unpackWrap(code)
      if (active && wrap && hood === raised && previous?.slice(0, wrapKeys.length) === code?.slice(0, wrapKeys.length)) {
        active.stitch(wrap)
      }
      else {
        active?.dispose()
        active = wrap ? cloth(m, parent, wrap, hood) : undefined
      }
      raised = hood
      previous = code
    },
    move(time: number, pace: number, damp: number) { active?.move(time, pace, damp) },
  }
}
