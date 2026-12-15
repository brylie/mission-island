import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { coastBounds, coastPoint } from '../natural-ground'
import { stationers as s } from './geometry/stationers'

const { bookPaint: p, desk, page, cabinet: c } = s
const half = 0.5
const across = [-1, 1]
const circle = Math.PI + Math.PI
const stripUV = [0, 0, 1, 0, 1, 1, 0, 1]

type Paper = CanvasRenderingContext2D
function leaf(m: MeshFactory, name: string, draw: (ctx: Paper) => void, emit = false) {
  const mat = new StandardMaterial(name, m.scene)
  const texture = new DynamicTexture(name, { width: p.width, height: p.height }, m.scene, true)
  const ctx = texture.getContext() as Paper
  draw(ctx)
  texture.update()
  mat.diffuseTexture = texture
  mat.backFaceCulling = false
  mat.specularColor.setAll(0)
  if (emit) {
    texture.hasAlpha = true
    mat.useAlphaFromDiffuseTexture = true
    mat.disableDepthWrite = true
    mat.emissiveTexture = texture
  }
  return mat
}

function chart(ctx: Paper) {
  const { east, west, south, north } = coastBounds()
  const w = p.width * half, d = p.height * half
  const dx = (east + west) * half, dz = (south + north) * half
  const scale = p.margin * Math.min(p.width / (east - west), p.height / (north - south))
  ctx.fillStyle = s.cream
  ctx.fillRect(0, 0, p.width, p.height)
  ctx.strokeStyle = p.frame
  ctx.strokeRect(p.trim, p.trim, p.width - p.size, p.height - p.size)
  ctx.beginPath()
  for (let k = 0; k < p.detail; k++) {
    const { x, z } = coastPoint(k * circle / p.detail)
    ctx.lineTo(w + scale * (x - dx), d - scale * (z - dz))
  }
  ctx.closePath()
  ctx.strokeStyle = p.crayon
  ctx.lineWidth = p.coast
  ctx.fillStyle = p.wash
  ctx.fill()
  ctx.stroke()
  const [x, y] = p.compass
  ctx.beginPath()
  ctx.arc(x, y, p.size, 0, circle)
  ctx.moveTo(x, y - p.size - p.trim)
  ctx.lineTo(x, y + p.size + p.trim)
  ctx.stroke()
  ctx.fillStyle = s.red
  ctx.font = p.title
  ctx.fillText(p.label, ...p.point)
  ctx.strokeStyle = s.red
  ctx.lineWidth = p.coast * half
  ctx.setLineDash([p.trim, p.coast])
  const [start, a, b, end] = s.memories.flight
  ctx.beginPath()
  ctx.moveTo(...start)
  ctx.bezierCurveTo(...a, ...b, ...end)
  ctx.stroke()
}

export function counterMap(m: MeshFactory, root: TransformNode, front: number) {
  const atlas = leaf(m, 'Tove’s atlas', chart)
  const y = desk.y + page.rise + page.tongue * half + p.lift
  const left = page.x - page.width * half
  const a = front + page.z - page.depth * half, b = a + page.depth
  const rise = page.width * half * half * Math.tan(page.tilt)
  for (const sign of across) {
    const i = sign > 0 ? 1 : 0
    const u = i * half
    const x = left + page.width * u, end = x + page.width * half
    const l = y - sign * rise, h = y + sign * rise
    m.surface('Map', [x, l, a, end, h, a, end, h, b, x, l, b], [...p.triangles], atlas, root, [u, 0, u + half, 0, u + half, 1, u, 1])
  }
}

function oak(ctx: Paper) {
  const { wood, grain, joints, hair, spill, cup, tilt, hand, seed, scuffs, wax, fade, edge } = s.memories
  const tone = ctx.createLinearGradient(0, 0, 0, p.height)
  for (const [i, value] of wood.entries()) tone.addColorStop(i / (wood.length - 1), value)
  ctx.fillStyle = tone
  ctx.fillRect(0, 0, p.width, p.height)
  const random = seededRandom(seed)
  for (let k = 0; k < grain; k++) {
    const y = random() * p.height, x = random() * p.width
    ctx.fillStyle = k % p.trim ? '#561f111f' : '#ffc18040'
    ctx.fillRect(x, y, (random() - half) * p.width, random() * hair)
  }
  for (const y of joints) {
    ctx.fillStyle = '#63331989'
    ctx.fillRect(0, y, p.width, 1)
    ctx.fillStyle = '#ffcc8f70'
    ctx.fillRect(0, y + 1, p.width, hair)
  }
  ctx.strokeStyle = '#662b1a69'
  ctx.beginPath()
  ctx.arc(...cup, tilt, circle - tilt)
  ctx.stroke()
  ctx.fillStyle = '#1f33469c'
  for (const [x, y, r] of spill) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, circle)
    ctx.fill()
  }
  ctx.fillStyle = wax
  ctx.globalAlpha = fade
  for (let i = 0; i < scuffs; i++) {
    ctx.fillRect((hand[0] + hand[2] * random()) * p.width, hand[1] * p.height + edge * random(), edge * random(), p.trim)
  }
}

function paper(ctx: Paper) {
  const a = s.memories
  ctx.fillStyle = s.buff
  ctx.fillRect(0, 0, p.width, p.height)
  ctx.strokeStyle = s.red
  ctx.strokeRect(p.trim, p.trim, p.width - p.size, p.height - p.size)
  ctx.fillStyle = s.ink
  ctx.font = p.title
  for (const [title, x, y] of a.stamps) ctx.fillText(title, x, y)
  ctx.fillRect(...a.line)
}

function face(ctx: Paper) {
  ctx.fillStyle = s.cream
  ctx.fillRect(0, 0, p.width, p.height)
  ctx.strokeStyle = s.honey
  ctx.lineWidth = p.coast
  ctx.strokeRect(p.trim, p.trim, p.width - p.size, p.height - p.size)
  ctx.fillStyle = s.ink
  ctx.font = s.memories.size
  ctx.fillText(s.memories.picture, ...s.memories.tab)
}

export function desktop(m: MeshFactory, root: TransformNode, front: number) {
  const { book, box, memories: a, mail } = s
  const w = desk.width * half, y = desk.y + a.plane
  const z = front + desk.z - desk.depth * half, rear = z + desk.depth
  m.surface('Cup rings', [-w, y, z, w, y, z, w, y, rear, -w, y, rear], [...p.triangles], leaf(m, 'Sanded oak', oak), root, stripUV)
  const [width, height] = a.lettering
  const x = book.x - width * half, h = box.y - box.slot - height * half
  const toe = front + box.front - book.thick - box.copper * half - p.lift
  m.surface('Returns', [x, h, toe, x + width, h, toe, x + width, h + height, toe, x, h + height, toe], [...p.triangles], leaf(m, 'Books', face), root, stripUV)
  const u = mail.size[0] * half, v = mail.size[2] * half
  const letter = m.surface('To the harbour', [-u, 0, -v, u, 0, -v, u, 0, v, -u, 0, v], [...p.triangles], leaf(m, 'Postcard', paper), root, stripUV)
  letter.rotation.y = a.mail.angle
  letter.position.set(a.mail.x, desk.y + a.mail.lift, front + a.mail.z)
}

function oil(ctx: Paper) {
  ctx.scale(p.width, p.height)
  const glow = ctx.createRadialGradient(c.poolX, c.poolZ, 0, c.poolX, c.poolZ, c.shadow)
  glow.addColorStop(0, '#ffb248a8')
  glow.addColorStop(half, '#ff893b46')
  glow.addColorStop(1, '#e78a3b00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 1, 1)
}

export function panelLight(m: MeshFactory, root: TransformNode, front: number) {
  const y = desk.y + p.lift
  const w = desk.width * half
  const z = front + desk.z - desk.depth * half, rear = z + desk.depth
  const mat = leaf(m, 'Brass reading lamp', oil, true)
  const spill = m.surface('Light on oak', [-w, y, z, w, y, z, w, y, rear, -w, y, rear], [...p.triangles], mat, root, stripUV)
  return (lit: boolean) => spill.setEnabled(lit)
}
