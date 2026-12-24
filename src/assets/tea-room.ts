import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { nearestRoom, roomFor } from '../walk-in-rooms'
import { shorelineLoops } from '../shoreline'
import { nightLighting } from '../weather'
import { distance, type Point } from '../world'
import { assembly } from './garden-room'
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
import { crewLamp } from './room-lamp'
import { lineRoom } from './walk-in-shell'
import { joinery } from './geometry/starter-house'

const half = 0.5
const rightAngle = Math.PI * half
const cylinderSides = 14
const tables = teaRoomPlan.fittings.filter(({ id }) => id.endsWith('table'))
type Paint = keyof typeof teaRoomPaint
type Kit = typeof teaRoomKits[keyof typeof teaRoomKits]

function pigment(m: MeshFactory, name: string) {
  const colour = teaRoomPaint[name as Paint]
  return (teaRoomWood as readonly string[]).includes(name) ? m.paintSurface('wood', colour) : m.paint(colour)
}

function build(m: MeshFactory, root: TransformNode, { boards, turned }: Kit) {
  for (const [paint, at, size, turn] of boards) {
    const board = m.box(...at, ...size, pigment(m, paint), root)
    if (turn) board.rotation.set(...turn)
  }
  for (const [paint, at, top, bottom, height, sides = cylinderSides] of turned) {
    m.cylinder(...at, top, bottom, height, sides, pigment(m, paint), root)
  }
}

function standing(m: MeshFactory, root: TransformNode, kit: Kit, { x, z }: Point, heading = 0) {
  const node = new TransformNode('Tea room fitting', m.scene)
  node.parent = root
  node.position.set(x, teaRoomPlan.floor, z)
  node.rotation.y = heading
  build(m, node, kit)
  return node
}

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

function shelves(m: MeshFactory, root: TransformNode) {
  for (const { paint, from: [x, y, z], step, count, top, bottom, height } of teaRoomRows) {
    for (let i = 0; i < count; i++) m.cylinder(x + i * step, y, z, top, bottom, height, cylinderSides, pigment(m, paint[i % paint.length]), root)
  }
  const { at: [bx, by, bz], gap, books, depth } = teaRoomBooks
  let along = bz as number
  for (const [thickness, height, paint] of books) {
    m.box(bx, by + height * half, along + thickness * half, depth, height, thickness, pigment(m, paint), root)
    along += thickness + gap
  }
  const { y: sill, z: ledge, pots, pot, leaf, leafY } = teaRoomSills
  for (const [px, bloom] of pots) {
    m.cylinder(px, sill, ledge, pot[0], pot[1], pot[pot.length - 1], cylinderSides, pigment(m, 'copper'), root)
    m.sphere(px, sill + leafY, ledge, ...leaf, pigment(m, 'sage'), root)
    m.sphere(px, sill + leafY + leaf[1] * half, ledge, pot[1], pot[1], pot[1], pigment(m, bloom), root)
  }
}

function service(m: MeshFactory, root: TransformNode) {
  const { tins: t, blends, crewCups: c } = teaService
  for (const { x, tin } of blends) {
    const width = t.radius + t.radius
    m.cylinder(x, t.y + t.height * half, t.z, width, width, t.height, t.sides, tin, root)
    m.cylinder(x, t.y + t.height, t.z, width + t.lid, width + t.lid, t.lid, t.sides, pigment(m, 'brass'), root)
    m.cylinder(x, t.y + t.height * half, t.z, width + t.lid * half, width + t.lid * half, t.height * half, t.sides, pigment(m, 'cream'), root)
  }
  m.box(c.x, c.y, c.z + c.rail[1], ...c.rail, pigment(m, 'oak'), root)
  const { cup } = teaService
  const middle = (c.glazes.length - 1) * half
  for (const [i, glaze] of c.glazes.entries()) {
    const x = c.x + (i - middle) * c.spacing
    m.box(x, c.y - c.peg * half, c.z, c.peg * half, c.peg * half, c.rail[1] + c.peg, pigment(m, 'brass'), root)
    // Each hangs from its handle and lies on its side, so the glaze faces the room.
    const y = c.y - c.peg - c.ring[1] - cup.top * c.scale
    m.box(x, y + cup.top * c.scale + c.ring[1] * half, c.z, ...c.ring, glaze, root)
    m.cylinder(x, y, c.z, cup.top * c.scale / half, cup.foot * c.scale / half, cup.height * c.scale, cylinderSides, glaze, root).rotation.z = rightAngle
    m.cylinder(x - cup.height * c.scale * half, y, c.z, cup.top * c.scale / half + cup.rim, cup.top * c.scale / half + cup.rim, cup.rim, cylinderSides, pigment(m, 'cream'), root).rotation.z = rightAngle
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

function boards(m: MeshFactory, root: TransformNode) {
  const chalk = blackboard(m)
  for (const { at: [x, y, z], w, h } of teaRoomBoards) {
    m.box(x, y, z + menu.depth * half, w + menu.frame, h + menu.frame, menu.depth, pigment(m, 'oak'), root)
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

function pendants(m: MeshFactory, root: TransformNode) {
  const glow = new StandardMaterial('Tea room lamps', m.scene)
  glow.diffuseColor = Color3.FromHexString(lamps.colour)
  glow.specularColor = Color3.Black()
  const { shade } = lamps
  for (const [x, z] of lamps.at) {
    m.cylinder(x, lamps.y, z, shade.top, shade.bottom, shade.height, shade.sides, pigment(m, 'coral'), root)
    m.sphere(x, lamps.y - lamps.drop, z, lamps.bulb, lamps.bulb, lamps.bulb, glow, root, false)
    m.cylinder(x, (lamps.y + lamps.hang) * half, z, lamps.cable, lamps.cable, lamps.hang - lamps.y, cylinderSides, pigment(m, 'iron'), root)
  }
  return glow
}

export function teaRoomView(m: MeshFactory) {
  const teaRoom = roomFor('tea')
  const { building, plan } = teaRoom
  let glow: StandardMaterial | undefined
  const room = assembly(m, 'Tide Tea', (root) => {
    floor(m, root, building)
    lineRoom(m, root, building, plan, teaRoomLining, (name) => pigment(m, name))
    build(m, root, teaRoomKits.wall)
    build(m, root, teaRoomKits.counter)
    for (const table of tables) standing(m, root, teaRoomKits.table, table)
    for (const [i, { x, z, turn }] of plan.seats.entries()) {
      const chair = standing(m, root, teaRoomKits.chair, { x, z }, turn * rightAngle)
      const { size, y, paint } = teaRoomCushions
      m.box(0, y, 0, ...size, pigment(m, paint[i]), chair)
    }
    shelves(m, root)
    service(m, root)
    boards(m, root)
    wallChart(m, root)
    glow = pendants(m, root)
  })
  room.position.set(building.x, 0, building.z)
  const { light: l } = lamps
  const [x, y, z] = l.at
  const light = new PointLight('Tea room lamplight', new Vector3(building.x + x, y, building.z + z), m.scene)
  light.diffuse = Color3.FromHexString(lamps.colour)
  light.specular = Color3.Black()
  light.range = l.range
  // Materials take the first four lights that were switched on. This one stays on
  // for its own furniture, so a torch lit earlier cannot leave the room dark.
  light.includedOnlyMeshes = room.getChildMeshes()
  const shareLight = crewLamp(light)
  const colour = light.diffuse.clone()
  return (camera: Point, hour: number, figures?: AbstractMesh[]) => {
    const near = distance(camera, building) < lamps.view
    shareLight(near && nearestRoom(camera) === teaRoom, figures)
    room.setEnabled(near)
    // The room looks one way, so the lamps stay on through the day.
    const level = l.day + (1 - l.day) * nightLighting(hour)
    light.intensity = l.power * level
    if (glow) colour.scaleToRef(level, glow.emissiveColor)
  }
}
