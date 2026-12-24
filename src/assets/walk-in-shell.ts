import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { Material } from '@babylonjs/core/Materials/material'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { StarterBuilding } from '../worlds/starter/layout/places'
import { roomWalls, type RoomPlan } from '../walk-in-rooms'
import { shopfront as s } from './geometry/tea-room'

const half = 0.5
const sides = [-1, 1]

type Opening = RoomPlan['openings'][number]

function casing(m: MeshFactory, root: TransformNode, front: number, wall: number, { x, w, sill, head }: Opening) {
  const { casing: c, ledge, bar } = s
  const paint = m.paint(c.colour)
  const z = front + wall * half, depth = wall + c.proud + c.proud
  const height = head - sill
  for (const side of sides) m.box(x + side * (w + c.w) * half, sill + height * half, z, c.w, height, depth, paint, root)
  m.box(x, head + c.w * half, z, w + c.w + c.w, c.w, depth, paint, root)
  if (!sill) return
  m.box(x, sill, z, w + ledge.w, ledge.h, wall + ledge.d, paint, root)
  m.box(x, sill + height * half, z, bar.w, height, bar.d, paint, root)
  m.box(x, head - bar.transom, z, w, bar.w, bar.d, paint, root)
}

function openDoor(m: MeshFactory, root: TransformNode, inside: number, dye: string) {
  const { leaf: l, casing: c } = s
  const paint = m.paintSurface('wood', dye), trim = m.paint(c.colour)
  const z = inside + l.gap
  for (const side of sides) {
    const x = side * l.x
    m.box(x, l.gap + l.h * half, z, l.w, l.h, l.d, paint, root)
    m.box(x, l.lightY, z, ...l.light, trim, root)
    m.box(x, l.panelY, z, ...l.panel, trim, root)
    m.sphere(x + side * l.knobX, l.knobY, z + l.d, l.knob, l.knob, l.knob, m.paint('#d49b4c'), root)
  }
}

// The ground floor is hollow. The flat above stays one solid block, so it
// carries the same roof, painted sashes and gutters as every other house.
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
  m.box(0, s.mat.h + plan.floor, front + wall + s.mat.inside, s.mat.w, s.mat.h, s.mat.d, s.mat.colour, root)
  for (const opening of plan.openings) casing(m, root, front, wall, opening)
  openDoor(m, root, front + wall, dye)

  // Clear glass shows the real room. It stays out of the opaque batches.
  const glass = new StandardMaterial('Shop window', m.scene)
  glass.diffuseColor = Color3.FromHexString(s.glass.tint)
  glass.specularColor = Color3.White()
  glass.alpha = s.glass.alpha
  for (const { x, w: width, sill, head } of plan.openings) {
    if (sill) m.box(x, (sill + head) * half, front + wall * half, width, head - sill, s.glass.d, glass, lightable, false)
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
  gap: number
  cap: number
  lip: number
  beam: readonly [number, number]
  spacing: number
}

// Panelling, ceiling and joists follow the shell, so a wider room needs no new
// boards. Panels stop at doorways and run on under each window.
export function lineRoom(m: MeshFactory, root: TransformNode, { w, d }: Pick<StarterBuilding, 'w' | 'd'>, { wall, storey, openings }: RoomPlan, l: Lining, paint: (name: string) => Material) {
  const x = w * half - wall, z = d * half - wall
  const along = (centre: number, width: number, side: number) => {
    m.box(centre, l.height * half, side * (z - l.thick * half), width, l.height, l.thick, paint(l.panel), root)
    m.box(centre, l.height, side * (z - l.lip * half), width, l.cap, l.lip, paint(l.rail), root)
  }
  for (const side of sides) {
    m.box(side * (x - l.thick * half), l.height * half, 0, l.thick, l.height, z + z, paint(l.panel), root)
    m.box(side * (x - l.lip * half), l.height, 0, l.lip, l.cap, z + z, paint(l.rail), root)
  }
  along(0, x + x, 1)
  // Painted boards above the rail cover the outside render, which the room's lamp cannot light.
  const upper = storey - l.height
  for (const side of sides) m.box(side * (x - l.gap), l.height + upper * half, 0, l.gap + l.gap, upper, z + z, paint(l.paper), root)
  m.box(0, l.height + upper * half, z - l.gap, x + x, upper, l.gap + l.gap, paint(l.paper), root)
  const paper = (from: number, to: number, bottom: number) => m.box((from + to) * half, (bottom + storey) * half, l.gap - z, to - from, storey - bottom, l.gap + l.gap, paint(l.paper), root)
  let pier = -x
  for (const { x: centre, w: width, head } of openings) {
    paper(pier, centre - width * half, l.height)
    paper(centre - width * half, centre + width * half, head)
    pier = centre + width * half
  }
  paper(pier, x, l.height)
  let left = -x
  for (const door of openings.filter(({ sill }) => !sill)) {
    const end = door.x - door.w * half - s.casing.w
    along((left + end) * half, end - left, -1)
    left = door.x + door.w * half + s.casing.w
  }
  along((left + x) * half, x - left, -1)
  m.box(0, storey - l.thick * half, 0, x + x, l.thick, z + z, paint(l.ceiling), root)
  const [width, height] = l.beam
  const count = Math.round((x + x) / l.spacing)
  for (let i = 0; i < count; i++) m.box(((i + half) / count - half) * (x + x), storey - l.thick - height * half, 0, width, height, z + z, paint(l.joist), root)
}
