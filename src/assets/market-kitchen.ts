import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { recipes, type Farmstead, type Ingredient, type Meal } from '../farmstead'
import type { MeshFactory } from '../island-meshes'
import { painted } from './farm-produce'
import { supplyLook } from './geometry/farm-supplies'
import { court } from './geometry/market-court'

const { paint: c, kitchen: k, tent: t, dining: d } = court
const { paint: wood } = supplyLook
const sides = [-1, 1]
type Look = { form: string, fill: string, dots?: string }
const looks: readonly Look[] = court.meals
// A dish with peas and a crust shows them in the pan. The rest use the pot.
const inPan = (dish: number) => looks[dish].form === 'slice' && (recipes[dish].needs as readonly Ingredient[]).includes('peas')
const half = 0.5
const coarse = 3

function shelf({ box, cylinder }: MeshFactory, root: TransformNode) {
  box(0, t.shelfY, t.shelfZ, ...t.shelf, wood.cedar, root)
  for (const sign of sides) box(sign * t.arm, t.propY, t.shelfZ, ...t.prop, wood.wood, root)
  for (const [i, x] of t.jars.entries()) {
    cylinder(x, t.bodyY, t.shelfZ, ...t.body, t.colours[i % t.colours.length], root)
    cylinder(x, t.lidY, t.shelfZ, ...t.jarRim, c.brass, root)
    box(x, t.bodyY, t.labelZ, ...t.sticker, c.paper, root)
  }
  for (let i = 0; i < t.layers; i++) cylinder(t.plateX, t.plateY + i * t.lift, t.shelfZ, ...t.stack, i % sides.length ? c.rim : c.bowl, root)
}

function worktop({ box, sphere, cylinder }: MeshFactory, part: TransformNode) {
  box(k.boardX, k.boardY, k.boardZ, ...k.board, wood.cane, part)
  box(k.herbX, k.herbY, k.boardZ, ...k.stem, c.moss, part)
  for (let i = 0; i < k.bunch; i++) {
    for (const side of sides) {
      const z = k.boardZ + (i - k.bunch * half) * k.gap
      sphere(k.herbX + k.branch * side, k.herbY, z, ...k.herb, i % sides.length ? c.moss : c.celery, part, true, coarse).rotation.y = side * k.branchAngle
    }
  }
  cylinder(k.jarsX, k.mugY, k.jarsZ, ...k.mug, c.bowl, part)
  for (const angle of k.paddles) {
    cylinder(k.jarsX, k.spoonY, k.jarsZ, ...k.spoon, wood.rail, part).rotation.z = angle
    sphere(k.jarsX - k.end * Math.sin(angle), k.spoonY + k.end * Math.cos(angle), k.jarsZ, ...k.head, wood.lip, part, true, coarse).rotation.z = angle
  }
  box(k.x, k.y, k.z, ...k.hob, c.slate, part)
  cylinder(k.x, k.fireY, k.z, ...k.stove, wood.iron, part)
}

function stockpot({ cylinder, box }: MeshFactory, part: TransformNode) {
  cylinder(k.x, k.centre, k.z, ...k.pot, c.rust, part)
  cylinder(k.x, k.rimY, k.z, ...k.rim, wood.brass, part)
  for (const sign of sides) box(k.x + k.span * sign, k.gripY, k.z, ...k.handles, c.slate, part)
}

function skillet({ cylinder, box, sphere }: MeshFactory, part: TransformNode) {
  const pan = k.skillet
  cylinder(k.x, pan.centre, k.z, ...pan.pan, c.slate, part)
  box(k.x + pan.reach, pan.height, k.z, ...pan.grip, wood.wood, part).rotation.z = pan.slope
  cylinder(k.x, pan.fill, k.z, ...pan.base, c.egg, part)
  for (const [x, z] of pan.spots) sphere(k.x + x, pan.dotY, k.z + z, ...d.peas, c.moss, part, true, coarse)
}

function kitchenSteam(m: MeshFactory, root: TransformNode) {
  const v = k.vapour
  const puffs = v.wisps.map(() => m.sphere(0, 0, 0, ...v.size, c.rim, root, false, coarse))
  return (time: number, level: number) => {
    for (const [i, offset] of v.wisps.entries()) {
      const u = (time * v.speed + offset) % 1
      const x = k.x + Math.sin(offset * Math.PI + time) * v.offset + (offset - half) * v.step
      const puff = puffs[i]
      puff.position.set(x - k.x, level - k.light + u * v.lift, Math.sin(time + i) * v.offset)
      puff.visibility = v.opacity * (1 - u)
      puff.scaling.setAll(Math.sin(Math.PI * u) * v.scale)
      puff.scaling.x *= v.size[0]
      puff.scaling.y *= v.size[1]
      puff.scaling.z *= v.size[2]
      puff.rotation.z = Math.cos(time + i) * v.pitch
    }
  }
}

export function marketRange(m: MeshFactory, root: TransformNode) {
  const pot = painted(m, 'Stockpot', (part) => stockpot(m, part), root)
  const pan = painted(m, 'Pea frittata', (part) => skillet(m, part), root)
  painted(m, 'Board and spoons', (part) => {
    worktop(m, part)
    shelf(m, part)
  }, root)
  const lid = painted(m, 'Copper lid', (part) => {
    m.cylinder(k.x, k.lidY, k.z, ...k.lid, c.coral, part)
    m.sphere(k.x, k.knobY, k.z, ...k.knob, c.slate, part, true, t.segments)
  }, root)
  const flame = m.cylinder(k.x, k.light, k.z, ...k.fire, m.paint(c.flame, true), root, false)
  const steam = kitchenSteam(m, flame)
  const spoon = m.cylinder(k.x, k.tall, k.z, ...k.spoon, wood.lip, root)
  const soup = m.cylinder(k.x, k.fill, k.z, ...k.broth, c.egg, root)
  return (meal: Meal | undefined, time: number) => {
    const cooking = meal?.stage === 'preparing'
    const eggs = cooking && inPan(meal.dish)
    pot.setEnabled(!eggs)
    pan.setEnabled(eggs)
    lid.setEnabled(!cooking)
    flame.setEnabled(cooking)
    spoon.setEnabled(cooking && !eggs)
    soup.setEnabled(cooking && !eggs)
    if (!cooking) return
    steam(time, eggs ? k.skillet.fill : k.fill)
    if (eggs) return
    soup.material = m.paint(looks[meal.dish].fill)
    spoon.rotation.z = k.angle + Math.sin(time * k.swirl) * k.spin
    spoon.position.x = k.x + k.reach + Math.sin(time * k.swirl) * k.spin
  }
}

function linen({ box }: MeshFactory, root: TransformNode) {
  box(0, d.y, 0, ...d.top, wood.cedar, root)
  box(0, d.crossY, 0, ...d.cross, wood.rail, root)
  box(0, d.topY, 0, ...d.linen, c.paper, root)
  for (const z of d.threads) box(0, d.weaveY, z, ...d.thread, c.coral, root)
  for (let i = 0; i < d.checks; i++) {
    const x = (i - (d.checks - 1) * half) * d.step
    box(x, d.weaveY, 0, ...d.slub, c.coral, root)
  }
  for (const sign of sides) {
    box(sign * d.facing, d.endY, 0, ...d.fall, c.paper, root)
    box(sign * d.legX, d.braceY, 0, ...d.brace, wood.rail, root)
    for (const end of sides) box(sign * d.legX, d.legY, end * d.end, ...d.leg, wood.wood, root).rotation.x = -end * d.lean
  }
}

function setting({ sphere, cylinder, box }: MeshFactory, part: TransformNode) {
  for (const sign of sides) {
    for (const end of sides) {
      const x = d.settings * end, z = d.seat * sign
      cylinder(x, d.plateY, z, ...d.plate, c.bowl, part)
      cylinder(x, d.lipY, z, ...d.lip, c.rim, part)
      box(x + sign * d.spoons, d.handleY, z, ...d.spoon, wood.iron, part)
      sphere(x + sign * d.spoons, d.handleY, z - sign * d.silver[2], ...d.silver, wood.tin, part, true, coarse)
    }
  }
  cylinder(d.vaseX, d.vaseY, 0, ...d.vase, c.bowl, part)
  for (const sign of [-1, 0, 1]) {
    const x = d.vaseX + d.spread * sign
    cylinder((d.vaseX + x) * half, d.fillY, 0, ...k.stem, t.segments, c.moss, part).rotation.z = -sign * half
    sphere(x, d.tall, 0, ...d.petals, c.paper, part, true, coarse)
    sphere(x, d.tall, 0, ...d.posy, sign ? c.egg : c.coral, part, true, coarse)
  }
}

function leftovers({ cylinder, sphere }: MeshFactory, part: TransformNode) {
  cylinder(d.trimX, d.trimY, 0, ...d.trimBowl, wood.cane, part)
  for (const [i, [x, z]] of d.garnish.entries()) {
    sphere(d.trimX + x, d.peelY, z, ...d.remains, i % sides.length ? c.moss : c.flame, part, true, coarse).rotation.z = x
  }
}

function lunch({ cylinder, sphere, box }: MeshFactory, part: TransformNode, { form: dish, fill, dots }: Look) {
  if (dish === 'slice') {
    cylinder(0, d.plateY, 0, ...d.portion, c.rim, part)
    cylinder(0, d.hot, 0, ...d.slice, fill, part)
    cylinder(0, d.serving, 0, ...d.crust, c.brass, part)
    if (dots) for (const [x, z] of d.garnish) sphere(x, d.serving, z, ...d.peas, dots, part, true, coarse)
    return
  }
  cylinder(0, d.bowlY, 0, ...d.pot, c.bowl, part)
  cylinder(0, d.fillY, 0, ...d.portion, fill, part)
  for (const [i, [x, z]] of d.garnish.entries()) {
    if (dish === 'mash') sphere(x, d.fillY, z, ...d.cloud, i % sides.length ? c.egg : c.flame, part, true, coarse)
    else if (i % sides.length) sphere(x, d.raised, z, ...d.peas, c.celery, part, true, coarse)
    else if (dish === 'soup') sphere(x, d.raised, z, ...d.cream, c.rim, part, true, coarse).rotation.y = -x
    else box(x, d.raised, z, ...d.dice, c.flame, part).rotation.y = i
  }
}

export function longTable(m: MeshFactory, root: TransformNode) {
  painted(m, 'Checked runner', (part) => {
    linen(m, part)
    setting(m, part)
  }, root)
  const meals = looks.map((look, i) => painted(m, recipes[i].name, (part) => lunch(m, part, look), root))
  const dirty = painted(m, 'Dishes to wash', (part) => {
    for (const [x, z] of d.garnish) {
      const side = Math.sign(z)
      m.sphere(x * half + Math.sign(x) * d.settings, d.dirty, z * half + side * d.seat, ...d.crumbs, c.stew, part, true, coarse)
    }
  }, root)
  const bowl = painted(m, 'Peelings for the farm', (part) => leftovers(m, part), root)
  return (farm: Farmstead) => {
    const dish = farm.meal
    meals.forEach((meal, i) => void meal.setEnabled(dish?.stage === 'plated' && dish.dish === i))
    dirty.setEnabled(dish?.stage === 'served')
    bowl.setEnabled(Boolean(farm.scraps || dish?.stage === 'served'))
  }
}
