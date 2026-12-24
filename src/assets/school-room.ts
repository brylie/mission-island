import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { Snapshot } from '../protocol'
import { bellRungFor, bellSwing } from '../school-bell'
import { roomFor } from '../walk-in-rooms'
import type { Point } from '../world'
import {
  schoolBellRope as rope,
  schoolBlackboard as board,
  schoolRoomBooks,
  schoolRoomFloor as boards,
  schoolRoomKites,
  schoolRoomKits,
  schoolRoomLamps as lamps,
  schoolRoomLining,
  schoolRoomPaint,
  schoolRoomPlan,
  schoolRoomWood,
} from './geometry/school-room'
import { joinery } from './geometry/starter-house'
import { roomJoiner, roomView } from './room-view'
import { lineRoom } from './walk-in-shell'

const half = 0.5
const rightAngle = Math.PI * half
const circle = Math.PI + Math.PI
const desks = schoolRoomPlan.fittings.filter(({ id }) => id.endsWith('desk'))

function floor(m: MeshFactory, root: TransformNode, { w, d }: { w: number, d: number }) {
  const { wall, floor: height } = schoolRoomPlan
  const width = w - wall - wall, depth = d - wall - wall
  m.box(0, height * half, 0, width, height - boards.rise, depth, boards.base, root)
  const count = Math.round(width / boards.board)
  const run = width / count
  for (let i = 0; i < count; i++) {
    const x = (i + half) * run - width * half
    const joint = boards.lengths[i % boards.lengths.length] * depth
    for (const [end, from, to] of [[0, 0, joint], [1, joint, depth]] as const) {
      const tone = boards.tones[(i + end + end) % boards.tones.length]
      m.box(x, height - boards.rise * half, (from + to - depth) * half, run - boards.gap, boards.rise, to - from - boards.gap, m.paintSurface('wood', tone), root)
    }
  }
}

function drawLesson(context: CanvasRenderingContext2D) {
  const [width, height] = board.pixels
  context.fillStyle = board.ground
  context.fillRect(0, 0, width, height)
  context.fillStyle = board.dust
  for (const [x, y, wide, tall] of board.smears) context.fillRect(x, y, wide, tall)
  context.fillStyle = board.ink
  for (const [i, [y, text]] of board.lines.entries()) {
    context.font = i ? board.font : board.title
    context.fillText(text, board.left, y)
  }
  context.lineWidth = board.chalk
  context.lineCap = 'round'
  const line = (points: readonly (readonly [number, number])[], colour: string) => {
    context.strokeStyle = colour
    context.beginPath()
    for (const [i, [x, y]] of points.entries()) context[i ? 'lineTo' : 'moveTo'](x, y)
    context.stroke()
  }
  const dot = ([x, y, r]: readonly [number, number, number], colour: string) => {
    context.strokeStyle = colour
    context.beginPath()
    context.arc(x, y, r, 0, circle)
    context.stroke()
  }
  line(board.bell, board.ink)
  dot(board.clapper, board.ink)
  const [x, y] = board.clapper
  for (const r of board.waves) {
    context.strokeStyle = board.waveColour
    context.beginPath()
    context.arc(x, y - board.waves[0], r, -board.spread, board.spread)
    context.stroke()
  }
  line(board.hill, board.hillColour)
  dot(board.person.head, board.personColour)
  for (const limb of board.person.lines) line(limb, board.personColour)
}

function blackboard(m: MeshFactory, root: TransformNode) {
  const [width, height] = board.pixels
  const texture = new DynamicTexture('School lesson', { width, height }, m.scene, true)
  drawLesson(texture.getContext() as CanvasRenderingContext2D)
  texture.update()
  const chalk = new StandardMaterial('School lesson', m.scene)
  chalk.diffuseTexture = texture
  chalk.emissiveColor.setAll(board.glow)
  chalk.specularColor = Color3.Black()
  chalk.backFaceCulling = false
  const [x, y, z] = board.at
  const [left, right, bottom, top] = [x - board.w * half, x + board.w * half, y - board.h * half, y + board.h * half]
  m.surface('School lesson', [left, bottom, z, right, bottom, z, right, top, z, left, top, z], [...joinery.signIndices], chalk, root, [0, 0, 1, 0, 1, 1, 0, 1])
}

export function schoolRoomView(m: MeshFactory) {
  const school = roomFor('school')
  const { building, plan } = school
  const { pigment, build, standing } = roomJoiner(m, schoolRoomPaint, schoolRoomWood, plan.floor)
  const view = roomView(m, school, 'Seabrook School', lamps, (root, glow) => {
    floor(m, root, building)
    lineRoom(m, root, building, plan, schoolRoomLining, pigment)
    build(standing(root, { boards: [], turned: [] }, { x: 0, z: 0 }), schoolRoomKits.room)
    for (const desk of desks) standing(root, schoolRoomKits.desk, desk)
    for (const { x, z, turn } of plan.seats) standing(root, schoolRoomKits.chair, { x, z }, turn * rightAngle)
    for (const [x, y, z, turn] of schoolRoomKites) standing(root, schoolRoomKits.kite, { x, z }, turn, y)
    const { x, depth, gap, shelves, books } = schoolRoomBooks
    for (const [y, start] of shelves) {
      let along = start as number
      for (const [thick, height, paint] of books) {
        m.box(x, plan.floor + y + height * half, along + thick * half, depth, height, thick, pigment(paint), root)
        along += thick + gap
      }
    }
    blackboard(m, root)
    for (const [lx, lz] of lamps.at) {
      m.sphere(lx, lamps.y, lz, lamps.globe, lamps.globe, lamps.globe, glow, root, false)
      const [wide, tall] = lamps.gallery
      m.cylinder(lx, lamps.y + lamps.globe * half, lz, wide, wide, tall, desks.length * desks.length, pigment('brass'), root)
      m.cylinder(lx, (lamps.y + lamps.hang) * half, lz, lamps.rod, lamps.rod, lamps.hang - lamps.y, desks.length + desks.length, pigment('brass'), root)
    }
    bellLine(m, root, pigment)
  })
  const pull = bellPull(m, view.furniture, pigment)
  view.light.includedOnlyMeshes.push(...pull.meshes)
  return (camera: Point, hour: number, figures?: AbstractMesh[], state?: Snapshot) => {
    if (view.update(camera, hour, figures)) pull.move(state && bellRungFor(state))
  }
}

type Pigment = ReturnType<typeof roomJoiner>['pigment']
const ropeSides = 8

// The still part: a collar under the belfry, two pulleys and the line between.
function bellLine(m: MeshFactory, root: TransformNode, pigment: Pigment) {
  const [wide, deep] = rope.pulley
  const [collar, lip] = rope.collar
  m.box(0, schoolRoomPlan.storey - lip * half, 0, collar, lip, collar, pigment('oak'), root)
  const heading = Math.atan2(rope.x, rope.z)
  for (const [x, z] of [[0, 0], [rope.x, rope.z]]) {
    const wheel = m.cylinder(x, rope.ceiling, z, wide, wide, deep, ropeSides + ropeSides, pigment('brass'), root)
    wheel.rotation.set(0, heading, rightAngle)
    m.box(x, (rope.ceiling + schoolRoomPlan.storey) * half, z, deep, schoolRoomPlan.storey - rope.ceiling, deep, pigment('iron'), root)
  }
  const line = m.box(rope.x * half, rope.ceiling + wide * half, rope.z * half, rope.rope, rope.rope, Math.hypot(rope.x, rope.z), pigment('rope'), root)
  line.rotation.y = heading
}

// The moving part goes down with the bell and comes up again.
function bellPull(m: MeshFactory, furniture: TransformNode, pigment: Pigment) {
  const pull = new TransformNode('Bell rope', m.scene)
  pull.parent = furniture
  pull.position.set(rope.x, 0, rope.z)
  const top = rope.ceiling + rope.pull, low = rope.grip - rope.tail
  const parts = [m.cylinder(0, (top + low) * half, 0, rope.rope, rope.rope, top - low, ropeSides, pigment('rope'), pull)]
  for (const [y, colour] of rope.sally) parts.push(m.cylinder(0, rope.grip + y, 0, rope.thick, rope.thick, rope.band, ropeSides, colour, pull))
  parts.push(m.sphere(0, low, 0, rope.thick, rope.thick, rope.thick, pigment('rope'), pull))
  return {
    meshes: parts,
    move: (rungFor?: number) => void (pull.position.y = -rope.pull * Math.abs(bellSwing(rungFor)) / rope.swing),
  }
}
