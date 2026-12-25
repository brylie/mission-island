import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { Material } from '@babylonjs/core/Materials/material'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { StarterBuilding } from '../worlds/starter/layout/places'
import { against, faces, openingsIn, roomWalls, type RoomPlan } from '../walk-in-rooms'
import { joinery } from './geometry/starter-house'
import { shopfront as s } from './geometry/walk-in-shell'

const half = 0.5
const sides = [-1, 1]

type Opening = RoomPlan['openings'][number]

function casing(m: MeshFactory, root: TransformNode, building: StarterBuilding, wall: number, { x, w, sill, head, face = 'front' }: Opening) {
  const { casing: c, ledge, bar } = s
  const paint = m.paint(c.colour)
  const height = head - sill
  const piece = (along: number, y: number, width: number, tall: number, thick: number) => {
    const at = against(face, building, along, width, wall * half, thick)
    m.box(at.x, y, at.z, at.w, tall, at.d, paint, root)
  }
  // The frame laps the opening a little, so the end of the wall never shows.
  const depth = wall + c.proud + c.proud
  for (const side of sides) piece(x + side * (w + c.w - c.lap) * half, sill + height * half, c.w + c.lap, height, depth)
  piece(x, head + (c.w - c.lap) * half, w + c.w + c.w, c.w + c.lap, depth)
  if (!sill) return
  piece(x, sill, w + ledge.w, ledge.h, wall + ledge.d)
  piece(x, sill + height * half, bar.w, height, bar.d)
  piece(x, head - bar.transom, w, bar.w, bar.d)
}

function openDoor(m: MeshFactory, root: TransformNode, inside: number, floor: number, { x: centre, w, head }: Opening, dye: string) {
  const { leaf: l, casing: c } = s
  const paint = m.paintSurface('wood', dye), trim = m.paint(c.colour)
  const z = inside + l.gap
  const width = w * l.share, tall = head - l.head - floor, light = width - l.stile
  for (const side of sides) {
    const x = centre + side * (w * half + l.single + width * half)
    m.box(x, floor + l.gap + tall * half, z, width, tall, l.d, paint, root)
    m.box(x, floor + l.lightY, z, light, ...l.light, trim, root)
    m.box(x, floor + l.panelY, z, light, ...l.panel, trim, root)
    m.sphere(x + side * (width * half - l.knob), floor + l.knobY, z + l.d, l.knob, l.knob, l.knob, m.paint('#d49b4c'), root)
  }
  // The mat lies between the leaves, and the sill board closes the step outside.
  m.box(centre, s.mat.h + floor, inside + s.mat.inside, w - s.mat.side - s.mat.side, s.mat.h, s.mat.d, s.mat.colour, root)
}

// Lap boards on a hollow wall stop at each window, where a closed house can
// wrap one board right round.
function boarding(m: MeshFactory, root: TransformNode, building: StarterBuilding, plan: RoomPlan) {
  const { course, relief, lap } = joinery.boards
  const paint = m.paint(building.wall)
  for (const { x, z, w, d, from, to } of roomWalls(building, plan)) {
    for (let y = joinery.plinth.rise + course; y < to; y += course) {
      if (y <= from) continue
      // Proud of the outside only, so nothing shows in the room.
      if (w > d || Math.abs(z) > building.d * half - plan.wall) m.box(x, y, z + Math.sign(z) * relief * half, w, lap, d, paint, root)
      else m.box(x + Math.sign(x) * relief * half, y, z, w, lap, d, paint, root)
    }
  }
}

// The ground floor is hollow. A flat or a loft above stays one solid block, so
// it carries the same roof, painted sashes and gutters as every other house.
export function walkInShell(m: MeshFactory, root: TransformNode, plaster: Material, building: StarterBuilding, plan: RoomPlan, lightable: TransformNode, dye: string) {
  const { w, d, h } = building
  const { wall, storey } = plan
  const front = -d * half
  const stone = m.paintSurface('stone', s.plinth.colour)
  const drop = s.plinth.proud * half
  for (const { x, z, w: width, d: depth, from, to } of roomWalls(building, plan)) {
    m.box(x, (from + to) * half, z, width, to - from, depth, plaster, root)
    if (from) continue
    const across = width > depth
    m.box(x + (across ? 0 : Math.sign(x) * drop), s.plinth.h * half, z + (across ? Math.sign(z) * drop : 0), width, s.plinth.h, depth, stone, root)
  }
  m.box(0, (storey + h) * half, 0, w, h - storey, d, plaster, root)
  if (!plan.upstairs) boarding(m, root, building, plan)
  for (const opening of plan.openings) {
    casing(m, root, building, wall, opening)
    if (opening.sill) continue
    openDoor(m, root, front + wall, plan.floor, opening, dye)
    m.box(opening.x, plan.floor * half, front + wall * half, opening.w, plan.floor, wall, m.paintSurface('wood', s.threshold), root)
  }

  // Clear glass shows the real room. It stays out of the opaque batches.
  const glass = new StandardMaterial('Shop window', m.scene)
  glass.diffuseColor = Color3.FromHexString(s.glass.tint)
  glass.specularColor = Color3.White()
  glass.alpha = s.glass.alpha
  for (const { x, w: width, sill, head, face = 'front' } of plan.openings) {
    if (!sill) continue
    const at = against(face, building, x, width, wall * half, s.glass.d)
    m.box(at.x, (sill + head) * half, at.z, at.w, head - sill, at.d, glass, lightable, false)
  }
}

interface Lining {
  panel: string
  rail: string
  ceiling: string
  joist: string
  paper: string
  height: number
  thick: number
  paperThick: number
  cap: number
  lip: number
  beam: readonly [number, number]
  spacing: number
}

// Panelling, ceiling and joists follow the shell, so a wider room needs no new
// boards. Panels stop at doorways and run on under each window. Painted boards
// above the rail cover the outside render, which the room's lamp cannot light.
// They stand off it far enough not to flicker through binoculars across the village.
export function lineRoom(m: MeshFactory, root: TransformNode, building: StarterBuilding, plan: RoomPlan, l: Lining, paint: (name: string) => Material) {
  const { wall, storey } = plan
  const x = building.w * half - wall, z = building.d * half - wall
  for (const face of faces) {
    const end = face === 'front' || face === 'back' ? x : z
    const strip = (from: number, to: number, bottom: number, top: number, thick: number, dye: string) => {
      if (to <= from || top <= bottom) return
      const at = against(face, building, (from + to) * half, to - from, wall + thick * half, thick)
      m.box(at.x, (bottom + top) * half, at.z, at.w, top - bottom, at.d, paint(dye), root)
    }
    const panel = (from: number, to: number) => {
      strip(from, to, 0, l.height, l.thick, l.panel)
      strip(from, to, l.height - l.cap * half, l.height + l.cap * half, l.lip, l.rail)
    }
    let pier = -end, board = -end
    for (const { x: centre, w: width, sill, head } of openingsIn(plan, face)) {
      const start = centre - width * half, stop = centre + width * half
      strip(pier, start, l.height, storey, l.paperThick, l.paper)
      strip(start, stop, head, storey, l.paperThick, l.paper)
      if (sill) strip(start, stop, l.height, sill, l.paperThick, l.paper)
      else {
        panel(board, start - s.casing.w)
        board = stop + s.casing.w
      }
      pier = stop
    }
    strip(pier, end, l.height, storey, l.paperThick, l.paper)
    panel(board, end)
  }
  m.box(0, storey - l.thick * half, 0, x + x, l.thick, z + z, paint(l.ceiling), root)
  const [width, height] = l.beam
  const count = Math.round((x + x) / l.spacing)
  for (let i = 0; i < count; i++) m.box(((i + half) / count - half) * (x + x), storey - l.thick - height * half, 0, width, height, z + z, paint(l.joist), root)
}
