import { roomPlan } from '../walk-in-rooms'
import { sashHeight } from './window-seats'
import { shopfront } from './geometry/walk-in-shell'
import { roofCut } from '../roof-cut'
import { schoolBell, schoolFlags, civicName, sunrisePorch } from './school-house'
import { setHallTime } from '../hall-clock'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { StarterBuilding } from '../worlds/starter/layout/places'
import { coastalDetails } from './geometry/coastal-architecture'
import { details, hasVeranda, lantern, netLoft } from './coastal-architecture'
import { joinery as j, starterHouseModel } from './geometry/starter-house'

const half = 0.5
const sides = [-1, 1]
const rightAngle = Math.PI * half

function fascia(m: MeshFactory, root: TransformNode, name: string, width: number, front: number, rise: number) {
  const { sign, canopy } = j
  const shop = name === j.placards.tea
  // A long front keeps a sign of ordinary length, so its letters are not stretched.
  const w = shop ? width * sign.widthRatio : Math.min(width * sign.widthRatio, sign.widest)
  const y = shop ? shopfront.sign : Math.min(sign.y, rise - sign.height * half)
  const z = front - sign.lip
  const texture = new DynamicTexture(name, { width: sign.pixels[0], height: sign.pixels[1] }, m.scene, true)
  texture.drawText(name, null, sign.baseline, sign.font, j.ivory, j.marine, true)
  const enamel = new StandardMaterial(name, m.scene)
  enamel.diffuseTexture = texture
  enamel.specularColor.setAll(0)
  enamel.emissiveColor.setAll(sign.afterglow)
  enamel.backFaceCulling = false
  m.box(0, y, front - sign.depth * half, w + sign.depth, sign.height + sign.depth, sign.depth, j.bronze, root)
  const edge = w * half, top = y + sign.height * half, bottom = y - sign.height * half
  m.surface(name, [-edge, bottom, z, edge, bottom, z, edge, top, z, -edge, top, z], [...j.signIndices], enamel, root, [0, 0, 1, 0, 1, 1, 0, 1])
  if (!shop) return
  const stripe = w / canopy.pieces
  for (let i = 0; i < canopy.pieces; i++) {
    const x = (i + half) * stripe - edge
    const dye = i % sides.length ? j.ivory : j.marine
    m.box(x, shopfront.canopy, front - canopy.z, stripe, canopy.height, canopy.depth, dye, root).rotation.x = canopy.pitch
    m.box(x, shopfront.canopy - canopy.drop, front - canopy.depth, stripe, canopy.hem, canopy.height, dye, root)
  }
}

function clockTower(m: MeshFactory, root: TransformNode, front: number, h: number) {
  const { dial, dormer } = j
  const clock = coastalDetails.clock
  const y = h + dial.y, z = front - dial.z
  const facade = front + dial.back - dormer.d * half
  const shoulder = y + dial.shoulder
  m.box(0, y - dial.drop, front + dial.back, dormer.width, dial.height, dormer.d, j.marine, root)
  m.surface('Clock pediment', [-dial.wing, shoulder, facade, dial.wing, shoulder, facade, 0, y + dial.peak, facade], [...dial.triangle], j.marine, root)
  for (const side of sides) {
    m.box(side * dormer.offset, y + dormer.y, front + dial.back, dormer.roofWidth, dormer.thickness, dormer.d + dormer.overhang, j.ivory, root).rotation.z = -side * dormer.pitch
  }
  for (const [inset, colour] of [[0, j.bronze], [dial.trim, m.paint(clock.face, true)]] as const) {
    const diameter = dial.diameter - inset
    m.cylinder(0, y, z - inset, diameter, diameter, dial.depth, dial.sides, colour, root).rotation.x = rightAngle
  }
  const face = z - dial.trim - dial.depth * half
  const turn = Math.PI + Math.PI
  for (let i = 0; i < clock.hours; i++) {
    const angle = turn * i / clock.hours
    m.box(Math.sin(angle) * clock.tickRadius, y + Math.cos(angle) * clock.tickRadius, face, clock.ticks, clock.tickHeight, dial.thick, j.soot, root).rotation.z = -angle
  }
  const pivot = new TransformNode('Hall clock', m.scene)
  pivot.position.set(root.position.x, root.position.y + y, root.position.z + face - dial.thick)
  const hand = (length: number, width: number, z: number) => m.box(0, 0, z, width, length, dial.thick, j.soot, pivot, false)
  const short = hand(clock.hour, clock.shortWidth, 0), long = hand(clock.minute, clock.longWidth, -dial.thick)
  m.sphere(0, y, face - dial.thick * clock.pinDepth, clock.stud, clock.stud, clock.stud, j.bronze, root)
  return (hour: number) => setHallTime(hour, short, long)
}

function roofWindow(m: MeshFactory, root: TransformNode, home: StarterBuilding, x: number) {
  const { dormer: d } = j
  // A deeper house has a higher roof, so its dormers rise with the slope.
  const base = home.h + roofCut(home).lift
  const y = base + d.y
  m.box(x, y, -d.z, d.width, d.h, d.d, home.wall, root)
  for (const side of sides) {
    m.box(x + side * d.offset, base + d.top, -d.z, d.roofWidth, d.thickness, d.d + d.overhang, home.roof, root).rotation.z = -side * d.pitch
  }
  m.box(x, y, -d.face, d.window + d.overhang, d.window + d.overhang, d.bar, j.ivory, root)
  m.box(x, y, -d.face - d.bar, d.window, d.window, d.bar, j.dark, root)
  m.box(x, y, -d.face - d.bar - d.bar, d.bar, d.window, d.bar, j.ivory, root)
}

function ordinaryPorch(frontage: StarterBuilding['frontage']) {
  return frontage !== 'tea' && frontage !== 'clinic' && frontage !== 'school' && frontage !== 'market' && !hasVeranda(frontage)
}

function chimneyCap(m: MeshFactory, root: TransformNode, home: StarterBuilding, stone: Parameters<MeshFactory['box']>[6]) {
  const { chimney } = starterHouseModel
  const { caps } = j
  const x = home.w * chimney.xRatio, y = home.h + caps.y + roofCut(home).lift
  m.box(x, y, chimney.z, caps.width, caps.thickness, caps.width, stone, root)
  m.cylinder(x, y + caps.pot * half, chimney.z, caps.pot, caps.pot, caps.pot, j.dial.sides, j.soot, root)
}

function weatherboards(m: MeshFactory, root: TransformNode, { w, h, d, wall, frontage }: StarterBuilding, from: number) {
  const { boards, repair } = j
  for (let y = from + boards.course; y < h; y += boards.course) m.box(0, y, 0, w + boards.relief, boards.lap, d + boards.relief, m.paint(wall), root)
  if (frontage === 'amber' || frontage === 'boatwright') m.box(w * repair.x, repair.y, d * half, repair.width, repair.h, repair.depth, boards.weather, root)
}

// Each public front says what it is. The school also gives back its bell.
function nameFront(m: MeshFactory, root: TransformNode, home: StarterBuilding, front: number) {
  const { w, h, frontage } = home
  if (frontage === 'school') {
    sunrisePorch(m, root, front)
    civicName(m, root, front, true)
    schoolFlags(m, root, front)
    return schoolBell(m, root, h + roofCut(home).rise)
  }
  if (frontage === 'clinic') civicName(m, root, front, false)
  else if (frontage && Object.hasOwn(j.placards, frontage)) fascia(m, root, j.placards[frontage as keyof typeof j.placards], w, front, h)
}

export function finishHouse(m: MeshFactory, root: TransformNode, home: StarterBuilding) {
  const { w, h, d, frontage, roof } = home
  const { stair, jamb, hood, lintel, plinth, corner, reveal, shutter, caps } = j
  const { chimney, windows } = starterHouseModel
  const front = -d * half
  const simpleHood = ordinaryPorch(frontage)
  const paint = m.paint(roof)
  const casing = m.paint(j.ivory)
  const stone = m.paintSurface('stone', '#827e70')
  const room = roomPlan(home)
  const closed = frontage !== 'clinic' && !room
  const painted = !room || room.upstairs
  if (!room) {
    m.box(0, plinth.rise * half, 0, w + plinth.proud, plinth.rise, d + plinth.proud, stone, root)
    m.box(0, plinth.rise, 0, w + plinth.cap, plinth.cap, d + plinth.cap, j.dark, root)
    m.box(0, stair.y, front - stair.z, ...stair.size, stone, root)
  }
  for (const side of sides) {
    const x = side * w * windows.sideFraction, y = sashHeight(home)
    if (closed) m.box(side * jamb.dx, jamb.y, front - jamb.z, ...jamb.size, casing, root)
    if (w >= chimney.houseMinimumWidth && frontage !== 'clinic' && painted) {
      const sx = x + side * shutter.shift
      m.box(sx, y, front - shutter.d, shutter.w, shutter.h, shutter.d, paint, root)
      for (const end of sides) m.box(sx, y + end * shutter.strap, front - shutter.d - reveal.cross, shutter.w, reveal.cross, reveal.cross, j.dark, root)
    }
    for (const end of sides) m.box(side * (w * half - corner.inset), h * half, end * d * half, corner.width, h, corner.depth, casing, root)
    const { brace } = hood
    if (simpleHood) m.box(side * brace.dx, brace.y, front - brace.z, ...brace.size, paint, root).rotation.x = brace.pitch
    // Gable vents and rear casements give the walk behind the green its own rhythm.
    m.box(side * w * half, h + caps.pot, 0, corner.depth, plinth.rise, plinth.rise, paint, root)
  }
  if (closed) m.box(0, lintel.y, front - lintel.z, ...lintel.size, casing, root)
  if (simpleHood) m.box(0, hood.y, front - hood.z, ...hood.size, paint, root).rotation.x = hood.pitch
  if (w > chimney.houseMinimumWidth) chimneyCap(m, root, home, stone)
  const bell = nameFront(m, root, home, front)
  details(m, root, home)
  silhouette(m, root, home)
  if (frontage !== 'hall' && frontage !== 'market' && frontage !== 'clinic') weatherboards(m, root, home, room?.storey ?? plinth.rise)
  return { bell, clock: frontage === 'hall' ? clockTower(m, root, front, h) : undefined }
}

function silhouette(m: MeshFactory, root: TransformNode, home: StarterBuilding) {
  const { frontage, w } = home
  const { repair } = j
  if (frontage === 'keeper') lantern(m, root, home)
  if (frontage === 'blue' || frontage === 'boatwright') netLoft(m, root, home)
  if (frontage === 'weaver' || frontage === 'bram') {
    for (const side of sides) roofWindow(m, root, home, side * w * repair.x)
  }
  if (frontage === 'mara' || frontage === 'wren' || frontage === 'ines') roofWindow(m, root, home, frontage === 'ines' ? w * repair.x : 0)
}
