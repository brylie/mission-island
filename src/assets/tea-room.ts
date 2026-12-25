import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { roomFor } from '../walk-in-rooms'
import { shorelineLoops } from '../shoreline'
import {
  teaRoomBoards,
  teaRoomBooks,
  teaRoomChart as chart,
  teaRoomCushions,
  teaRoomFloor as tiles,
  teaRoomKits,
  teaRoomLamps as lamps,
  teaRoomLining,
  teaRoomMenu as menu,
  teaRoomPaint,
  teaRoomPlan,
  teaRoomRows,
  teaRoomSills,
  teaRoomWood,
  teaService,
} from './geometry/tea-room'
import { roomJoiner, roomView } from './room-view'
import { lineRoom } from './walk-in-shell'
import { joinery } from './geometry/starter-house'

const half = 0.5
const rightAngle = Math.PI * half
const cylinderSides = 14
const tables = teaRoomPlan.fittings.filter(({ id }) => id.endsWith('table'))
type Pigment = ReturnType<typeof roomJoiner>['pigment']

function floor(m: MeshFactory, root: TransformNode, { w, d }: { w: number, d: number }) {
  const { wall, floor: height } = teaRoomPlan
  const width = w - wall, depth = d - wall
  m.box(0, height * half, 0, width, height, depth, tiles.light, root)
  const columns = Math.floor(width / tiles.tile), rows = Math.floor(depth / tiles.tile)
  const w0 = width / columns, d0 = depth / rows
  for (let column = 0; column < columns; column++) for (let row = column & 1; row < rows; row += 1 + 1) {
    m.box((column + half) * w0 - width * half, height, (row + half) * d0 - depth * half, w0 - tiles.gap, tiles.rise, d0 - tiles.gap, tiles.dark, root)
  }
}

function shelves(m: MeshFactory, root: TransformNode, pigment: Pigment) {
  for (const { paint, from: [x, y, z], step, count, top, bottom, height } of teaRoomRows) {
    for (let i = 0; i < count; i++) m.cylinder(x + i * step, y, z, top, bottom, height, cylinderSides, pigment(paint[i % paint.length]), root)
  }
  const { at: [bx, by, bz], gap, books, depth } = teaRoomBooks
  let along = bz as number
  for (const [thickness, height, paint] of books) {
    m.box(bx, by + height * half, along + thickness * half, depth, height, thickness, pigment(paint), root)
    along += thickness + gap
  }
  const { y: sill, z: ledge, pots, pot, leaf, leafY } = teaRoomSills
  for (const [px, bloom] of pots) {
    m.cylinder(px, sill, ledge, pot[0], pot[1], pot[pot.length - 1], cylinderSides, pigment('copper'), root)
    m.sphere(px, sill + leafY, ledge, ...leaf, pigment('sage'), root)
    m.sphere(px, sill + leafY + leaf[1] * half, ledge, pot[1], pot[1], pot[1], pigment(bloom), root)
  }
}

function service(m: MeshFactory, root: TransformNode, pigment: Pigment) {
  const { tins: t, blends, crewCups: c } = teaService
  for (const { x, tin } of blends) {
    const width = t.radius + t.radius
    m.cylinder(x, t.y + t.height * half, t.z, width, width, t.height, t.sides, tin, root)
    m.cylinder(x, t.y + t.height, t.z, width + t.lid, width + t.lid, t.lid, t.sides, pigment('brass'), root)
    m.cylinder(x, t.y + t.height * half, t.z, width + t.lid * half, width + t.lid * half, t.height * half, t.sides, pigment('cream'), root)
  }
  m.box(c.x, c.y, c.z + c.rail[1], ...c.rail, pigment('oak'), root)
  const { cup } = teaService
  const middle = (c.glazes.length - 1) * half
  for (const [i, glaze] of c.glazes.entries()) {
    const x = c.x + (i - middle) * c.spacing
    m.box(x, c.y - c.peg * half, c.z, c.peg * half, c.peg * half, c.rail[1] + c.peg, pigment('brass'), root)
    // Each hangs from its handle and lies on its side, so the glaze faces the room.
    const y = c.y - c.peg - c.ring[1] - cup.top * c.scale
    m.box(x, y + cup.top * c.scale + c.ring[1] * half, c.z, ...c.ring, glaze, root)
    m.cylinder(x, y, c.z, cup.top * c.scale / half, cup.foot * c.scale / half, cup.height * c.scale, cylinderSides, glaze, root).rotation.z = rightAngle
    m.cylinder(x - cup.height * c.scale * half, y, c.z, cup.top * c.scale / half + cup.rim, cup.top * c.scale / half + cup.rim, cup.rim, cylinderSides, pigment('cream'), root).rotation.z = rightAngle
  }
}

function blackboard(m: MeshFactory) {
  const [width, height] = menu.pixels
  const texture = new DynamicTexture('Tea menu', { width, height }, m.scene, true)
  const context = texture.getContext() as CanvasRenderingContext2D
  context.fillStyle = menu.ground
  context.fillRect(0, 0, width, height)
  context.fillStyle = menu.ink
  context.textAlign = 'center'
  for (const [i, [y, text]] of menu.lines.entries()) {
    context.font = i ? menu.font : menu.title
    context.fillText(text, width * half, y)
  }
  texture.update()
  const chalk = new StandardMaterial('Tea menu', m.scene)
  chalk.diffuseTexture = texture
  chalk.emissiveColor.setAll(menu.glow)
  chalk.specularColor = Color3.Black()
  chalk.backFaceCulling = false
  return chalk
}

function boards(m: MeshFactory, root: TransformNode, pigment: Pigment) {
  const chalk = blackboard(m)
  for (const { at: [x, y, z], w, h } of teaRoomBoards) {
    m.box(x, y, z + menu.depth * half, w + menu.frame, h + menu.frame, menu.depth, pigment('oak'), root)
    const [left, right, bottom, top] = [x - w * half, x + w * half, y - h * half, y + h * half]
    const face = z - menu.depth * half
    m.surface('Tea menu', [left, bottom, face, right, bottom, face, right, top, face, left, top, face], [...joinery.signIndices], chalk, root, [0, 0, 1, 0, 1, 1, 0, 1])
  }
}

// Sailors read north at the top, so east on the island is right on the chart.
function drawChart(context: CanvasRenderingContext2D) {
  const [width, height] = chart.pixels
  const loops = shorelineLoops().map(({ points }) => points)
  const coast = loops.flat()
  const xs = coast.map(({ x }) => x), zs = coast.map(({ z }) => z)
  const west = Math.min(...xs), east = Math.max(...xs), south = Math.min(...zs), north = Math.max(...zs)
  const scale = Math.min((width - chart.margin - chart.margin) / (east - west), (height - chart.margin - chart.margin) / (north - south))
  const at = (x: number, z: number): [number, number] => [width * half + (x - (west + east) * half) * scale, height * half - (z - (south + north) * half) * scale]
  context.fillStyle = chart.sea
  context.fillRect(0, 0, width, height)
  context.lineWidth = chart.line
  context.fillStyle = chart.land
  context.strokeStyle = chart.coast
  context.beginPath()
  for (const loop of loops) {
    for (const [i, { x, z }] of loop.entries()) context[i ? 'lineTo' : 'moveTo'](...at(x, z))
    context.closePath()
  }
  context.fill('evenodd')
  context.stroke()
  context.strokeStyle = chart.route
  context.setLineDash([...chart.dash])
  context.beginPath()
  for (const [i, [x, z]] of chart.ferry.entries()) context[i ? 'lineTo' : 'moveTo'](...at(x, z))
  context.stroke()
  context.fillStyle = chart.ink
  context.font = chart.font
  for (const [x, z, name] of chart.places) {
    const [px, py] = at(x, z)
    context.beginPath()
    context.arc(px, py, chart.dot, 0, Math.PI + Math.PI)
    context.fill()
    const westward = px > width * half
    context.textAlign = westward ? 'right' : 'left'
    context.fillText(name, px + (westward ? -chart.offset : chart.offset), py - chart.offset)
  }
}

function wallChart(m: MeshFactory, root: TransformNode) {
  const [width, height] = chart.pixels
  const texture = new DynamicTexture('Island chart', { width, height }, m.scene, true)
  drawChart(texture.getContext() as CanvasRenderingContext2D)
  texture.update()
  const print = new StandardMaterial('Island chart', m.scene)
  print.diffuseTexture = texture
  print.emissiveColor.setAll(chart.glow)
  print.specularColor = Color3.Black()
  print.backFaceCulling = false
  const [x, y, z] = chart.at
  const [left, right, bottom, top] = [z - chart.w * half, z + chart.w * half, y - chart.h * half, y + chart.h * half]
  m.surface('Island chart', [x, bottom, left, x, bottom, right, x, top, right, x, top, left], [...joinery.signIndices], print, root, [0, 0, 1, 0, 1, 1, 0, 1])
}

function pendants(m: MeshFactory, root: TransformNode, pigment: Pigment, glow: StandardMaterial) {
  const { shade } = lamps
  for (const [x, z] of lamps.at) {
    m.cylinder(x, lamps.y, z, shade.top, shade.bottom, shade.height, shade.sides, pigment('coral'), root)
    m.sphere(x, lamps.y - lamps.drop, z, lamps.bulb, lamps.bulb, lamps.bulb, glow, root, false)
    m.cylinder(x, (lamps.y + lamps.hang) * half, z, lamps.cable, lamps.cable, lamps.hang - lamps.y, cylinderSides, pigment('iron'), root)
  }
}

export function teaRoomView(m: MeshFactory) {
  const teaRoom = roomFor('tea')
  const { building, plan } = teaRoom
  const joiner = roomJoiner(m, teaRoomPaint, teaRoomWood, plan.floor)
  const { pigment, build, standing } = joiner
  return roomView(m, teaRoom, 'Tide Tea', lamps, (root) => {
    floor(m, root, building)
    lineRoom(m, root, building, plan, teaRoomLining, pigment)
  }, (root, glow) => {
    build(root, teaRoomKits.wall)
    build(root, teaRoomKits.counter)
    for (const table of tables) standing(root, teaRoomKits.table, table)
    for (const [i, { x, z, turn }] of plan.seats.entries()) {
      const chair = standing(root, teaRoomKits.chair, { x, z }, turn * rightAngle)
      const { size, y, paint } = teaRoomCushions
      m.box(0, y, 0, ...size, pigment(paint[i]), chair)
    }
    shelves(m, root, pigment)
    service(m, root, pigment)
    boards(m, root, pigment)
    wallChart(m, root)
    pendants(m, root, pigment, glow)
  }).update
}
