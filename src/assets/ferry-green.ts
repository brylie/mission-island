import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { printRoom } from './print-room'
import { printRoom as room } from './geometry/print-room'
import { paintedStock } from './painted-stock'
import { gathering, greenModel, joinerRoute } from './geometry/green-life'
import { assembly, benchBoard, settleFrame } from './garden-room'
import type { MeshFactory } from '../island-meshes'
import type { GreenLife } from '../green-life'
import { groundHeight } from '../terrain'

const { bell: b, finishes: f, stall: s } = greenModel
const sides = [-1, 1]
const half = 0.5
const { bell, bench, stall } = gathering

function bellFrame(m: MeshFactory, part: TransformNode) {
  const pitch = bell.w * half - b.margin
  for (const side of sides) {
    const x = side * pitch
    m.box(x, b.feet[1] * half, 0, ...b.feet, m.paintSurface('stone', '#998673'), part)
    m.box(x, bell.h * half, 0, b.post, bell.h, b.post, f.dark, part)
    m.box(side * (pitch - b.margin), bell.h - b.margin, 0, b.cleat, b.cleat, b.tie, f.spruce, part).rotation.z = b.slant * side
    m.box(0, bell.h + b.ridge, side * b.offset, ...b.roof, f.spruce, part).rotation.x = b.pitch * side
  }
  m.box(0, bell.h, 0, bell.w, b.cross, b.cross, f.dark, part)
  m.box(0, b.engravingY, b.plateZ, ...b.plate, f.spruce, part)
  const { sizes, mast, sail, plane, tilt } = greenModel.keepsake
  const z = b.plateZ - b.plate[2] * half
  for (const side of sides) {
    m.box(side * b.tie, b.engravingY, z, ...sizes, f.gold, part).rotation.z = side * tilt
    m.box(side * b.tie, b.engravingY, z, ...mast, f.gold, part).rotation.z = side * b.slant
  }
  m.box(0, b.engravingY, z, ...sizes, f.gold, part)
  m.box(0, b.engravingY + plane, z, ...sail, f.cream, part)
}

function bellMetal(m: MeshFactory, root: TransformNode) {
  for (let i = 1; i < b.profile.length; i++) {
    const [above, top] = b.profile[i - 1], [below, bottom] = b.profile[i]
    m.cylinder(0, -(above + below) * half, 0, top, bottom, below - above, b.sides, i === b.profile.length - 1 ? f.gold : f.brass, root)
  }
  m.sphere(0, -b.drop, 0, b.clapper, b.clapper, b.clapper, f.shadow, root)
}

export function market(m: MeshFactory, part: TransformNode) {
  const { w, h, d } = stall
  const width = w / s.drawers
  for (const side of sides) {
    const x = side * (w * half - s.post)
    m.box(x, s.height * half, 0, s.post, s.height, s.post, f.dark, part)
    m.box(x - side * s.edge, s.height - s.edge, 0, s.stock, s.brace, s.stock, f.wood, part).rotation.z = s.tilt * side
    m.box(x, h * half, 0, s.post, h, d - s.post - s.stock, f.spruce, part)
  }
  m.box(0, s.height, 0, w + s.edge, s.post, s.post, f.dark, part)
  m.box(0, h, 0, w, s.lip, d, f.wood, part)
  m.box(0, h * half, 0, w - s.post, h, d - s.post, f.spruce, part)
  const c = room.cabinet
  const z = -(d + s.plank) * half
  const dy = (h - s.edge) * half - c.trim
  const dx = (width - s.reveal) * half - c.trim
  for (let i = 0; i < s.drawers; i++) {
    const x = width * (i + half) - w * half
    const colour = c.panelling[i]
    m.box(x, h * half, -d * half, width - s.reveal, h - s.edge, s.plank, colour, part)
    for (const sign of sides) {
      m.box(x, h * half + sign * dy, z, dx + dx, c.trim, c.rim, f.wood, part)
      m.box(x + sign * dx, h * half, z, c.trim, dy + dy + c.trim, c.back, f.wood, part)
    }
    const y = h - s.edge - c.step
    m.cylinder(x, y, z, c.plate, c.plate, c.setting, c.sides, f.dark, part).rotation.x = Math.PI * half
    m.cylinder(x, y, z - c.setting, c.neck, c.neck, c.neck, c.sides, f.brass, part).rotation.x = Math.PI * half
    m.sphere(x, y, z - c.neck, s.ring, s.ring, c.knob, f.gold, part)
  }
  printRoom(m, part)
}

export function sail(m: MeshFactory, root: TransformNode) {
  const { strips, drop, thickness, overhang, tilt } = s.cloth
  const width = (stall.w + overhang) / strips
  const depth = stall.d + overhang + overhang
  for (let i = 0; i < strips; i++) {
    const x = width * (i + half - strips * half)
    const dye = i % sides.length ? f.cream : f.berry
    m.box(x, s.height + s.lip, 0, width, thickness, depth, dye, root).rotation.x = tilt
    const hem = s.height + s.lip + Math.sin(tilt) * depth * half
    const front = -depth * half * Math.cos(tilt)
    m.box(x, hem - drop * half, front, width, drop, thickness, dye, root)
    m.box(x, hem - drop - room.hood.welting * half, front, width, room.hood.welting, thickness, f.gold, root)
    if (i === room.hood.repair) {
      m.box(x, hem - drop * half, front - thickness * half, ...room.hood.patch, f.cream, root).rotation.z = room.hood.slope
    }
  }
  for (const side of sides) {
    const x = side * (stall.w * half - s.post)
    m.box(x, s.height, 0, room.hood.leg, room.hood.leg, depth, f.dark, root).rotation.x = tilt
  }
  paintedStock(root)
}

function cargoSquare(m: MeshFactory, root: TransformNode) {
  const { width, stroke, y } = s.target
  for (const side of sides) {
    m.box(side * width * half, y, 0, stroke, stroke, width, f.gold, root)
    m.box(0, y, side * width * half, width, stroke, stroke, f.gold, root)
  }
}

export function createFerryGreen(m: MeshFactory) {
  function place(name: string, draw: (mesh: MeshFactory, root: TransformNode) => void, at: { x: number, z: number }, rise = 0, heading = 0) {
    const group = assembly(m, name, (root) => draw(m, root))
    group.position.set(at.x, groundHeight(at) + rise, at.z)
    group.rotation.y = heading
    return group
  }
  const frame = place('Ferry frame', bellFrame, bell)
  const metal = place('Old ferry bell', bellMetal, bell, b.head)
  const base = place('Old bench', (mesh, root) => {
    settleFrame(mesh, root, bench.w, f.dark)
    const { legInset, timber, seat, apron } = greenModel.bench
    for (const side of sides) {
      mesh.box(0, seat - apron, side * (bench.d - timber) * half, bench.w - legInset, timber, apron, f.wood, root)
      mesh.box(side * (bench.w * half - legInset), seat, 0, apron, timber, apron, f.gold, root)
    }
  }, bench, 0, Math.PI)
  const boards = [false, true].map((back) => place('Replacement board', (mesh, root) => benchBoard(mesh, root, bench.w, back, f.wood), bench, 0, Math.PI))
  const pull = place('Bell pull', (mesh, root) => {
    mesh.cylinder(0, -b.drop - b.tie * half, 0, s.plank, s.plank, b.tie, b.sides, f.cream, root)
    mesh.sphere(0, -b.drop - b.tie, 0, b.clapper, b.clapper, b.clapper, f.berry, root)
  }, bell, b.head)
  const work = place('Ferry Green stall', market, stall)
  const awning = place('Kit’s sail', sail, stall)
  const square = place('Sailcloth bay', cargoSquare, joinerRoute.drop)
  return (visible: boolean, life: GreenLife, delivered: boolean, elapsed: number, playable: boolean) => {
    for (const part of [frame, metal, base, work]) part.setEnabled(visible)
    awning.setEnabled(visible && delivered)
    square.setEnabled(visible && !delivered)
    boards.forEach((board, index) => {
      board.setEnabled(visible && index < life.repairs.length)
    })
    pull.setEnabled(visible && playable)
    pull.rotation.x = metal.rotation.x = elapsed >= 0 ? b.swing * Math.sin(elapsed * b.speed) * Math.exp(-elapsed * b.decay) : 0
  }
}
