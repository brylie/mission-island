import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MeshFactory } from '../island-meshes'
import { createIslandMaterial } from '../materials'
import { quarterTurnRadians } from '../math/angles'
import { catalogue, type Design } from '../yard'
import { coastalProfile } from './coastal-profiles'
import { assembly } from './garden-room'
import { homeware as h } from './geometry/yard-ware'
import { paintedStock } from './painted-stock'
import { carvePenny } from './penny-post'
import { paper } from './geometry/sailbloom'
import { newBook, sails } from '../sailbloom'
import { sailFlowers } from './sailbloom'

const half = 0.5
const signs = [-1, 1]
const ahead = quarterTurnRadians
const full = Math.PI + Math.PI
const { lathe: l, cabinet: c, seat: b } = h
type Frame = { mark?: { side: number, bloom: number }, m: MeshFactory, root: TransformNode, dye: Design['paint'], width: number, depth: number }

function stitch(m: MeshFactory, root: TransformNode, x: number, id: number) {
  const { length, width, radial, y, thread, dot, welt, rise } = paper.embroidery
  const { cut, tint, light } = sails[id]
  const n = paper.shells[cut]
  for (let i = 0; i < n; i++) {
    const turn = full * i / n
    const px = x + Math.sin(turn) * radial, pz = b.lip + Math.cos(turn) * radial
    m.sphere(px, b.cap + y, pz, width + welt, thread, length + welt, h.cream, root).rotation.y = turn
    m.sphere(px, b.cap + y + rise, pz, width, thread, length, paper.paints[tint][0], root).rotation.y = turn
  }
  m.sphere(x, b.cap + y + thread, b.lip, dot, thread, dot, paper.eye[light], root)
}

function seat({ m, root, dye, width, mark }: Frame) {
  const lip = width * half - b.ends
  const side = b.d * half
  for (const sign of signs) {
    for (const end of signs) {
      const height = end > 0 ? b.arm : b.back
      m.box(lip * sign, height * half, end * side, b.leg, height, b.leg, dye.edge, root)
    }
    m.box(sign * lip, b.arm, 0, b.apron, b.lip, b.d + b.apron, dye.paint, root)
    m.box(0, b.top - b.apron, side * sign, width - b.ends, b.apron, b.lip, dye.edge, root)
    m.sphere(lip * sign, b.top - b.apron, side + b.leg * half, b.stud, b.stud, b.stud, h.brass, root)
  }
  const pitch = b.d / b.strips
  for (let i = 0; i < b.strips; i++)
    m.box(0, b.top - b.lip * half, -side + pitch * (i + half), width, b.lip, pitch - b.gap, dye.paint, root)
  const n = Math.round(width / b.spacing)
  for (let i = 0; i < n; i++) {
    const x = width * ((i + half) / n - half)
    m.box(x, b.arm, -side, b.band, b.back - b.top, b.lip, i % signs.length ? dye.paint : dye.edge, root).rotation.x = -b.tilt
    m.box(x, b.arm, -side + b.lip, b.leg, b.leg, b.bevel, dye.pale, root).rotation.z = ahead * half
  }
  m.box(0, b.back, -b.rest, width, b.rail, b.leg, dye.paint, root)
  m.box(0, b.back + b.rail * half, -b.rest, width, b.bevel, b.apron, h.birch, root)
  for (const x of width > 1 ? [-b.pair, b.pair] : [0]) {
    const pad = coastalProfile(m, root, 'Sailcloth pad', dye.pale, b.pillow, b.facets, b.rounding)
    pad.position.set(x, b.cap, b.lip)
    if (mark && Math.sign(x) === mark.side) stitch(m, root, x, mark.bloom)
    else m.sphere(x, b.cap + b.rail * half, b.lip, b.button, b.bevel, b.button, dye.edge, root)
  }
}

function weave({ m, root, dye, width, depth }: Frame, diamond: boolean) {
  const a = h.weave
  const w = width - a.fringe - a.fringe
  const height = catalogue('runner')!.size[1]
  m.box(0, height * half, 0, w, height, depth, dye.paint, root)
  for (const sign of signs) {
    for (const [i, edge] of a.bars.entries()) {
      m.box(0, height, sign * (depth * half - edge), w, a.thread, i ? a.yarn : a.selvedge, i ? dye.pale : h.cream, root)
    }
    for (let i = 0; i < a.tassels; i++)
      m.box(sign * (w + a.fringe) * half, height * half, depth * ((i + half) / a.tassels - half), a.fringe, a.yarn, a.yarn, h.birch, root)
    m.box(sign * (w - a.selvedge) * half, height + a.thread, 0, a.selvedge, a.thread, depth, dye.edge, root)
  }
  const edge = w * half - a.selvedge - a.yarn - a.motif * Math.SQRT1_2
  const gap = Math.min(a.gap, edge / Math.floor(a.loops * half))
  const motif = Math.min(a.motif, gap * Math.SQRT1_2 - a.yarn)
  for (let i = 0; i < a.loops; i++) {
    const x = (i - Math.floor(a.loops * half)) * gap
    const z = diamond ? 0 : Math.cos(i * ahead) * a.gap * half
    m.box(x, height + a.thread, z, motif, a.thread, motif, i % signs.length ? dye.edge : h.cream, root).rotation.y = ahead * half
    m.box(x, height + a.thread / half, z, a.selvedge, a.thread, a.selvedge, h.brass, root).rotation.y = ahead * half
  }
}

function lathe({ m, root }: Frame, rings: readonly (readonly [number, number])[], colour: string) {
  for (let i = 1; i < rings.length; i++) {
    const [y, d] = rings[i], [last, before] = rings[i - 1]
    m.cylinder(0, (y + last) * half, 0, d, before, y - last, l.sides, colour, root)
  }
}

function light(frame: Frame) {
  const { m, root, dye } = frame
  lathe(frame, l.lamp, dye.edge)
  m.cylinder(0, l.capY, 0, ...l.cap, l.sides, dye.paint, root)
  m.cylinder(0, l.bandY, 0, ...l.band, l.sides, h.brass, root)
  m.sphere(0, l.finialY, 0, l.finial, l.finial, l.finial, h.brass, root)
  for (const sx of signs) for (const sz of signs)
    m.box(sx * l.frame * Math.SQRT1_2, l.bulb, sz * l.frame * Math.SQRT1_2, l.bar, l.glass[2], l.bar, h.ink, root)
}

function round(frame: Frame, hot: boolean) {
  const { m, root, dye } = frame
  lathe(frame, l.post, dye.edge)
  if (!hot) {
    lathe(frame, l.bath, dye.paint)
    m.cylinder(0, l.waterY, 0, ...l.water, l.rings, h.glazed, root)
    return
  }
  m.cylinder(0, l.teaY, 0, ...l.tray, l.rings, dye.paint, root)
  for (const sign of signs) {
    const x = sign * l.x, z = sign * l.z
    m.cylinder(x, l.saucer, z, ...l.coaster, l.sides, dye.pale, root)
    m.cylinder(x, l.ceramic, z, ...l.cup, l.sides, h.cream, root)
    m.cylinder(x, l.liquid, z, ...l.coffee, l.sides, h.peat, root)
    m.sphere(x + sign * l.earX, l.ceramic, z, ...l.ear, h.cream, root)
  }
}

function staves(m: MeshFactory, root: TransformNode) {
  const { seam, edge, ring, copper, n } = l.peat
  for (let i = 0; i < l.sides; i++) {
    const turn = full * i / l.sides
    const sx = Math.sin(turn), sz = Math.cos(turn)
    for (let j = 1; j < l.barrel.length; j++) {
      const [y, d] = l.barrel[j], [last, before] = l.barrel[j - 1]
      const r = (d + before) * half * half
      const piece = m.box(sx * r, (y + last) * half, sz * r, seam, Math.hypot(y - last, (d - before) * half), seam, edge, root)
      piece.rotation.y = turn
      piece.rotation.x = Math.atan2((d - before) * half, y - last)
    }
    const { centre, level, lip } = l.peat
    const cap = m.box(sx * centre, level, sz * centre, ...lip, i % n ? h.trim : h.birch, root)
    cap.rotation.y = turn
    if (i % n === 0) continue
    const radius = ring + seam
    m.sphere(sx * radius, l.belts.at(-1)![0], sz * radius, copper, copper, copper, h.brass, root)
  }
}

function barrel(frame: Frame) {
  const { m, root, dye } = frame
  lathe(frame, l.barrel, h.trim)
  staves(m, root)
  for (const [y, d] of l.belts) m.cylinder(0, y, 0, d, d, l.bond, l.sides, dye.paint, root)
  m.cylinder(0, l.soil, 0, l.barrel[1][1], l.barrel[1][1], l.bar, l.sides, h.peat, root)
  const { flecks, radius, twist, tilt, lift, crumbs, earth } = l.peat
  for (let i = 0; i < flecks; i++) {
    const r = Math.sqrt(i / flecks) * radius
    const x = r * Math.cos(i * twist), z = r * Math.sin(i * twist)
    const [w, depth, width] = crumbs[i % crumbs.length]
    const pebble = m.sphere(x, l.soil + lift, z, w, depth, width, earth[i % earth.length], root)
    pebble.rotation.y = i * tilt
  }
}

function library({ m, root, width, depth, dye }: Frame, tall: boolean) {
  const height = tall ? c.caseTop : c.rim
  const shelves = tall ? c.ledges : [c.ledges[0]]
  for (const sign of signs) {
    m.box(sign * (width - c.stile) * half, height * half, 0, c.stile, height, depth, dye.paint, root)
    if (!tall) m.box(0, c.support, sign * c.side, width, c.slat, c.recess, dye.pale, root)
  }
  m.box(0, height * half, -c.side, width - c.stile, height, c.recess, dye.edge, root)
  for (const [i, y] of shelves.entries()) {
    m.box(0, y, 0, width - c.stile, c.stile, c.shelf, h.trim, root)
    if (y === c.ledges[c.ledges.length - 1]) continue
    const count = tall ? c.count + i : c.stack
    for (let k = 0; k < count; k++) {
      const x = c.padding - width * half + c.step * k
      const color = c.colours[(k + i) % c.colours.length]
      const rise = c.sheets[1] + c.skew[(k + i) % c.skew.length]
      const base = y + c.stile * half
      m.box(x, base + rise * half, c.recess, c.sheets[0], rise, c.sheets[2], color, root)
      m.box(x, base + c.leaf, c.recess + c.sheets[2] * half, c.stile, c.stitching, c.stitching, h.birch, root)
    }
  }
  if (!tall) {
    for (const sign of signs) m.box(sign * (width - c.stile) * half, c.rim, 0, c.stile, c.rim, c.stile, h.grain, root)
    m.box(0, c.handle, 0, width, c.stile, c.stile, h.grain, root)
  }
}

function shelter({ m, root, dye }: Frame) {
  const a = h.shelter
  const side = (a.width - a.hole) * half
  for (const sign of signs) {
    m.box(sign * a.width * half, a.wall * half, 0, a.post, a.wall, a.depth, h.trim, root)
    m.box(sign * (a.hole + side) * half, a.wall * half, a.entrance, side, a.wall, a.post, dye.paint, root)
    m.box(sign * a.x, a.eaves, 0, ...a.roof, dye.edge, root).rotation.z = -sign * a.slope
  }
  m.box(0, a.wall * half, -a.entrance, a.width, a.wall, a.post, dye.edge, root)
  m.box(0, a.wall, a.entrance, a.width, a.post, a.post, h.birch, root)
  m.sphere(0, a.post, a.post, ...a.mat, dye.pale, root)
}

function cradle({ m, root, dye }: Frame) {
  const a = h.cradle
  m.box(0, a.y, 0, ...a.board, dye.paint, root)
  for (const sign of signs) {
    m.box(sign * a.leg, a.feet * half, 0, a.shoe, a.feet, a.leg, dye.edge, root)
    m.box(sign * a.ends, a.y, 0, a.shoe, a.upright, a.leg, h.birch, root)
  }
}

function frameBody(frame: Frame, id: Design['id']) {
  switch (id) {
    case 'blue':
    case 'gold':
    case 'rail': return seat(frame)
    case 'runner':
    case 'looms': return weave(frame, id === 'looms')
    case 'glow': return light(frame)
    case 'reads':
    case 'maps': return library(frame, id === 'maps')
    case 'cup':
    case 'bowl': return round(frame, id === 'cup')
    case 'petals': return barrel(frame)
    case 'house': return shelter(frame)
    case 'model': return cradle(frame)
    case 'wind': {
      const { m, root, dye } = frame, a = h.wheel
      m.cylinder(0, a.heel * half, 0, a.heel, a.base, a.heel, l.sides, dye.paint, root)
      m.cylinder(0, a.y * half, 0, a.stem, a.stem, a.y, l.sides, h.grain, root)
    }
  }
}

// A lamp stays legible even when the nearby pool of light belongs to
// another patio. Keep its changing glass off the shared cream paint.
function lanternGlass(m: MeshFactory, root: TransformNode) {
  const glass = createIslandMaterial(m.scene, 'Porch lantern glass', h.cream)
  const tint = Color3.FromHexString(h.light.clear)
  m.cylinder(0, l.bulb, 0, ...l.glass, l.sides, glass, root, false)
  root.onDisposeObservable.addOnce(() => glass.dispose())
  return (night: number) => tint.scaleToRef(night, glass.emissiveColor)
}

export function furnishing(m: MeshFactory, id: Design['id'], dye: Design['paint'], flowers = newBook(), mark?: Frame['mark']) {
  const item = catalogue(id)!
  const root = assembly(m, item.name, (part) => {
    frameBody({ m, root: part, dye, mark, width: item.size[0], depth: item.size[2] }, id)
    paintedStock(part, m.paint('#fffffd'))
  })
  if (id === 'model') {
    const boat = assembly(m, 'Penny', (part) => carvePenny(m, part, 'sail'))
    boat.parent = root
    boat.scaling.setAll(h.cradle.scale)
    boat.position.y = h.cradle.keel
  }
  const plant = id === 'petals' ? sailFlowers(m, root, flowers.left, flowers.right, flowers.bud?.id ?? flowers.show) : undefined
  const glass = id === 'glow' ? lanternGlass(m, root) : undefined
  const a = h.wheel
  const wheel = id === 'wind'
    ? assembly(m, 'Wind wheel', (swirl) => {
        for (let i = 0; i < a.sails; i++) {
          const turn = full * i / a.sails
          const wing = m.box(Math.sin(turn) * a.gap, Math.cos(turn) * a.gap, 0, ...a.size, i % signs.length ? h.cream : dye.paint, swirl)
          wing.rotation.z = -turn
          wing.rotation.y = a.pitch
        }
        m.sphere(0, 0, 0, a.hub, a.hub, a.hub, h.brass, swirl)
        paintedStock(swirl, m.paint('#fffffd'))
      })
    : undefined
  if (wheel) {
    wheel.parent = root
    wheel.position.set(0, a.y, a.front)
  }
  function tick(time: number, light: number, growth = 1) {
    plant?.(time, light, growth)
    if (wheel) wheel.rotation.z = a.speed * time + a.pause * Math.sin(time)
    glass?.(light)
  }
  return { root, tick }
}
