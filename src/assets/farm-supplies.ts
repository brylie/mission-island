import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { availableCompost, penStep, type FarmBasket, type Farmstead } from '../farmstead'
import type { FarmWeek } from '../farm-week'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import type { Point } from '../world'
import { farmyard } from '../worlds/starter/layout/sites'
import { farmBoard } from './farm'
import { yardSlate } from './farm-chores'
import { displayTrays } from './farm-basket'
import { painted, produce } from './farm-produce'
import { supplyLook } from './geometry/farm-supplies'
import type { MountLamp } from './street-lamp'

const { paint: c, bench: b, pump: p, bin, trays } = supplyLook
const sides = [-1, 1]
const coarse = 3
const half = 0.5

function anchor(m: MeshFactory, site: Point, parent: TransformNode, name: string) {
  const part = new TransformNode(name, m.scene)
  part.position.set(site.x, groundHeight(site), site.z)
  part.parent = parent
  return part
}

function joinery({ box }: MeshFactory, root: TransformNode) {
  box(0, b.y, 0, ...b.deck, c.cedar, root)
  for (const sign of sides) {
    for (const end of sides) {
      box(sign * b.feetX, b.feetY, end * b.feetZ, ...b.legs, c.rail, root)
      box(sign * b.feetX, b.base, end * b.feetZ, ...b.foot, c.wood, root)
    }
    box(sign * b.feetX, b.beamY, 0, ...b.side, c.cedar, root)
    box(sign * b.feetX, b.highY, b.feetZ, ...b.high, c.rail, root)
  }
  box(0, b.braceY, b.feetZ, ...b.rear, c.wood, root)
  box(b.shelfX, b.shelfY, 0, ...b.store, c.cedar, root)
  box(b.coolerX, b.coolerY, 0, ...b.cooler, c.sea, root)
  box(b.coolerX, b.top, 0, ...b.lid, c.paper, root)
  box(b.coolerX, b.top, b.front, ...b.latch, c.iron, root)
  box(b.flagX, b.flagY, b.flagZ, ...b.flag, c.tin, root)
}

function workbench(m: MeshFactory, parent: TransformNode) {
  const root = anchor(m, farmyard.bench, parent, 'Packing bench')
  painted(m, 'Slatted cedar', (part) => joinery(m, part), root)
  m.box(0, b.padY, 0, ...b.pad, m.paintSurface('sand', b.earth), root, false).receiveShadows = true
  farmBoard(m, root, 'PACKING BENCH', b.sign).position.set(0, b.signY, b.signZ)
  const rail = m.box(0, b.slatY, b.slatZ, ...b.slat, c.rail, root)
  for (const side of sides) {
    for (const edge of sides) m.box(side * b.pinX, edge * b.pinY, b.pinZ, ...b.pins, c.iron, rail)
  }
  const tools = painted(m, 'Bench repairs', (part) => {
    m.box(0, b.toolY, 0, ...b.mallet, c.lip, part)
    m.box(b.headX, b.toolY, 0, ...b.hammer, c.iron, part)
    for (const side of sides) {
      m.cylinder(side * b.canX, b.canY, 0, ...b.pot, c.tin, part)
      m.cylinder(side * b.canX, b.lidY, 0, ...b.paint, side < 0 ? c.lagoon : c.marigold, part)
    }
  }, root)
  const rack = new TransformNode('Packing rack', m.scene)
  rack.parent = root
  const display = displayTrays(m, rack, 'farm')
  const dairy = ['milk', 'goatMilk'] as const
  const bottles = dairy.map((id, i) => painted(m, 'Chilled ' + id, (part) => produce(m, part, id, b.chilledX + i * trays.lane, b.chilledY, b.chilledZ), root))
  return (farm: Farmstead, now: number, basket?: FarmBasket) => {
    const { finish } = farm
    const broken = finish === 'broken'
    tools.setEnabled(broken)
    rack.setEnabled(!broken)
    if (!broken) display(farm.rack, basket)
    rail.rotation.z = broken ? b.broken : 0
    rail.material = m.paint(finish === 'lagoon' || finish === 'marigold' ? c[finish] : c.rail)
    bottles.forEach((bottle, i) => void bottle.setEnabled(penStep(farm.herd[i], now) === 'bottled'))
  }
}

function pump(m: MeshFactory, parent: TransformNode) {
  const root = anchor(m, farmyard.pump, parent, 'Fresh water pump')
  painted(m, 'Pump and spout', (part) => {
    m.cylinder(p.x, p.baseY, 0, ...p.base, c.iron, part)
    m.cylinder(p.x, p.middleY, 0, ...p.body, c.sea, part)
    m.cylinder(p.x, p.headY, 0, ...p.cap, c.brass, part)
    m.box(p.x + p.neckX, p.neckY, 0, ...p.spout, c.sea, part)
    m.cylinder(p.x + p.endX, p.dropY, 0, ...p.lip, c.brass, part)
    m.cylinder(p.x + p.endX, p.poolY, 0, ...p.ripple, c.water, part)
  }, root)
  const lever = painted(m, 'Working handle', (part) => {
    m.box(0, p.rise - p.hingeY, p.leverZ, ...p.lever, c.iron, part).rotation.x = p.tilt
    m.box(0, p.gripY - p.hingeY, p.reach, ...p.grip, c.tab, part).rotation.x = p.tilt
  }, root)
  lever.position.set(p.x, p.hingeY, 0)
  const jet = m.cylinder(p.x + p.endX, p.jetY, 0, ...p.jet, c.water, root, false)
  farmBoard(m, root, 'FRESH WATER', p.board, c.shade).position.set(0, p.signY, p.signZ)
  let last = -Infinity, start = -Infinity, full = 0
  return (farm: Farmstead, time: number) => {
    // Animate the host's change in trough level. Joining a worked farm
    // or returning to it hours later must not replay the last top-up.
    const filled = farm.herd.reduce((total, pen) => total + Number(pen.watered), 0)
    if (filled > full && time >= last && time - last < p.break) start = time
    full = filled
    last = time
    const elapsed = (time - start) / p.duration
    const running = elapsed >= 0 && elapsed < 1
    const stroke = running ? Math.sin(Math.PI * elapsed * p.strokes) : 0
    lever.rotation.x = stroke * stroke * p.pulse
    jet.setEnabled(running)
    if (running) jet.scaling.x = jet.scaling.z = Math.abs(stroke)
  }
}

function leaves(m: MeshFactory, root: TransformNode, loose: boolean) {
  const roll = seededRandom(bin.seed)
  for (let i = 0; i < bin.leaves; i++) {
    const x = (roll() - roll()) * bin.halfW
    const z = loose ? bin.pileZ + bin.width * roll() : (roll() - roll()) * bin.width
    const y = loose ? bin.loose * roll() : bin.top - (x * x + z * z) * bin.fall
    const leaf = m.sphere(x, y, z, ...bin.shape, bin.layers[i % bin.layers.length], root, true, coarse)
    leaf.rotation.set(roll(), Math.PI * roll(), roll())
  }
}

function compostBin(m: MeshFactory, parent: TransformNode) {
  const root = anchor(m, farmyard.compost, parent, 'Compost bin')
  painted(m, 'Pallet slats', (part) => {
    m.box(0, bin.floor, 0, ...bin.earth, bin.carbon, part)
    for (const side of sides) {
      for (const end of sides) m.box(side * bin.x, bin.y, end * bin.z, ...bin.foot, c.wood, part)
      for (const y of bin.levels) {
        m.box(side * bin.x, y, 0, ...bin.end, c.rail, part)
        m.box(0, y, side * bin.edge, ...bin.side, c.cedar, part)
      }
    }
  }, root)
  farmBoard(m, root, 'COMPOST', bin.label).position.set(0, bin.signY, bin.signZ)
  const loose = painted(m, 'Sweep the leaves', (part) => leaves(m, part, true), root)
  const curing = painted(m, 'Fresh material', (part) => leaves(m, part, false), root)
  const dark = m.sphere(0, bin.rise, 0, ...bin.mound, bin.brown, root)
  return (farm: Farmstead, now: number) => {
    loose.setEnabled(!farm.swept)
    curing.setEnabled(farm.heap.some((time) => time > now))
    dark.setEnabled(availableCompost(farm, now) > 0)
  }
}

export function farmSupplies(m: MeshFactory, mount: MountLamp) {
  const root = new TransformNode('Island Farm · Yard', m.scene)
  const { bench } = farmyard
  mount(root, { x: bench.x, y: groundHeight(bench), z: bench.z + b.signZ }, {
    postBase: b.signY + b.sign[1] * half,
    extension: b.signZ - b.slatZ,
  })
  const pack = workbench(m, root)
  const compost = compostBin(m, root)
  const topUp = pump(m, root)
  const chalk = yardSlate(m, root)
  let day: FarmWeek | undefined
  return {
    root,
    update(farm: Farmstead, now: number, time: number, basket?: FarmBasket) {
      topUp(farm, time)
      if (day !== farm.week) chalk(day = farm.week)
      pack(farm, now, basket)
      compost(farm, now)
    },
  }
}
