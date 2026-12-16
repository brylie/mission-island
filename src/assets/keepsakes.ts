import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { stormBoard } from '../simulation/storm-board'
import { groundHeight, waterLevel } from '../terrain'
import { distance, type Point } from '../world'
import { fieldMesh } from './field-mesh'
import { kestrel } from './geometry/bay-bells'
import { print as p, flotsam as f, tokens as t } from './geometry/keepsakes'
import { orchard } from './geometry/old-close'

type Paper = CanvasRenderingContext2D
const half = 0.5
const turn = Math.PI + Math.PI

function face(m: MeshFactory, root: TransformNode, name: string, width: number, height: number, w: number, h: number, ink: (ctx: Paper) => void) {
  const mat = new StandardMaterial(name, m.scene)
  const tex = new DynamicTexture(name, { width, height }, m.scene, true)
  ink(tex.getContext() as Paper)
  tex.hasAlpha = true
  tex.update()
  mat.diffuseTexture = tex
  mat.backFaceCulling = false
  mat.specularColor.setAll(0)
  mat.emissiveColor.setAll(p.glow)
  const mesh = m.surface(name, [-w, -h, 0, w, -h, 0, w, h, 0, -w, h, 0], [...p.triangles], mat, root, [...p.uv])
  root.onDisposeObservable.addOnce(() => mat.dispose(false, true))
  return mesh
}

function dot(ctx: Paper, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, turn)
  ctx.fill()
}

function bells(ctx: Paper) {
  ctx.fillStyle = kestrel.cream
  ctx.fill(new Path2D(p.band))
  for (const [x, y, size] of p.bells) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    ctx.fillStyle = kestrel.trim
    ctx.fill(new Path2D(p.bell))
    ctx.fillStyle = p.paper
    ctx.fill(new Path2D(p.shine))
    ctx.restore()
  }
}

function scuff(ctx: Paper, count: number, length: number) {
  const random = seededRandom(p.seed)
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = random() < half ? '#ffe4aa63' : '#65371541'
    ctx.fillRect(random() * ctx.canvas.width, random() * ctx.canvas.height, length * random(), 1 + random() * p.grain)
  }
}

function crossing(ctx: Paper) {
  ctx.fillStyle = p.sky
  ctx.fillRect(0, 0, p.width, p.height)
  for (const [colour, shape] of p.art) {
    ctx.fillStyle = colour
    ctx.fill(new Path2D(shape))
  }
  ctx.fillStyle = kestrel.lap
  for (const x of p.windows) dot(ctx, x, p.windowY, p.radius)
  ctx.save()
  const [x, y, s] = p.paint
  ctx.translate(x, y)
  ctx.scale(s, s)
  bells(ctx)
  ctx.restore()
  scuff(ctx, p.chips, p.grain)
}

export function harbourPrint(m: MeshFactory, wall: TransformNode, width: number) {
  const root = new TransformNode('Hall lane', m.scene)
  root.parent = wall
  root.position.x = width * half
  root.rotation.y = -Math.PI * half
  m.box(p.x, p.y, -p.offset, ...p.frame, p.frameColor, root)
  m.box(p.x, p.y, -p.offset, ...p.slip, p.paper, root)
  face(m, root, 'Across the bay', p.width, p.height, p.w, p.h, crossing).position.set(p.x, p.y, -p.face)
}

function chips(ctx: Paper) {
  ctx.beginPath()
  for (const [x, y] of f.outline) ctx.lineTo(x, y)
  ctx.closePath()
  ctx.clip()
  ctx.fillStyle = f.driftwood
  ctx.fillRect(0, 0, p.width, f.height)
  ctx.translate(0, f.offset)
  ctx.fillStyle = kestrel.lap
  ctx.fillRect(0, 0, p.width, f.height - f.offset - f.offset)
  bells(ctx)
  for (const x of f.bolts) {
    ctx.fillStyle = kestrel.teak
    dot(ctx, x, f.boltY, f.radius)
    ctx.fillStyle = kestrel.shade
    dot(ctx, x, f.boltY, f.cap)
  }
  scuff(ctx, f.chips, f.grain)
}

// The cut edge shares the painted outline, including the missing splinters.
function brokenEdge(m: MeshFactory, board: TransformNode) {
  const pos: number[] = [], indices: number[] = []
  const rim = [...f.outline, f.outline[0]]
  for (const [x, y] of rim) {
    const u = (1 - x / p.width / half) * f.w, v = (y / f.height / half - 1) * f.h
    pos.push(u, -f.depth * half, v, u, f.depth * half + f.lift, v)
  }
  const stride = 2
  for (let i = 0; i < f.outline.length; i++) {
    const a = i * stride, b = a + stride
    indices.push(a, b + 1, b, a, a + 1, b + 1)
  }
  m.surface('Broken oak', pos, indices, f.edge, board)
}

function strand(m: MeshFactory) {
  const root = new TransformNode('Shellglass drift', m.scene)
  const random = seededRandom(p.seed)
  const mesh = fieldMesh(random)
  for (const strand of f.wrack) {
    mesh.tube(strand.map(([dx, dz, r]) => {
      const x = f.x + dx, z = f.z + dz
      return [x, groundHeight({ x, z }) + r * half, z, r] as const
    }), f.brown, f.olive)
  }
  for (const [dx, dz, size] of f.snippets) {
    for (let j = 0; j < f.flakes; j++) {
      const x = f.x + dx + size * random(), z = f.z + dz + size * random(), r = size * (half + random())
      mesh.pad([x, groundHeight({ x, z }), z], [r * half, r * half, r], j === 0 ? f.sand : random() < half ? f.olive : f.brown, turn * random())
    }
  }
  mesh.draw(m, root, 'Tide scraps')
  const board = new TransformNode('Three bells', m.scene)
  board.parent = root
  brokenEdge(m, board)
  const paint = face(m, board, 'Salt paint', p.width, f.height, f.w, f.h, chips)
  paint.rotation.x = Math.PI * half
  paint.rotation.z = Math.PI
  paint.position.y = f.depth * half + f.lift
  return { root, board }
}

export function washedPaint(m: MeshFactory) {
  let item: ReturnType<typeof strand> | undefined
  return (eye: Point, seconds: number) => {
    if (distance(eye, f) > f.reach) {
      item?.root.setEnabled(false)
      return
    }
    item ??= strand(m)
    const { board, root } = item
    root.setEnabled(true)
    const site = stormBoard(seconds)
    board.setEnabled(site.landed > 0)
    const y = Math.max(groundHeight(site) + f.bed, waterLevel - f.h * (1 - site.landed))
    board.position.set(site.x, y, site.z)
    board.rotation.y = site.yaw
  }
}

function token(ctx: Paper, tag: typeof t.tags[number]) {
  ctx.beginPath()
  ctx.roundRect(t.margin, t.top, t.width, t.height, tag.radius)
  ctx.clip()
  ctx.fillStyle = tag.face
  ctx.fill()
  ctx.strokeStyle = tag.rim
  ctx.lineWidth = t.line
  ctx.stroke()
  ctx.fillStyle = tag.ink
  for (const [x, y, r] of t.paw) dot(ctx, x, y, r)
  ctx.font = t.font
  ctx.textAlign = 'center'
  ctx.fillText(tag.name, t.center, t.y, t.width - t.top)
  scuff(ctx, t.scuffs, p.grain)
}

export function walkingTags(m: MeshFactory, post: TransformNode) {
  const pair = t.tags.map((tag, i) => {
    const [x, y, z] = orchard.studs[i + 1]
    const hanger = new TransformNode(tag.name, m.scene)
    hanger.parent = post
    hanger.position.set(x, y, z)
    const mesh = fieldMesh(seededRandom(p.seed + i))
    const loop = Array.from({ length: t.steps + 1 }, (_, j) => {
      const a = turn * j / t.steps
      return [Math.sin(a) * t.radius, Math.cos(a) * t.radius - tag.drop + t.loop, t.z, t.wire] as const
    })
    mesh.tube(loop, t.edge)
    for (const side of [-1, 1]) mesh.tube([[0, 0, 0, t.wire], [side * t.wire, -t.z, t.z, t.wire], [0, t.radius - tag.drop + t.loop, t.z, t.wire]], t.fibre)
    mesh.draw(m, hanger, 'Twine and brass')
    const label = face(m, hanger, tag.name, t.size, t.size, t.w, t.w, (ctx) => token(ctx, tag))
    label.rotation.y = Math.PI
    label.position.set(0, -tag.drop, t.z + t.wire)
    return { hanger, tag }
  })
  return (time: number) => {
    for (const { hanger, tag } of pair) hanger.rotation.z = tag.twist + t.swing * Math.sin(time + turn * tag.twist)
  }
}
