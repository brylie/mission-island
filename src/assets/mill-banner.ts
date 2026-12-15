import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { hanging as b } from './geometry/mill-hanging'
import { joinery } from './geometry/starter-house'
import { mill } from './geometry/old-mill'
import { lanternWater } from './geometry/lantern-site'

const half = 0.5
const across = [-1, 1]
const { hall } = lanternWater

function cloth(ctx: CanvasRenderingContext2D) {
  function block(points: readonly (readonly number[])[], dye: string) {
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.fillStyle = dye
    ctx.fill()
  }
  ctx.fillStyle = b.hem
  ctx.fillRect(0, 0, b.nx, b.ny)
  ctx.strokeStyle = b.ink
  ctx.lineWidth = b.thread
  ctx.setLineDash([b.stitch])
  ctx.strokeRect(b.row, b.row, b.nx - b.row / half, b.ny - b.row / half)
  ctx.beginPath()
  ctx.rect(b.rim, b.rim, b.nx - b.rim / half, b.ny - b.rim / half)
  ctx.clip()
  ctx.fillStyle = b.sky
  ctx.fillRect(0, 0, b.nx, b.ny)
  ctx.fillStyle = b.day
  ctx.fillRect(...b.window)
  ctx.fillStyle = b.disc
  ctx.beginPath()
  ctx.arc(...b.light, 0, Math.PI / half)
  ctx.fill()
  block(b.hill, b.twilight)
  ctx.fillStyle = b.pond
  ctx.fillRect(0, b.horizon, b.nx, b.ny)
  block(b.bank, b.shadow)
  block(b.spur, b.shadow)
  const random = seededRandom(b.seed)
  for (const [x, y] of b.pines) {
    const w = (b.horizon - y) * b.furrow
    block([[x, y], [x + w, b.horizon], [x - w, b.horizon]], b.shadow)
  }
  for (const [x, y] of b.birds) {
    const backlit = Math.hypot(x - b.light[0], y - b.light[1]) < b.light[2]
    block(b.shape.map(([dx, dy]) => [x + dx, y + dy]), backlit ? b.ink : b.glint)
  }
  let span = b.blaze
  for (let y = b.horizon; y < b.bottom; y += b.beam) {
    const offset = (random() - half) * b.flicker
    ctx.fillStyle = random() > half ? b.glint : b.ripple
    ctx.fillRect(b.light[0] + offset - span, y, span / half, b.stitch)
    span *= b.tail
  }
  ctx.globalAlpha = b.dye
  for (let i = 0; i < b.grain; i++) {
    ctx.fillStyle = i % across.length ? b.ink : b.hem
    ctx.fillRect(random() * b.nx, random() * b.ny, b.stitch, 1)
  }
}

export function banner(m: MeshFactory, root: TransformNode) {
  const name = 'Six at dusk'
  const material = new StandardMaterial(name, m.scene)
  const pattern = new DynamicTexture(name, { width: b.nx, height: b.ny }, m.scene, true)
  cloth(pattern.getContext() as CanvasRenderingContext2D)
  pattern.update()
  material.diffuseTexture = pattern
  material.specularColor.setAll(0)
  const w = b.width * half, h = b.height * half
  const hanger = b.y + h + b.loop
  const left = b.x - w, right = b.x + w, top = b.y + h, base = b.y - h
  const z = b.z - b.nip
  m.surface(name, [left, base, z, right, base, z, right, top, z, left, top, z], [...joinery.signIndices], material, root, [0, 0, 1, 0, 1, 1, 0, 1])
  m.box(b.x, b.y, b.z, b.width, b.height, b.nip, b.ink, root)
  const rail = m.cylinder(b.x, hanger, z, b.dowel, b.dowel, b.width + b.margin / half, b.sides, b.cord, root)
  rail.rotation.z = Math.PI * half
  for (const side of across) {
    const x = b.x + side * (w + b.margin * half)
    m.box(x, hanger, b.z, b.stud, b.stud, hall.d - b.z / half, mill.beams, root)
  }
  for (let i = 0; i < b.tabs; i++) {
    const x = left + (i + half) * b.width / b.tabs
    m.box(x, top + b.loop * half, z, b.strap, b.loop + b.dowel, b.dowel, b.hem, root)
  }
}
