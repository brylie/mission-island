import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { createIslandMaterial } from '../materials'
import type { MeshFactory } from '../island-meshes'
import type { Point } from '../world'
import { windAt } from '../island-wind'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import { shoreStone } from './shore-stone'
import { paintedStock } from './painted-stock'
import { shoreMeadow, sailLoftSite, sailLoftFinish } from './geometry/sailmakers-walk'

const { mast, fragments } = sailLoftSite
const { post, sail, stone } = sailLoftFinish
const half = 0.5
const across = [-1, 0, 1]
const rgba = 4

// Notched signal cloth. Each link has the same length at lull and gust.
// A crease starting at the hoist travels downwind to the open points.
function pennant(m: MeshFactory, floor: number) {
  const pos: number[] = [], faces: number[] = [], rgb: number[] = []
  const stride = across.length
  for (let k = 0; k <= sail.panels; k++) {
    for (const [j, side] of across.entries()) {
      pos.push(0, half * side * sail.depth, k / sail.panels * sail.length)
      const colour = k >= sail.from && k <= sail.to ? sail.festive : k ? sail.windward : sail.shadow
      const shade = side < 0 ? sail.shade : 1
      rgb.push(colour[0] * shade, colour[1] * shade, colour[2] * shade, 1)
      if (!k || !j) continue
      const end = k * stride + j
      faces.push(end - stride - 1, end - 1, end, end, end - stride, end - stride - 1)
    }
  }
  const both = createIslandMaterial(m.scene, 'Faded bunting', '#ffffff')
  both.backFaceCulling = false
  both.twoSidedLighting = true
  const flag = m.surface('The pennant at the old loft', pos, faces, both)
  flag.position.set(mast.x, floor + sail.centre, mast.z)
  const normals = new Float32Array(pos.length)
  flag.setVerticesData(VertexBuffer.PositionKind, pos, true)
  flag.setVerticesData(VertexBuffer.NormalKind, normals, true)
  flag.setVerticesData(VertexBuffer.ColorKind, rgb)
  const step = sail.length / sail.panels
  return (time: number, clock: number, camera: Point) => {
    const near = Math.abs(camera.x - mast.x) < sail.visible && Math.abs(camera.z - mast.z) < sail.visible
    if (flag.isEnabled() !== near) flag.setEnabled(near)
    if (!near) return
    const wind = windAt(clock)
    const phase = time * sail.pulse
    const slack = (1 - wind.strength) * sail.forward
    flag.rotation.y = wind.heading
    let x = 0, z = sail.radius, y = 0
    let cursor = 0
    for (let k = 0; k <= sail.panels; k++) {
      const t = k / sail.panels, wave = t * sail.ripple - phase
      const tilt = Math.sin(wave) * t
      const drop = slack * (sail.fall + t) - sail.rise * tilt
      const curve = sail.bend * (1 + t) * Math.cos(wave) + sail.tilt * Math.sin(wave + phase * sail.sag)
      if (k) {
        z += step * Math.cos(drop) * Math.cos(curve)
        x += step * Math.cos(drop) * Math.sin(curve)
        y -= step * Math.sin(drop)
      }
      for (const side of across) {
        const notch = side ? 0 : sail.scallop * t * t * t
        pos[cursor++] = x + side * sail.rise * tilt - notch * Math.sin(curve)
        pos[cursor++] = y + half * side * sail.depth * (1 - t * sail.width) + notch * Math.sin(drop)
        pos[cursor++] = z - notch * Math.cos(curve)
      }
    }
    VertexData.ComputeNormals(pos, faces, normals)
    flag.updateVerticesData(VertexBuffer.PositionKind, pos, true)
    flag.updateVerticesData(VertexBuffer.NormalKind, normals)
  }
}

function courses(m: MeshFactory) {
  const random = seededRandom(shoreMeadow.seed)
  const foot = m.paintSurface('stone', stone.dark), cap = m.paintSurface('stone', stone.light)
  const root = new TransformNode('Footings of the sail loft', m.scene)
  for (const wall of fragments) {
    const ground = groundHeight(wall)
    const course = wall.h * stone.base
    const heart = m.box(wall.x, ground + wall.h * stone.top * half, wall.z, wall.w - stone.edge, wall.h * stone.top, wall.d * stone.depth, foot, root)
    // The rinded stone carries vertex colour. Match it on the plain
    // mortar backing so the whole lower course can share one draw.
    const tint = new Float32Array(heart.getTotalVertices() * rgba)
    const mortar = [stone.mortar, stone.mortar, stone.mortar, 1]
    for (let i = 0; i < tint.length; i += rgba) tint.set(mortar, i)
    heart.setVerticesData(VertexBuffer.ColorKind, tint)
    for (const lower of [false, true]) {
      const stones = Math.ceil(wall.w / stone.blocks) + (lower ? 1 : 0)
      const size = wall.w / stones
      const at = (i: number) => wall.x - wall.w * half + (i + (random() - half) * stone.cut) * size
      let left = at(0)
      for (let i = 0; i < stones; i++) {
        const right = at(i + 1)
        const x = (left + right) * half, z = wall.z + (random() - half) * stone.lean
        const height = lower ? course + stone.edge : wall.h - course + stone.shift
        const y = ground + (lower ? course : wall.h + random() * stone.pin) - height * half
        const angle = (random() - half) * stone.twist
        shoreStone(m, { x, y, z }, (right - left) * stone.lap, height, wall.d, angle, lower ? foot : cap, root)
        left = right
      }
    }
  }
  m.batchModel(root)
}

export function oldSailLoft(m: MeshFactory) {
  courses(m)
  const floor = groundHeight(mast)
  const postGroup = new TransformNode('Last spar', m.scene)
  postGroup.position.set(mast.x, floor, mast.z)
  const height = mast.h - post.cap
  m.cylinder(0, height * half, 0, post.crown, post.foot, height, post.sides, post.oak, postGroup)
  m.cylinder(0, height - post.step * half, 0, post.ring, post.ring, post.step, post.sides, post.paint, postGroup)
  for (const y of post.wraps) {
    const rope = y < fragments[0].h + post.step
    const width = rope ? post.stud : post.foot
    m.cylinder(0, y, 0, width, width, post.band, post.sides, rope ? post.rope : post.iron, postGroup)
  }
  m.sphere(0, height + post.cap * half, 0, post.stud, post.cap, post.stud, post.brass, postGroup)
  paintedStock(postGroup)
  m.batchModel(postGroup)
  return pennant(m, floor)
}
