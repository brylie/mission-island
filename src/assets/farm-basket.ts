import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { ingredients, type FarmBasket, type Stock } from '../farmstead'
import type { MeshFactory } from '../island-meshes'
import { crewGroundClearance } from '../island-render-settings'
import { walkingHeight } from '../terrain'
import { painted, produce } from './farm-produce'
import { supplyLook } from './geometry/farm-supplies'
import { crateGrip, crateMount, crateSize } from './geometry/supply-props'

const { paint: c, basket: b, trays: t } = supplyLook
const sides = [-1, 1]
const half = 0.5
const coarse = 3

function weave({ box }: MeshFactory, root: TransformNode) {
  const grip = b.handle
  box(0, b.bottom, 0, ...b.base, c.rail, root)
  for (const sign of sides) {
    for (const [i, y] of b.weave.entries()) {
      const hue = i % sides.length ? c.cane : c.reed
      box(0, y, b.side * sign, ...b.band, hue, root)
      box(b.length * sign, y, 0, ...b.end, hue, root)
    }
    for (const x of b.ribs) box(x, b.ribY, b.edge * sign, ...b.rib, c.lip, root)
    box(0, b.y, b.side * sign, ...b.rim, c.wood, root)
    box(b.x * sign, b.y, 0, ...b.corner, c.wood, root)
    box(0, grip.y, b.side * sign, ...grip.grip, c.reed, root)
    for (const end of sides) box(grip.width * end, grip.y - grip.rise * half, b.side * sign, ...grip.arm, c.cane, root).rotation.z = end * grip.angle
    box(b.foldX, b.foldY, sign * b.foldZ, ...b.cloth, c.paper, root)
    for (const stripe of sides) box(b.foldX + stripe * t.offset, b.foldY, sign * b.thread, ...b.stripe, c.tab, root)
  }
}

function scraps({ sphere }: MeshFactory, root: TransformNode) {
  const s = b.scraps
  sphere(0, s.centre, 0, ...s.top, s.colours[0], root, true, coarse)
  for (let i = 0; i < s.bins; i++) {
    const x = (i % s.columns - (s.columns - 1) * half) * s.stride
    const peel = sphere(x, s.y + s.rise * Math.cos(i), s.depth * Math.sin(i), ...s.strip, s.colours[i % s.colours.length], root, true, coarse)
    peel.rotation.set(0, i, Math.sin(i))
  }
}

export function createBasket(m: MeshFactory, crew: readonly TransformNode[]) {
  const root = painted(m, 'Willow market basket', (part) => weave(m, part))
  const goods = ingredients.map((id, i) => {
    const [x, y, z] = b.display[i]
    return painted(m, id, (part) => produce(m, part, id, x, y, z), root)
  })
  const peelings = painted(m, 'Vegetable trimmings', (part) => scraps(m, part), root)
  root.setEnabled(false)
  let prior: FarmBasket | undefined
  return (basket?: FarmBasket) => {
    if (basket === prior) return
    prior = basket
    root.setEnabled(Boolean(basket))
    if (!basket) {
      root.parent = null
      return
    }
    if ('parked' in basket) {
      root.parent = null
      root.position.set(basket.parked.x, walkingHeight(basket.parked), basket.parked.z)
    }
    else {
      // The same curled hands that carry a crate meet the near basket rim.
      root.parent = crew[basket.carrier]
      root.position.set(0, crateMount.y - crewGroundClearance - crateGrip.down - b.heightFromGrip, crateMount.z - crateSize * half - crateGrip.pad + b.frontFromGrip)
    }
    peelings.setEnabled('peelings' in basket)
    goods.forEach((piece, i) => void piece.setEnabled('goods' in basket && basket.goods[ingredients[i]] > 0))
  }
}

export function displayTrays(m: MeshFactory, root: TransformNode, site: 'farm' | 'market') {
  const layout = t[site]
  const bins = ingredients.map((id, i) => {
    const rear = i >= layout.xs.length
    const base = painted(m, id + ' · Tray', (part) => {
      m.box(0, 0, 0, ...t.base, c.reed, part)
      m.box(0, t.level, 0, ...t.liner, c.base, part)
      for (const side of sides) {
        m.box(0, t.level, side * t.lip, ...t.back, c.cane, part)
        m.box(t.edge * side, t.height, 0, ...t.cheek, c.lip, part)
      }
    }, root)
    base.position.set(layout.xs[i % layout.xs.length], layout.y + (rear ? layout.step : 0), rear ? layout.back : layout.front)
    base.scaling.setAll(layout.scale)
    return [0, -1, 1].map((sign) => painted(m, id + ' · Portion', (part) => {
      produce(m, part, id, sign * t.lane, t.shelf, 0)
    }, base))
  })
  return (stock: Stock, load?: FarmBasket) => {
    for (const [i, id] of ingredients.entries()) {
      const reserved = load && 'goods' in load ? load.goods[id] : 0
      const available = stock[id] - reserved
      for (const [j, piece] of bins[i].entries()) piece.setEnabled(j < available)
    }
  }
}
