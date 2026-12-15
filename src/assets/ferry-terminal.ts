import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { pierLines } from './moorings'
import { regatta } from './geometry/quay'
import { harbourPaving } from './harbour-paving'
import { assembly } from './garden-room'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { createSurfaceMaterial } from '../materials'
import { playerColors } from './crew'
import type { MeshFactory } from '../island-meshes'
import { groundHeight, waterLevel } from '../terrain'
import { distance, ferryTerminal, type Point } from '../world'
import { ferryBarrier, rampDeck, tallyBoard, tallyControlOffsetX, timberPickups, timberSlipHeight, yardDrop } from '../worlds/starter/ferry-terminal'
import {
  ferryApproachModel,
  ferryBarrierModel,
  ferryGantryModel,
  ferryLandingModel,
  ferryTallyModel,
  ferryTerminalFinishes as finish,
  ferryWorkshop,
  ferryYardModel,
} from './geometry/ferry-terminal-model'

interface DeckSegment { halfWidth: number, z: number, top: number }
interface TallySize { stages: number, coins: number, crates: number }

const half = 0.5
const quarterTurn = Math.PI * half
const sides = [-1, 1] as const

// The raised arm uses the same striped model and moves aside to clear the ramp.
function barrierArm({ box }: MeshFactory, root: TransformNode, y: number) {
  const { x, z, width } = ferryTerminal
  const { arm, stripes } = ferryBarrierModel
  box(0, 0, 0, width, arm.height, arm.thickness, finish.barrier, root)
  for (const dx of stripes.x) {
    box(dx, stripes.centerY, stripes.centerZ, ...stripes.size, finish.barrierStripe, root, false).rotation.z = stripes.roll
  }
  root.position.set(x, y + arm.centerY, z)
}

function group(meshes: MeshFactory, name: string) {
  return new TransformNode(name, meshes.scene)
}

// Stage 0 shows the gap. The remaining layers are added as work progresses.
function landing(meshes: MeshFactory, y: number, deck: readonly DeckSegment[]) {
  const { box, paintSurface } = meshes
  const { x, width } = ferryTerminal
  const { near, far, nearTop, farTop } = rampDeck
  const { broken: gap, braced: support, scaffold: frame, deck: decking } = ferryLandingModel
  const wood = paintSurface('wood', finish.weatheredWood)
  const broken = group(meshes, 'Ferry landing · broken')
  const { slab, board, looseEnd } = gap
  box(x, y - slab.drop, near + slab.offsetZ, width, slab.thickness, slab.depth, paintSurface('concrete', finish.brokenConcrete), broken)
  for (const { offsetZ, roll } of gap.boards) {
    const loose = roll !== null
    const plank = box(
      x + (loose ? looseEnd.offsetX : 0),
      waterLevel + board.riseAboveWater - (loose ? looseEnd.drop : 0),
      near + offsetZ,
      loose ? width - looseEnd.widthLoss : width,
      board.height,
      board.depth,
      wood,
      broken,
    )
    if (loose) plank.rotation.z = roll
  }

  const braced = group(meshes, 'Ferry landing · braced')
  const { pile, pileCap, diagonal, tie } = support
  for (const side of sides) {
    const edge = x + side * (width * half - support.edgeInset)
    for (const offsetZ of support.pileOffsetsZ) {
      const z = near + offsetZ
      box(edge, (waterLevel - pile.embedDepth + pile.capY) * half, z, ...pile.size, finish.steel, braced)
      box(edge, pileCap.centerY, z, ...pileCap.size, finish.pileCap, braced)
      const { pier } = ferryWorkshop
      box(edge, pier.top, z, ...pier.trim, pier.dock, braced)
      box(edge, pier.seam, z, ...pier.lip, finish.handrail, braced)
    }
    box(edge, diagonal.centerY, near + diagonal.offsetZ, ...diagonal.size, finish.freshWood, braced).rotation.x = diagonal.tilt
  }
  for (const offsetZ of support.pileOffsetsZ) box(x, 0, near + offsetZ, width, tie.height, tie.depth, finish.freshWood, braced)

  const scaffold = group(meshes, 'Ferry landing · scaffold')
  const { uprights, ledger } = frame
  for (const side of sides) {
    for (const offsetZ of uprights.offsetsZ) box(x + side * frame.sideOffset, uprights.centerY, near + offsetZ, ...uprights.size, finish.scaffold, scaffold)
  }
  for (const side of sides) box(x + side * frame.sideOffset, ledger.centerY, near + ledger.offsetZ, ...ledger.size, finish.scaffold, scaffold)

  const decked = group(meshes, 'Ferry landing · new deck')
  const { pier, lantern } = ferryWorkshop
  const boards = pier.tones.map((tone) => createSurfaceMaterial(meshes.scene, 'wood', tone, pier.finish))
  let next = 0
  const { plank, rail, posts } = decking
  for (const solid of deck) {
    for (let along = -solid.halfWidth + plank.endInset; along < solid.halfWidth; along += plank.spacing) {
      box(x, solid.top - plank.drop, solid.z + along, width - plank.widthClearance, plank.height, plank.depth, boards[next++ % boards.length], decked)
    }
  }
  for (const side of sides) {
    const edge = x + side * (width * half - rail.sideInset)
    box(edge, (nearTop + farTop) * half + rail.rise, (near + far) * half, rail.width, rail.height, near - far, finish.handrail, decked)
    for (let z = near - posts.endInset; z > far; z -= posts.spacing) box(edge, posts.centerY, z, ...posts.size, finish.handrail, decked)
  }
  pierLines(meshes, broken, decked)
  const glass = new StandardMaterial('Storm glass', meshes.scene)
  glass.diffuseColor = Color3.FromHexString(lantern.shade)
  const lights = assembly(meshes, 'Last plank', (root) => {
    for (const sign of sides) {
      const px = x + sign * (width * half - rail.sideInset)
      const pz = far + pier.end
      box(px, posts.centerY, pz, ...posts.size, finish.handrail, decked)
      box(px, pier.knee, pz, ...pier.sleeve, pier.dock, decked)
      box(px, pier.wet, (near + far) * half, pier.width, pier.depth, near - far, pier.topcoat, root)
      box(px, lantern.foot, pz, ...lantern.holder, lantern.oak, root)
      for (const side of sides) box(px + side * lantern.gap, lantern.centre, pz, ...lantern.wire, finish.steel, root)
      meshes.cylinder(px, lantern.lower, pz, ...lantern.seat, lantern.sides, lantern.oak, root)
      meshes.cylinder(px, lantern.centre, pz, ...lantern.glass, lantern.sides, glass, root, false)
      meshes.cylinder(px, lantern.upper, pz, ...lantern.crown, lantern.sides, lantern.shade, root)
    }
  })
  const pools = sides.map((sign) => {
    const pos = new Vector3(x + sign * (width * half - rail.sideInset), lantern.centre, far + pier.end)
    const lamp = new PointLight('Last plank • port lights', pos, meshes.scene)
    lamp.includedOnlyMeshes = decked.getChildMeshes().concat(lights.getChildMeshes())
    lamp.diffuse = Color3.FromHexString(lantern.flame)
    lamp.range = lantern.range
    lamp.setEnabled(false)
    return lamp
  })
  function illuminate(light: number, camera: Point) {
    const fade = Math.max(0, Math.min(1, (lantern.fall - light) / (lantern.fall - lantern.night)))
    const close = distance(camera, { x, z: far }) < lantern.reach
    pools[0].diffuse.scaleToRef(fade, glass.emissiveColor)
    for (const lamp of pools) {
      const on = fade > 0 && close && lights.isEnabled()
      if (lamp.isEnabled() !== on) lamp.setEnabled(on)
      lamp.intensity = fade * lantern.power
    }
  }
  return { broken, braced, scaffold, decked, lights, illuminate }
}

// The gantry clears the flatbed and its chase camera on the approach to the ramp.
function gantry(meshes: MeshFactory, y: number, paving: Mesh) {
  const { box } = meshes
  const { x, z: barrierZ } = ferryTerminal
  const { offsetZ, uprights, crossbeam, sign, crest, lamps, status } = ferryGantryModel
  const z = barrierZ + offsetZ
  for (const side of sides) box(x + side * uprights.x, y + uprights.y, z, ...uprights.size, finish.steel)
  box(x, y + crossbeam.y, z, ...crossbeam.size, finish.steel)
  box(x, y + sign.y, z + sign.z, ...sign.size, finish.gantrySign)
  for (const side of sides) {
    const face = z + sign.z + side * (crest.z - sign.z)
    box(x, y + sign.y + crest.keel, face, ...crest.hull, finish.gantryLettering, undefined, false)
    box(x, y + sign.y + crest.cabin, face, ...crest.room, finish.gantryLettering, undefined, false)
    box(x, y + sign.y + crest.stack, face, ...crest.pipe, crest.red, undefined, false)
    for (const end of sides) box(x + end * crest.curve, y + sign.y, face, ...crest.nose, finish.gantryLettering, undefined, false).rotation.z = end * crest.tilt
  }
  // Meshes without a parent are merged into static batches, so each switchable piece gets its own node.
  const [lit, dark, soon, open] = ['lamps lit', 'lamps dark', 'opening soon', 'service open'].map((name) => group(meshes, `Ferry gantry · ${name}`))
  const lens = new StandardMaterial('Porcelain reflectors', meshes.scene)
  const tint = Color3.FromHexString(regatta.on)
  lens.diffuseColor = tint
  for (const side of sides) {
    box(x + side * lamps.x, y + lamps.y, z + lamps.z, ...lamps.size, lens, lit, false)
    box(x + side * lamps.x, y + lamps.y, z + lamps.z, ...lamps.size, finish.lampDark, dark, false)
  }
  // Status boards hang on the west gantry post, outside the lane.
  box(x - uprights.x, y + status.y, z + status.z, ...status.size, finish.openingSoon, soon)
  box(x - uprights.x, y + status.y, z + status.z, ...status.size, finish.serviceOpen, open)
  // The two reflectors share a broad pool on the approach.
  const beam = new PointLight('Quay flood', new Vector3(x, y + regatta.yard.lift, z), meshes.scene)
  beam.includedOnlyMeshes = [paving]
  beam.diffuse = Color3.FromHexString(regatta.flame)
  beam.range = regatta.yard.fall
  beam.setEnabled(false)
  function illuminate(light: number, camera: Point) {
    const { lantern } = ferryWorkshop
    const level = Math.max(0, Math.min(1, (lantern.fall - light) / (lantern.fall - lantern.night)))
    const show = lit.isEnabled() && level > 0 && distance(camera, ferryTerminal) < lantern.reach
    if (show !== beam.isEnabled()) beam.setEnabled(show)
    tint.scaleToRef(level * regatta.yard.glow, lens.emissiveColor)
    beam.intensity = level * regatta.yard.power
  }
  return { lit, dark, soon, open, illuminate }
}

function tally(meshes: MeshFactory, size: TallySize) {
  const { box } = meshes
  const y = groundHeight(tallyBoard)
  const root = group(meshes, 'Ferry tally board')
  root.position.set(tallyBoard.x, y, tallyBoard.z)
  root.rotation.y = tallyBoard.heading
  const { uprights, panel, till, timberSlip, cell, pips: stagePips, bars } = ferryTallyModel
  for (const dx of uprights.x) box(dx, uprights.y, 0, ...uprights.size, finish.weatheredWood, root)
  box(0, panel.y, 0, ...panel.size, finish.tallyBoard, root)
  box(-tallyControlOffsetX, till.y, till.z, ...till.size, finish.till, root)
  box(tallyControlOffsetX, timberSlipHeight, timberSlip.z, ...timberSlip.size, finish.timberSlip, root)
  const t = ferryWorkshop.tally
  const trim = assembly(meshes, 'Charter · seals and eaves', (frame) => {
    box(-tallyControlOffsetX, till.y, till.facing, ...till.lip, t.gold, frame)
    box(-tallyControlOffsetX, till.y, till.insert, ...till.mouth, finish.tallyEmpty, frame)
    box(0, t.top, t.nose, ...t.eave, t.emerald, frame).rotation.x = t.tilt
    box(0, t.base, 0, ...t.lining, t.emerald, frame)
    box(0, t.pin, t.nose, ...t.card, finish.timberSlip, frame, false)
    box(0, t.pin, t.address, ...t.scribble, finish.till, frame, false)
    meshes.sphere(t.stamp, t.pin, t.lip, ...t.seal, t.stain, frame, false)
    for (const dx of uprights.x) {
      box(dx, t.post, 0, ...t.rim, finish.steel, frame)
      box(dx, t.height, t.lip, ...t.clip, t.gold, frame)
      box(dx, panel.y + panel.size[1] * half, t.nose, ...t.rafter, finish.weatheredWood, frame).rotation.x = t.tilt
    }
  })
  trim.parent = root
  const unfilledSwatches = [finish.tallyBoard, finish.tallyEmpty]
  const swatches = [...unfilledSwatches, ...playerColors, finish.tallyComplete]
  const cells = (dx: number, dy: number, width: number) =>
    swatches.map((color) => box(dx, dy, cell.z, width, cell.height, cell.thickness, color, root, false))
  const pips = Array.from({ length: size.stages }, (_, i) => cells(stagePips.startX + i * stagePips.spacing, stagePips.y, stagePips.width))
  const bar = (count: number, y: number, gap: number) => Array.from({ length: count }, (_, i) =>
    cells(bars.startX + (i + half) * (bars.span / count), y, bars.span / count - gap))
  const coins = bar(size.coins, bars.coins.y, bars.coins.cellGap)
  const crates = bar(size.crates, bars.crates.y, bars.crates.cellGap)
  return { pips, coins, crates, firstCrewSwatch: unfilledSwatches.length, completedSwatch: swatches.length - 1 }
}

// The pad follows the freight yard bounds. Both timber stacks use the gameplay drop and pickup points.
function yard(meshes: MeshFactory) {
  const { box, paintSurface } = meshes
  const { pad, pallet, bundle, pickupPallet, pickupSign } = ferryYardModel
  const flags = harbourPaving(meshes)
  const { pallet: p, chalk } = ferryWorkshop
  const slat = pallet.width / p.slats
  for (let i = 0; i < p.slats; i++) {
    const x = yardDrop.x + (i + half) * slat - pallet.width * half
    box(x, p.face, yardDrop.z, slat - p.gap, pallet.height - p.pad, pallet.depth, p.hues[i % p.hues.length])
    for (const sign of sides) meshes.cylinder(x, pallet.height, yardDrop.z + sign * p.brace, p.gap, p.gap, chalk.thickness, ferryWorkshop.lantern.sides, finish.steel, undefined, false)
  }
  for (const sign of sides) {
    box(yardDrop.x, pad.height + p.wood * half, yardDrop.z + sign * p.brace, pallet.width - p.inset, p.wood, p.runner, finish.weatheredWood)
    for (const side of sides) {
      box(yardDrop.x + side * (pallet.width * half - p.block), pad.height, yardDrop.z + sign * p.brace, p.block, p.plinth, p.runner, finish.steel)
      const z = yardDrop.z + side * chalk.z, x = yardDrop.x + sign * chalk.x
      box(x - sign * chalk.length * half, chalk.high, z, chalk.length, chalk.thickness, chalk.stroke, finish.barrierStripe, undefined, false)
      box(x, chalk.high, z - side * chalk.length * half, chalk.stroke, chalk.thickness, chalk.length, finish.barrierStripe, undefined, false)
    }
  }
  const timber = paintSurface('wood', finish.freshWood)
  const stacked = Array.from({ length: bundle.count }, (_, i) => {
    const freight = group(meshes, 'Ferry yard shipment')
    const timberWork = group(meshes, 'Stacked planks')
    const stoneWork = group(meshes, 'Cut ballast')
    const { stone, board } = ferryYardModel
    const x = yardDrop.x + bundle.startX + i * bundle.spacing
    box(x, bundle.centerY, yardDrop.z, ...bundle.size, timber, freight)
    for (let layer = 0; layer < stone.layers; layer++) {
      const cut = meshes.cylinder(x, stone.first + layer * stone.depth, yardDrop.z, stone.cut, stone.foot, stone.depth, stone.sides, stone.face, stoneWork)
      cut.scaling.z = stone.stretch
      cut.rotation.y = Math.sin(layer + i) * stone.angle
    }
    for (let lift = 0; lift < board.lifts; lift++) {
      box(x, board.centre + lift * board.stripe, yardDrop.z + board.tip * Math.sin(lift + i), board.w, board.thickness, board.d, timber, timberWork)
    }
    return { freight, timberWork, stoneWork }
  })
  const [first] = timberPickups
  const last = timberPickups[timberPickups.length - 1]
  box((first.x + last.x) * half, pickupPallet.centerY, first.z, last.x - first.x + pickupPallet.endClearance, pickupPallet.height, pickupPallet.depth, finish.weatheredWood)
  const signX = last.x + pickupSign.offsetX, signZ = first.z + pickupSign.offsetZ
  box(signX, pickupSign.post.centerY, signZ, ...pickupSign.post.size, finish.weatheredWood)
  box(signX, pickupSign.board.centerY, signZ, ...pickupSign.board.size, finish.freshWood)
  return { stackedTimber: stacked, flags }
}

export function createFerryTerminalModel(meshes: MeshFactory, deck: readonly DeckSegment[], tallySize: TallySize) {
  const { box, paintSurface } = meshes
  const { x, z, width } = ferryTerminal
  const { slab, curb, pile } = ferryApproachModel
  const { postInset, raisedLift } = ferryBarrierModel
  const near = rampDeck.near
  const y = groundHeight(ferryTerminal)
  const concrete = paintSurface('concrete', finish.coastConcrete)
  const midpoint = (z + near) * half
  box(x, y - slab.drop, midpoint, width, slab.thickness, z - near, concrete)
  const { pier } = ferryWorkshop
  box(x, y + pier.wall, midpoint, width - pier.loss, pier.skirt, z - near, concrete)
  for (const side of sides) {
    const edge = x + side * (width * half - postInset)
    box(edge, y + ferryBarrier.height * half, z, ferryBarrier.thickness, ferryBarrier.height, ferryBarrier.thickness, finish.weatheredWood)
    box(edge, y + curb.centerY, midpoint - curb.offsetZ, curb.width, curb.height, z - near - curb.spanInset, concrete)
    box(edge, waterLevel - pile.centerDepthBelowWater, near + pile.offsetZ, ...pile.size, finish.steel)
  }
  const down = group(meshes, 'Ferry barrier · down')
  barrierArm(meshes, down, y)
  const raised = group(meshes, 'Ferry barrier · raised')
  barrierArm(meshes, raised, y)
  raised.position.set(x - width * half + postInset, y + width * half + raisedLift, z)
  raised.rotation.z = quarterTurn
  const stages = landing(meshes, y, deck)
  const board = tally(meshes, tallySize)
  const { stackedTimber, flags } = yard(meshes)
  const signs = gantry(meshes, y, flags)
  return { down, raised, stages, signs, board, stackedTimber, flags }
}
