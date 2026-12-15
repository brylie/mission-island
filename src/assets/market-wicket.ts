import type { Material } from '@babylonjs/core/Materials/material'
import { createIslandMaterial } from '../materials'
import { sweptDetail, type SweepPoint } from './crew-shapes'
import { paintedStock } from './painted-stock'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { quarterTurnRadians } from '../math/angles'
import { marketWicket } from './geometry/market-wicket'
import { wallRecess } from './wall-recess'

const half = 0.5
const sides = [-1, 1]
const { opening, bar, jug, pantry: p, trays: t, scale: s, lamp, ink: c } = marketWicket
type Block = ReturnType<typeof wallRecess>

function pitcher(m: MeshFactory, root: TransformNode, z: number, seat: number) {
  let y = seat
  for (const [top, bottom, height, finish] of jug.profile) {
    m.cylinder(jug.x, y + height * half, z, top, bottom, height, s.sectors, finish === 'band' ? jug.band : c[finish], root)
    y += height
  }
  const path = jug.loop.map(([x, h]): SweepPoint => [jug.x + x, seat + h, z, jug.wire, jug.wire])
  sweptDetail(m, root, 'Enamel handle', jug.band, path, [0, 0, -1], jug.steps)
}

function backBar(m: MeshFactory, root: TransformNode, front: number, block: Block) {
  const z = opening.depth - p.depth * half - p.air
  for (const x of p.posts) block(x, opening.height * half, z, p.shelf, opening.height, p.depth, c.grain)
  for (const [k, y] of p.ledges.entries()) {
    block(0, y - half * p.shelf, z, opening.width, p.shelf, p.depth, c.fir)
    const count = k === 1 ? p.jars : p.bottles
    for (let i = 0; i < count; i++) {
      if (k === 0 && i === count - 1) {
        pitcher(m, root, front + z, y)
        continue
      }
      const x = ((i + half) / count - half) * p.spread
      const dye = p.honey[(k + i) % p.honey.length]
      const height = p.height * (half + p.batch[(i + k) % p.batch.length])
      m.cylinder(x, y + height * half, front + z, p.neck, p.lid, height, p.facets, dye, root)
      m.cylinder(x, y + height + half * p.cap, front + z, p.lid, p.lid, p.cap, p.facets, c.gold, root)
      const wrap = marketWicket.tablecloth
      if (k === 1 && i === wrap.pot) {
        const cy = y + height
        m.cylinder(x, cy, front + z, p.lid, wrap.side, wrap.hem, p.facets, wrap.fruit, root)
        m.cylinder(x, cy - wrap.shift, front + z, wrap.side, wrap.side + wrap.lip, wrap.band, p.facets, wrap.line, root)
      }
      else block(x, y + height * half, z - p.radius, p.clear, p.paper, p.cap, c.sand)
    }
  }
}

function balance(m: MeshFactory, root: TransformNode, front: number, block: Block) {
  const { x, z } = s
  block(x, bar.height + half * s.foot[1], z, ...s.foot, c.sea)
  block(x, bar.height + s.column, z, ...s.stand, c.sea)
  const cy = bar.height + s.body
  const rim = z - s.stand[2] * half
  for (const [d, dz, dye] of [[s.body, 0, c.bronze], [s.face, s.tread, c.cream]] as const) {
    m.cylinder(x, cy, front + rim - dz, d, d, s.disk, s.sectors, dye, root).rotation.x = quarterTurnRadians
  }
  for (let i = 0; i < s.marks; i++) {
    const turn = (i - (s.marks - 1) * half) * s.arc
    block(x - Math.sin(turn) * s.reach, cy + Math.cos(turn) * s.reach, rim - s.tread - s.disk * half, s.stroke, s.tick, s.stroke, c.black).rotation.z = turn
  }
  block(x - Math.sin(s.tilt) * s.hand * half, cy + Math.cos(s.tilt) * s.hand * half, rim - s.tread - s.disk, s.stroke, s.hand, s.stroke, c.poppy).rotation.z = s.tilt
  block(x, cy, rim - s.tread - s.disk, s.stud, s.stud, s.disk, c.sea)
  m.cylinder(x, bar.height + s.cap, front + z, ...s.bowl, s.sectors, c.bronze, root)
}

function display(m: MeshFactory, root: TransformNode, front: number, block: Block, side: number) {
  const x = side * t.half
  const y = bar.height + t.depth * half
  const z = t.near + t.length * half
  const width = t.half + t.half - t.thickness
  const length = t.length - t.thickness
  for (const sign of sides) {
    block(x, y, z + sign * length * half, width, t.depth, t.thickness, c.sap)
    block(x + sign * width * half, y, z, t.thickness, t.depth, t.length, c.grain)
  }
  const palette = side > 0 ? t.orange : t.sage
  for (let j = 0; j < t.b; j++) {
    for (let i = 0; i < t.a; i++) {
      const seed = j * t.a + i
      const u = x + ((i + half) / t.a - half) * width
      const v = z + (j - half) * t.slide + t.drift * Math.sin(seed)
      const rise = bar.height + t.head
      m.sphere(u, rise, front + v, ...t.size, palette[(i + j) % palette.length], root, false, t.facets)
      block(u, rise + t.head, v, ...t.pip, c.fir).rotation.z = Math.cos(seed) * t.turn
      if (i === j) m.sphere(u + t.drift, rise + t.head, front + v, ...t.leaf, c.moss, root, false, t.facets)
    }
  }
}

export function marketWall(m: MeshFactory, wall: TransformNode, plaster: Material, w: number, h: number, front: number, lightable: TransformNode) {
  const root = new TransformNode('Under the green lamp', m.scene)
  root.parent = wall
  const block = wallRecess(m, root, plaster, w, h, front, opening, c.grain, c.shadow)
  block(0, (bar.height - bar.thickness) * half, bar.front + bar.run * half + bar.rail, opening.width, bar.height - bar.thickness, bar.run, c.sea)
  for (let i = 0; i <= bar.divisions; i++) {
    block((i / bar.divisions - half) * opening.width, bar.height * half, bar.front + bar.rail, bar.inset, bar.height, bar.lip, c.grain)
  }
  block(0, bar.height - bar.thickness * half, bar.front + bar.run * half, bar.width, bar.thickness, bar.run, c.fir)
  backBar(m, root, front, block)
  balance(m, root, front, block)
  for (const side of sides) display(m, root, front, block, side)
  const drop = opening.height - lamp.y
  block(lamp.x, lamp.y + drop * half, lamp.z, lamp.wire, drop, lamp.wire, c.black)
  m.cylinder(lamp.x, lamp.y, front + lamp.z, ...lamp.hood, lamp.shades, c.sea, root)
  const stock = paintedStock(root)
  const off = m.paint(c.shade), on = createIslandMaterial(m.scene, 'Light in the green shade', c.glint)
  on.emissiveColor.set(...lamp.power)
  const bulb = m.sphere(lamp.x, lamp.y - lamp.hood[2] * half, front + lamp.z, ...lamp.light, off, lightable, false)
  const rim = m.cylinder(lamp.x, lamp.y - lamp.hood[2] * half, front + lamp.z, lamp.hood[1], lamp.hood[1], lamp.rim, lamp.shades, c.bronze, lightable, false)
  const brass = rim.material
  return (lit: boolean) => {
    rim.material = lit ? on : brass
    const [red, green, blue] = lit ? lamp.on : lamp.off
    stock.emissiveColor.set(red, green, blue)
    bulb.material = lit ? on : off
  }
}
