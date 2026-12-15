import { sashWidth } from './window-seats'
import { windowFlowers } from './seabrook-gardens'
import { windowGarden as plant, paintShop } from './geometry/rooms'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Scene } from '@babylonjs/core/scene'
import type { MeshFactory } from '../island-meshes'
import type { StarterBuilding } from '../worlds/starter/layout/places'
import { coastalDetails as style } from './geometry/coastal-architecture'
import { roofCut } from '../roof-cut'
import { joinery, starterHouseModel } from './geometry/starter-house'
import { createTextureSample } from './surface-textures'

const half = 0.5
const across = [-1, 1]
const rightAngle = Math.PI * half
type Front = StarterBuilding['frontage']
type Surface = keyof typeof style.grain
type Atlas = ReturnType<typeof createTextureSample>['diffuse']
const textures = new WeakMap<Scene, Partial<Record<Surface, Atlas>>>()
const materials = new WeakMap<Scene, Map<string, StandardMaterial>>()

// Every tint shares the same two mipmapped samples. Only close, shallow relief
// belongs in the pigment. Tile edges, sill shadows and boards have real profiles.
export function coastalPaint({ scene }: MeshFactory, id: Surface, tint: string) {
  const dyes = materials.get(scene) ?? new Map<string, StandardMaterial>()
  const existing = dyes.get(id + tint)
  if (existing) return existing
  const samples = textures.get(scene) ?? {}
  const { repeat, contrast } = style.grain[id]
  samples[id] ??= createTextureSample(scene, id === 'plaster' ? 'grain' : 'fractal', repeat, contrast).diffuse
  const paint = new StandardMaterial(id + tint, scene)
  paint.diffuseColor = Color3.FromHexString(tint)
  paint.diffuseTexture = samples[id]
  paint.specularColor = Color3.Black()
  dyes.set(id + tint, paint)
  textures.set(scene, samples)
  materials.set(scene, dyes)
  return paint
}

export function entranceDye(front: Front) {
  return front && Object.hasOwn(style.palette, front) ? style.palette[front as keyof typeof style.palette] : joinery.marine
}

export function roofSeams(m: MeshFactory, root: TransformNode, b: StarterBuilding, edge: number, width: number) {
  const { seams, eaves } = style
  const { rise, bias } = roofCut(b.frontage)
  const run = edge - bias
  const side = Math.sign(run), length = Math.hypot(run, rise)
  const angle = side * Math.atan2(rise, Math.abs(run))
  const centerY = b.h + rise * half, centerZ = (edge + bias) * half
  const paint = coastalPaint(m, 'slate', b.roof)
  const offset = starterHouseModel.roof.slope.thickness * half
  const seamY = centerY + Math.cos(angle) * offset, seamZ = centerZ + Math.sin(angle) * offset
  if (b.frontage === 'blue' || b.frontage === 'boatwright' || b.frontage === 'clinic' || b.frontage === 'keeper') {
    const n = Math.round(width / seams.spacing)
    for (let i = 1; i < n; i++) m.box((i / n - half) * width, seamY, seamZ, seams.width, seams.height, length, paint, root).rotation.x = angle
  }
  else {
    const n = Math.round(length / seams.rowSpacing)
    for (let i = 1; i < n; i++) {
      const t = i / n - half
      m.box(0, seamY - t * rise, seamZ + t * run, width - seams.edge, seams.width, seams.height, paint, root).rotation.x = angle
    }
  }
  for (const end of across) m.box(end * width * half, centerY, centerZ, seams.edge, seams.bury + seams.edge, length, joinery.ivory, root).rotation.x = angle
  for (let i = 0; i <= eaves.count; i++) {
    const x = (i / eaves.count - half) * b.w
    m.box(x, b.h - eaves.height * half, edge - side * eaves.tail, eaves.bracket, eaves.height, eaves.tail + eaves.depth, eaves.ink, root)
  }
  m.box(0, b.h - eaves.height * half, edge - side * eaves.depth, width, eaves.bracket, eaves.depth, eaves.ink, root)
}

function chimneyStack(m: MeshFactory, root: TransformNode, home: StarterBuilding) {
  const { chimney: c } = style
  const { rise, bias } = roofCut(home.frontage)
  const x = home.w * c.offset * (home.frontage === 'baker' ? 1 : -1)
  const z = bias + c.toward
  const top = home.h + rise + c.crown
  const height = rise + c.crown + c.base
  m.box(x, top - height * half, z, c.breadth, height, c.depth, c.brick, root)
  for (let i = 1; i <= c.bands; i++) {
    const y = top - c.cap * i
    m.box(x, y, z, c.breadth + style.seams.width, style.seams.width, c.depth + style.seams.width, c.mortar, root)
  }
  m.box(x, top, z, c.breadth + c.proud, c.cap, c.depth + c.proud, style.shade.under, root)
  for (const side of across) {
    const at = x + side * c.stagger
    m.cylinder(at, top + c.pot * half, z, c.pot - c.cap, c.pot, c.pot, c.sides, c.brick, root)
    m.cylinder(at, top + c.pot, z, c.pot, c.pot, c.cap, c.sides, c.mortar, root)
  }
}

function veranda(m: MeshFactory, root: TransformNode, home: StarterBuilding) {
  const { vestibule: v, steps, shade } = style
  const front = -home.d * half, z = front - v.offset
  const width = home.w + v.edge
  const paint = coastalPaint(m, 'slate', home.roof)
  const dye = entranceDye(home.frontage)
  m.box(0, v.top, z, width + v.edge, v.wood, v.depth, paint, root).rotation.x = v.pitch
  m.box(0, v.top - v.drop, front - v.depth, width + v.edge, v.foot, v.wood, dye, root)
  const { rail } = paintShop
  const head = v.top - v.drop
  const postTop = head + rail.rebate
  const postFace = front - v.depth + v.wood
  const widthAtFront = width - v.edge
  m.box(0, head, postFace, widthAtFront, rail.soffit, v.wood + rail.rebate, dye, root)
  m.box(0, head - v.foot * half, front - v.depth, width + v.edge, rail.rebate, v.wood + rail.rebate, joinery.ivory, root)
  const open = home.frontage === 'amber'
  if (!open) m.box(0, v.floor * half, z, width, v.floor, v.depth, shade.under, root)
  const pitch = width / v.boards
  if (!open) for (let i = 0; i < v.boards; i++) m.box((i + half) * pitch - width * half, v.floor, z, pitch - v.boardGap, steps.edge, v.depth, steps.oak, root)
  if (!open) m.box(0, steps.rise * half, front - v.depth - steps.depth * half, steps.width, steps.rise, steps.depth, shade.plinth, root)
  for (const side of across) {
    const x = width * half - v.edge
    const post = front - v.depth + v.wood
    for (const at of open ? [x] : [x, v.rail.gap]) {
      m.box(side * at, postTop * half, post, v.wood, postTop, v.wood, joinery.ivory, root)
      m.box(side * at, head - v.foot, post, rail.block, v.wood, rail.block, dye, root)
      m.box(side * at, v.footHeight, post, v.foot + rail.rebate, rail.rebate, v.foot + rail.rebate, joinery.ivory, root)
      m.box(side * (at - rail.wing), head - rail.wing, post, rail.rebate, rail.length, rail.rebate, dye, root).rotation.z = side * rail.angle
      m.box(side * at, head - rail.wing, post + rail.wing, rail.rebate, rail.length, rail.rebate, dye, root).rotation.x = -rail.angle
      m.box(side * at, head, z, v.wood, rail.soffit, v.depth, dye, root)

      m.box(side * at, v.footHeight * half, post, v.foot, v.footHeight, v.foot, dye, root)
    }
    if (open) continue
    const span = x - v.rail.gap, y = v.floor + v.rail.height
    m.box(side * (x - span * half), y, post, span, v.wood, v.wood, dye, root)
    for (let i = 1; i < v.rail.divisions; i++) m.box(side * (x - span * i / v.rail.divisions), y - v.rail.height * half, post, v.rail.post, v.rail.height, v.rail.post, joinery.ivory, root)
  }
}

function flowerBox(m: MeshFactory, root: TransformNode, home: StarterBuilding, side: number, kind: keyof typeof plant.heads) {
  const { windowBox: f } = style
  const { windows } = starterHouseModel
  const { centre, scale } = sashWidth(home.w)
  const width = f.w * scale
  const x = side * centre, y = home.h * windows.heightRatio - f.y, z = -home.d * half - f.setback
  const dye = entranceDye(home.frontage)
  const { bracket: b, rim } = plant
  const top = y + f.h * half
  m.box(x, y, z, width, f.h, f.depth, dye, root)
  m.box(x, top, z, width + rim, rim, f.depth + rim, joinery.ivory, root)
  m.box(x, top + rim * half, z, width - rim, rim, f.depth - rim, plant.soil, root)
  for (const sign of across) {
    const px = x + sign * b.run
    m.box(px, y - f.h * half, z, b.w, b.w, f.depth, plant.beam, root)
    m.box(px, y - b.y, z, b.w, b.brace, b.w, plant.beam, root).rotation.x = b.tilt
  }
  windowFlowers(m, root, x, top + rim, z - plant.front, width, kind)
}

export function hasVeranda(front: Front) {
  return front === 'amber' || front === 'gardener' || front === 'baker'
}

export function details(m: MeshFactory, root: TransformNode, home: StarterBuilding) {
  const { shade, drain, steps } = style
  const { w, h, d, frontage } = home
  const front = -d * half
  m.box(0, 0, 0, w + shade.lip + shade.depth, shade.y, d + shade.lip + shade.depth, shade.under, root)
  if (hasVeranda(frontage)) veranda(m, root, home)
  else {
    m.box(0, steps.rise * half, front - steps.offset, steps.width, steps.rise, steps.depth, shade.plinth, root)
    m.box(0, steps.rise, front - steps.offset, steps.width, steps.edge, steps.depth, steps.oak, root)
  }
  if (frontage === 'baker' || frontage === 'amber' || frontage === 'weaver' || frontage === 'tea' || frontage === 'school') chimneyStack(m, root, home)
  if (frontage === 'blue' || frontage === 'gardener' || frontage === 'weaver' || frontage === 'tea') {
    for (const side of across) flowerBox(m, root, home, side, frontage)
  }
  for (const side of across) {
    const x = side * (w * half - drain.inset), z = side * (d * half + drain.offset)
    m.cylinder(x, h * half, z, drain.radius, drain.radius, h, style.chimney.sides, drain.metal, root)
    for (const y of drain.rings) m.cylinder(x, y, z, drain.collar, drain.collar, drain.radius, style.chimney.sides, shade.under, root)
  }
}

export function lantern(m: MeshFactory, root: TransformNode, home: StarterBuilding) {
  const { tower: t } = style
  const x = home.frontage === 'school' ? 0 : home.w * style.chimney.offset
  const y = home.h + roofCut(home.frontage).rise + t.loft
  m.box(x, y - t.height * half, 0, t.width, t.height, t.width, joinery.ivory, root)
  m.box(x, y, 0, t.width + t.post, t.window, t.width + t.post, t.shade, root)
  for (const sx of across) for (const sz of across) m.box(x + sx * t.width * half, y, sz * t.width * half, t.post, t.height, t.post, joinery.ivory, root)
  m.cylinder(x, y + t.window * half + t.ridge * half, 0, 0, Math.SQRT2 * (t.width + t.overhang), t.ridge, t.sides, home.roof, root).rotation.y = rightAngle * half
  m.sphere(x, y + t.window * half + t.ridge, 0, t.pinnacle, t.pinnacle, t.pinnacle, joinery.bronze, root)
}

export function netLoft(m: MeshFactory, root: TransformNode, b: StarterBuilding) {
  const { loft: l } = style
  const y = b.h + roofCut(b.frontage).rise * half
  const face = -b.d * half
  const z = face + l.depth * half
  const x = b.frontage === 'blue' ? b.w * joinery.repair.x : 0
  m.box(x, y, z, l.span, l.rise, l.depth, entranceDye(b.frontage), root)
  m.box(x, y + l.rise * half + l.trim, z, l.span + l.lip, l.trim, l.depth + l.lip, b.roof, root).rotation.x = l.pitch
  if (b.frontage !== 'boatwright') return
  const { bracket: g } = style
  m.box(0, g.y, face - g.projection, g.w, g.w, g.length, style.eaves.ink, root)
  m.box(0, g.y - g.projection, face - g.projection, g.w, g.w, g.length, style.eaves.ink, root).rotation.x = g.pitch
  // A retired pulley over the boatwright's old loft door.
  m.cylinder(0, g.y - g.w, face - g.length, g.ring, g.ring, g.gauge, style.chimney.sides, joinery.bronze, root).rotation.z = rightAngle
  m.cylinder(0, g.y - g.w, face - g.length, g.bore, g.bore, g.gauge + l.trim, style.chimney.sides, style.eaves.ink, root).rotation.z = rightAngle
}
