import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { mill } from './geometry/old-mill'
import { millRoom } from './geometry/mill-room'

const { screen: b, millwork: w, food } = millRoom
const { fixtures, beams } = mill
const half = 0.5
const across = [-1, 1]
const turn = Math.PI + Math.PI
const top = fixtures.rise + fixtures.table[1] * half

function screen(m: MeshFactory, root: TransformNode) {
  const panel = b.w / b.battens
  const corner = b.z - b.depth * half
  const edge = b.x - b.w * half
  const back = b.inside - b.z
  const y = top + (b.rise - top) * half
  for (let i = 0; i < b.battens; i++) {
    const dye = b.tones[i % b.tones.length]
    m.box(edge + panel * (i + half), y, b.z, panel - b.tongue, b.rise - top, b.depth, dye, root)
  }
  m.box(b.x, y, b.z + b.tongue, b.w, b.rise - top, b.depth - b.tongue, b.tones[0], root)
  m.box(b.end, b.rise * half, b.z + back * half, b.depth, b.rise, back, b.tones[1], root)
  m.box(b.x, b.rise, b.z + back * half, b.w, b.depth, back + b.stiles, beams, root)
  for (const sign of across) m.box(b.x + sign * (b.w - b.stiles) * half, y, corner, b.stiles, b.rise - top, b.stiles, beams, root)
  for (const h of b.rails) m.box(b.x, h, corner, b.w - b.stiles, b.depth, b.depth, w.rim, root)
}

// A retired drive gear hangs by its hub on the face of the screen.
function wheel(m: MeshFactory, root: TransformNode) {
  const depth = w.depth
  const rad = w.ring * half
  const face = w.z - depth * half
  const inside = rad - w.blade
  const axle = (z: number, dia: number, length: number, tone: string) => {
    m.cylinder(w.x, w.y, z, dia, dia, length, w.teeth, tone, root).rotation.x = half * Math.PI
  }
  axle((w.z + b.z) * half, w.axle, b.z - w.z, beams)
  axle(w.z, w.axle, w.blade, w.oak)
  axle(face - w.facing, w.blade, w.facing, w.brass)
  for (let i = 0; i < w.n; i++) {
    const theta = turn * i / w.n
    m.box(w.x + half * inside * Math.cos(theta), w.y + half * inside * Math.sin(theta), w.z, inside, w.depth, w.facing, w.oak, root).rotation.z = theta
  }
  const span = (rad + inside) * half
  const segment = turn / w.teeth
  const length = turn * rad / w.teeth
  for (let i = 0; i < w.teeth; i++) {
    const theta = i * segment
    const x = Math.cos(theta), y = Math.sin(theta)
    const dye = i === w.n ? w.ochre : w.rim
    m.box(w.x + span * x, w.y + span * y, w.z, w.blade, length, depth, dye, root).rotation.z = theta
    m.box(w.x + rad * x, w.y + rad * y, w.z, w.blade, w.depth, w.facing, w.oak, root).rotation.z = theta
    m.cylinder(w.x + span * x, w.y + span * y, face, w.peg, w.peg, w.peg, w.n, w.wrought, root).rotation.x = half * Math.PI
  }
}

function linen(m: MeshFactory, root: TransformNode) {
  const edge = fixtures.z - fixtures.table[2] * half
  const i = food.runners.length
  for (const [k, [width, dye]] of food.runners.entries()) {
    const thickness = (k + 1) * food.strip
    const front = edge - thickness
    const y = top + thickness
    m.box(food.runnerX, y, fixtures.z, width, food.strip, fixtures.table[2] + thickness, dye, root)
    m.box(food.runnerX, top - food.end * half, front, width, food.end + thickness + thickness, food.strip, dye, root)
  }
  return i * food.strip + food.strip * half
}

function cups(m: MeshFactory, root: TransformNode) {
  const c = food.cup
  const lift = linen(m, root)
  for (const [x, z, dye] of food.settings) {
    const base = top + (x > 0 ? lift : 0)
    const above = base + c.rise
    m.cylinder(x, base + c.rise * half, z, c.lip, c.base, c.rise, c.sides, dye, root)
    m.cylinder(x, above, z, c.lip, c.lip, c.step, c.sides, c.cream, root)
    m.cylinder(x, above + c.step * half, z, c.lip - c.step, c.lip - c.step, c.step, c.sides, c.drink, root)
    for (let i = 0; i < c.count; i++) {
      const step = c.span / c.count
      const angle = -c.span + (i + half) * (step + step)
      const reach = c.lip * half + c.handle * Math.cos(angle)
      const y = base + c.rise * half + c.handle * Math.sin(angle)
      m.box(x + Math.sign(x) * reach, y, z, c.arc, c.handle * (step + step) + c.arc * half, c.arc, dye, root).rotation.z = Math.sign(x) * angle
    }
  }
}

function lunch(m: MeshFactory, root: TransformNode) {
  const { x, z, loaf: l, board } = food
  const counter = top + board[1]
  m.box(x, top + board[1] * half, z, ...board, w.ochre, root).rotation.y = food.yaw
  m.sphere(x, counter + l.lift, z, l.width, l.height, l.depth, l.crust, root)
  for (const cut of l.slices) {
    const along = cut / (l.width * half)
    const rise = counter + l.lift + Math.sqrt(1 - along * along) * l.height * half
    m.sphere(x + cut, rise, z, ...l.slit, l.colour, root).rotation.y = l.angle
  }
}

export function millGathering(m: MeshFactory, root: TransformNode) {
  screen(m, root)
  wheel(m, root)
  cups(m, root)
  lunch(m, root)
}
