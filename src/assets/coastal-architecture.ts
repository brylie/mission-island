import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Scene } from '@babylonjs/core/scene'
import type { MeshFactory } from '../island-meshes'
import type { StarterBuilding } from '../worlds/starter/layout/places'
import { coastalDetails as style } from './geometry/coastal-architecture'
import { houseRoofRise, joinery, starterHouseModel } from './geometry/starter-house'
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

export function roofCut(front: Front) {
  return front && Object.hasOwn(style.roofs, front)
    ? style.roofs[front as keyof typeof style.roofs]
    : { rise: houseRoofRise, bias: 0, eave: starterHouseModel.roof.depthOverhang }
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
  const open = home.frontage === 'amber'
  if (!open) m.box(0, v.floor * half, z, width, v.floor, v.depth, shade.under, root)
  const pitch = width / v.boards
  if (!open) for (let i = 0; i < v.boards; i++) m.box((i + half) * pitch - width * half, v.floor, z, pitch - v.boardGap, steps.edge, v.depth, steps.oak, root)
  if (!open) m.box(0, steps.rise * half, front - v.depth - steps.depth * half, steps.width, steps.rise, steps.depth, shade.plinth, root)
  for (const side of across) {
    const x = width * half - v.edge
    const post = front - v.depth + v.wood
    for (const at of open ? [x] : [x, v.rail.gap]) {
      m.box(side * at, v.top * half, post, v.wood, v.top, v.wood, joinery.ivory, root)
      m.box(side * at, v.footHeight * half, post, v.foot, v.footHeight, v.foot, dye, root)
    }
    if (open) continue
    const span = x - v.rail.gap, y = v.floor + v.rail.height
    m.box(side * (x - span * half), y, post, span, v.wood, v.wood, dye, root)
    for (let i = 1; i < v.rail.divisions; i++) m.box(side * (x - span * i / v.rail.divisions), y - v.rail.height * half, post, v.rail.post, v.rail.height, v.rail.post, joinery.ivory, root)
  }
}

function flowerBox(m: MeshFactory, root: TransformNode, home: StarterBuilding, side: number) {
  const { windowBox: f } = style
  const { windows } = starterHouseModel
  const x = side * home.w * windows.sideFraction, y = home.h * windows.heightRatio - f.y, z = -home.d * half - f.setback
  const dye = entranceDye(home.frontage)
  m.box(x, y, z, f.w, f.h, f.depth, dye, root)
  m.box(x, y + f.h * half, z, f.w + f.sprig, f.sprig, f.depth + f.sprig, joinery.ivory, root)
  for (let i = 0; i < f.leaves; i++) {
    const phase = i * f.sway + side
    const px = x + (i / f.leaves - half) * f.w
    const py = y + f.h + f.rise * Math.cos(phase)
    const pz = z + f.rise * Math.sin(phase)
    m.sphere(px, py, pz, f.blade, f.sprig, f.blade, f.foliage[i % f.foliage.length], root, true, f.sections).rotation.z = Math.cos(phase)
    if (Math.cos(phase) > 0) m.sphere(px, py + f.sprig, pz, f.blossom, f.blossom, f.blossom, f.colours[i % f.colours.length], root, true, f.sections)
  }
}

export function hasVeranda(front: Front) {
  return front === 'amber' || front === 'gardener' || front === 'baker'
}

export function details(m: MeshFactory, root: TransformNode, home: StarterBuilding) {
  const { shade, drain, steps, sideLights: s } = style
  const { w, h, d, frontage } = home
  const front = -d * half
  const paint = entranceDye(frontage)
  m.box(0, 0, 0, w + shade.lip + shade.depth, shade.y, d + shade.lip + shade.depth, shade.under, root)
  if (hasVeranda(frontage)) veranda(m, root, home)
  else {
    m.box(0, steps.rise * half, front - steps.offset, steps.width, steps.rise, steps.depth, shade.plinth, root)
    m.box(0, steps.rise, front - steps.offset, steps.width, steps.edge, steps.depth, steps.oak, root)
  }
  if (frontage === 'baker' || frontage === 'amber' || frontage === 'weaver' || frontage === 'tea' || frontage === 'school') chimneyStack(m, root, home)
  if (frontage === 'blue' || frontage === 'gardener' || frontage === 'weaver' || frontage === 'tea') {
    for (const side of across) flowerBox(m, root, home, side)
  }
  for (const side of across) {
    const x = side * (w * half - drain.inset), z = side * (d * half + drain.offset)
    m.cylinder(x, h * half, z, drain.radius, drain.radius, h, style.chimney.sides, drain.metal, root)
    for (const y of drain.rings) m.cylinder(x, y, z, drain.collar, drain.collar, drain.radius, style.chimney.sides, shade.under, root)
    const face = w * half
    const y = h * s.rise
    for (const end of across) {
      const at = end * (d * half - s.bay)
      m.box(side * face, y, at, s.ledge, s.height, s.width, joinery.ivory, root)
      m.box(side * (face + s.inset), y, at, s.inset, s.height - s.inset, s.width - s.inset, s.dark, root)
      m.box(side * (face + s.inset), y, at, s.inset + s.tongue, s.pane, s.pane, end > 0 ? s.halfLight : s.dark, root)
      m.box(side * (face + s.inset + s.tongue), y, at, s.drip, s.height, s.drip, joinery.ivory, root)
      m.box(side * (face + s.inset), y - s.height * half, at, s.ledge, s.inset, s.width + s.inset, paint, root)
    }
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
  const spacing = l.span / l.bars
  for (let i = 0; i < l.bars; i++) {
    const at = x + (i + half) * spacing - l.span * half
    m.box(at, y, face, spacing - l.mullion, l.glazing, l.trim, joinery.ivory, root)
    m.box(at, y, face - l.mullion, spacing - l.trim - l.mullion, l.glazing - l.trim, l.trim, style.sideLights.dark, root)
  }
  if (b.frontage !== 'boatwright') return
  const { bracket: g } = style
  m.box(0, g.y, face - g.projection, g.w, g.w, g.length, style.eaves.ink, root)
  m.box(0, g.y - g.projection, face - g.projection, g.w, g.w, g.length, style.eaves.ink, root).rotation.x = g.pitch
  // A retired pulley over the boatwright's old loft door.
  m.cylinder(0, g.y - g.w, face - g.length, g.ring, g.ring, g.gauge, style.chimney.sides, joinery.bronze, root).rotation.z = rightAngle
  m.cylinder(0, g.y - g.w, face - g.length, g.bore, g.bore, g.gauge + l.trim, style.chimney.sides, style.eaves.ink, root).rotation.z = rightAngle
}
