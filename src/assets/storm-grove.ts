import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { gathering, greenModel } from './geometry/green-life'
import { assembly } from './garden-room'
import type { MeshFactory } from '../island-meshes'
import { groundHeight } from '../terrain'
import { succession } from '../green-life'
import { shoreStone } from './shore-stone'

const half = 0.5
const across = [-1, 1]
const rightAngle = Math.PI * half
const { blowdown, archive } = gathering
const { storm: s, finishes } = greenModel
const { trunk: t, bough: branch, fungus: cap, shoot: seedling } = s

function fallen(m: MeshFactory, part: TransformNode) {
  const x = blowdown.w * half
  const bark = m.paintSurface('wood', s.bark)
  m.cylinder(0, t.lift, 0, t.tip, t.diameter, blowdown.w, t.sides, bark, part).rotation.z = rightAngle + t.lean
  m.cylinder(x, t.lift, 0, ...s.stump, t.sides, bark, part)
  for (const side of across) {
    m.cylinder(x, t.lift + s.stump[2] * half, side * t.tip * half, t.end, t.tip, t.tip, t.sides, s.scar, part).rotation.z = side * branch.rake
  }
  m.cylinder(-x, t.lift - t.lean * x, 0, t.tip, t.tip, t.end, t.sides, s.heart, part).rotation.z = rightAngle + t.lean
  for (const side of across) {
    m.cylinder(side * branch.spread, t.lift, 0, t.tip * half, t.tip, branch.branch, t.sides, bark, part).rotation.x = side * branch.twist
  }
}

function bough(m: MeshFactory, part: TransformNode) {
  m.cylinder(0, branch.height, -branch.branch, branch.diameter, branch.diameter, branch.length, t.sides, s.timber, part).rotation.z = rightAngle + branch.rake
  m.cylinder(-branch.spread, branch.height + branch.spread, -branch.branch, branch.diameter * half, branch.diameter, branch.branch, t.sides, s.scar, part).rotation.z = branch.twist
}

function fungi(m: MeshFactory, part: TransformNode) {
  for (let i = 0; i < cap.count; i++) {
    const x = cap.span * Math.sin(i * cap.jitter), y = cap.rise + t.lean * x
    const z = i % across.length ? cap.tip : -cap.tip
    m.sphere(x, y, z, cap.width, cap.height, cap.width, cap.colour, part)
    m.sphere(x, y + cap.height, 0, cap.moss, cap.height, cap.moss, s.moss, part)
  }
}

function sapling(m: MeshFactory, part: TransformNode) {
  const { x, z, size, width, lean, whorl, turning, offset, reach, leaf } = seedling
  m.cylinder(x, size * half, z, width * half, width, size, t.sides, s.stem, part).rotation.z = lean
  for (let i = 0; i < whorl; i++) {
    const angle = turning * i, h = size * (offset + i * (1 - offset) / whorl)
    const length = reach * (1 - i * half / whorl)
    const dx = x - Math.sin(lean) * (h - size * half)
    m.sphere(dx + Math.sin(angle) * length, h, z + Math.cos(angle) * length, ...leaf, i % across.length ? s.moss : finishes.spruce, part).rotation.y = angle
  }
}

export function stormGrove(m: MeshFactory) {
  const layers = [fallen, bough, fungi, sapling].map((draw) => assembly(m, 'Fallen wood', (part) => draw(m, part)))
  function place(x: number, y: number, z: number) {
    for (const layer of layers) layer.position.set(x, y, z)
  }
  function update(visible: boolean, seconds: number, gathered?: number) {
    const { branch: loose, mushrooms, sapling: young } = succession(seconds, gathered)
    const stages = [true, loose, mushrooms, young]
    layers.forEach((layer, index) => {
      layer.setEnabled(visible && stages[index])
    })
  }
  return { place, update }
}

export function westStone(m: MeshFactory) {
  const { stone } = s
  const mark = assembly(m, 'The return', (part) => {
    shoreStone(m, { x: 0, y: stone.rise, z: 0 }, archive.w, archive.h, archive.d, stone.tilt, m.paintSurface('stone', stone.tone), part)
    const { sizes, mast, sail, plane } = greenModel.keepsake
    m.box(0, stone.rise, -stone.depth + s.slab[2] * half, ...s.slab, finishes.spruce, part)
    const z = -stone.depth
    for (const x of s.cracks) m.box(x, stone.rise - plane, z, t.end, plane, t.end, stone.inlay, part).rotation.z = x * Math.PI
    m.box(0, stone.rise, z, stone.width, sizes[1], sizes[2], stone.inlay, part)
    m.box(0, stone.rise + plane, z, ...mast, finishes.shadow, part)
    m.box(plane, stone.rise + plane, z, ...sail, stone.inlay, part)
  })
  mark.position.set(archive.x, groundHeight(archive), archive.z)
  return mark
}
