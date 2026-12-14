import { quarterTurnRadians } from '../math/angles'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { HomeTune } from '../bay-bells'
import { packetPosition } from '../bay-bells'
import { waterLevel } from '../terrain'
import { distance, type Point } from '../world'
import { insignia } from './bell-insignia'
import { assembly } from './garden-room'
import { plankHull } from './clinker'
import { bay, kestrel as f } from './geometry/bay-bells'

const both = [-1, 1]
const half = 0.5
type Pin = readonly [number, number, number]

function rail(m: MeshFactory, root: TransformNode, [x, y, z]: Pin, [end, cap, side]: Pin, width: number, colour: string) {
  const dx = end - x, dy = cap - y, dz = side - z
  const mesh = m.box(x + dx * half, y + dy * half, z + dz * half, Math.hypot(dx, dy, dz) + width * half, width, width, colour, root, false)
  mesh.rotation.y = -Math.atan2(dz, dx)
  mesh.rotation.z = Math.atan2(dy, Math.hypot(dx, dz))
}

function topsides(m: MeshFactory, root: TransformNode) {
  const s = f.stripe
  plankHull(m, root, f.hull, f.lap)
  m.box(0, f.after.y, 0, ...f.after.size, f.teak, root, false)
  for (const sign of both) {
    for (let i = 1; i < f.hull.length; i++) {
      const [x, y, , beam] = f.hull[i - 1]
      const [a, b, , width] = f.hull[i]
      const z = beam * sign, end = width * sign
      rail(m, root, [x, y, z], [a, b, end], s.width, f.trim)
      const { toe, inboard } = f.ironwork
      rail(m, root, [x, y - toe, z - sign * inboard], [a, b - toe, end - sign * inboard], s.width, f.rust)
      rail(m, root, [x, y + s.rail * half, z], [a, b + s.rail * half, end], s.beam, f.shade)
      rail(m, root, [x, y + s.rail, z], [a, b + s.rail, end], s.beam, f.cream)
      rail(m, root, [x, y, z], [x, y + s.rail, z], s.post, f.cream)
      if (i === f.hull.length - 1) rail(m, root, [a, b, end], [a, b + s.rail, end], s.post, f.cream)
    }
  }
}

function fenders(m: MeshFactory, root: TransformNode) {
  const b = f.ironwork
  for (const sign of both) {
    for (const x of b.hawse) {
      const i = f.hull.findIndex(([station]) => station > x)
      const [x0, , , start] = f.hull[i - 1]
      const [x1, , , end] = f.hull[i]
      const z = sign * (start + (end - start) * (x - x0) / (x1 - x0) - b.inboard)
      m.cylinder(x, b.porthole, z, ...b.ring, f.funnel.sides, f.trim, root, false).rotation.x = quarterTurnRadians
      m.cylinder(x, b.porthole, z + sign * b.step, ...b.port, f.funnel.sides, f.shade, root, false).rotation.x = quarterTurnRadians
    }
    for (const x of b.bumper) {
      const z = sign * b.depth
      for (const side of both) rail(m, root, [x + side * b.line, f.after.y + f.stripe.rail, z - sign * f.stripe.width], [x, b.hang, z], b.rope, f.teak)
      m.sphere(x, b.hang, z, ...b.pad, f.cream, root, false)
      m.sphere(x, b.hang, z, ...b.dark, f.lap, root, false)
      for (const turn of both) m.box(x, b.hang, z, ...b.band, f.rust, root, false).rotation.z = quarterTurnRadians * half * turn
    }
  }
}

function diningRoom(m: MeshFactory, root: TransformNode, sign: number) {
  const c = f.saloon, w = f.window
  const side = sign * c.depth
  m.box(f.salon.x, c.knob, sign * w.z, ...c.sill, f.teak, root, false)
  m.box(f.salon.x, c.base, sign * w.z, ...c.ledger, f.robin, root, false)
  for (const x of w.x) {
    m.box(x, w.y, sign * (w.z - f.stripe.lip), ...c.frame, f.teak, root, false)
    m.box(x, w.y, sign * w.z, ...w.wide, f.shade, root, false)
    m.box(x, c.blind, side, ...c.upper, f.teak, root, false)
    if (x === c.door) {
      m.box(x, c.rise, sign * (w.z - c.edge), ...c.panel, f.robin, root, false)
      m.sphere(x + c.offset, c.knob, side, ...c.latch, f.trim, root, false)
    }
    else if (c.seat.some((place) => place === x)) {
      const guest = x + sign * c.offset * half
      m.box(x, c.table, side, ...c.board, f.teak, root, false)
      m.sphere(guest, c.neck, side, ...c.head, f.shade, root, false)
      m.sphere(guest, c.coat, side, ...c.shoulder, f.shade, root, false)
      m.sphere(guest, c.cap, side, ...c.brim, f.shade, root, false).rotation.z = c.tilt * sign
      m.cylinder(x - sign * c.offset, c.cup, side, ...c.pipe, f.funnel.sides, f.rust, root, false)
    }
    else if (c.ticket.some((place) => place === x)) {
      m.box(x, c.blind, side, ...c.shade, f.rust, root, false)
      for (const post of both) m.box(x + post * c.offset, w.y, side, ...c.shutter, f.rust, root, false).rotation.z = post * c.tilt
    }
    else m.box(x, w.y, side, ...c.sash, f.teak, root, false)
  }
  for (const x of f.bridge.x) m.box(x, c.blind + f.bridge.y - w.y, sign * c.bridge, ...c.upper, f.cream, root, false)
}

function passengerDeck(m: MeshFactory, root: TransformNode) {
  for (const room of [f.salon, f.wheelhouse]) {
    const [w, h, d] = room.size
    const [width, height, depth] = room.eave
    const [l, lip, b] = room.trim
    m.box(room.x, room.y, 0, w, h, d, f.cream, root, false)
    m.box(room.x, room.roof, 0, width, height, depth, f.robin, root, false)
    m.box(room.x, room.stripe, 0, l, lip, b, f.trim, root, false)
  }
  const { aft: a } = f
  m.box(a.toe, f.saloon.base, 0, ...a.wainscot, f.robin, root, false)
  for (const sign of both) {
    m.box(a.toe, f.window.y, sign * a.side, ...a.lip, f.teak, root, false)
    m.box(a.at, f.window.y, sign * a.side, ...a.panel, f.shade, root, false)
    m.box(a.edge + f.stripe.lip, f.window.y, sign * a.side, ...a.trim, f.teak, root, false)
  }
  const b = f.bridge
  for (const sign of both) {
    for (const x of b.x) m.box(x, b.y, sign * b.z, ...b.wide, f.sky, root, false)
    diningRoom(m, root, sign)
  }
  for (const z of b.lateral) m.box(b.fore, b.y, z, ...b.pane, f.sky, root, false)
  const p = f.funnel, c = f.saloon
  for (const x of c.vent) {
    m.cylinder(x, c.foot, 0, ...c.throat, p.sides, f.cream, root, false)
    m.sphere(x, c.cowl, 0, ...c.cover, f.rust, root, false)
  }
  for (const side of both) m.box(c.ladder, f.salon.y, side * c.side, ...c.uprights, f.shade, root, false)
  for (let i = 1; i <= c.bars; i++) m.box(c.ladder, f.after.y + i * c.rung, 0, ...c.step, f.teak, root, false)
  m.cylinder(p.x - Math.tan(p.tilt) * (c.badge - p.y), c.badge, 0, ...c.drum, p.sides, f.cream, root, false).rotation.z = p.tilt
  m.cylinder(p.x, p.y, 0, ...p.body, p.sides, f.rust, root, false).rotation.z = p.tilt
  m.cylinder(p.x - Math.tan(p.tilt) * (p.cap - p.y), p.cap, 0, ...p.top, p.sides, f.shade, root, false).rotation.z = p.tilt
}

function rigging(m: MeshFactory, root: TransformNode) {
  const a = f.poles
  rail(m, root, [a.mast, a.foot, 0], [a.mast, a.head, 0], a.width, f.teak)
  rail(m, root, [a.stern, a.foot, 0], [a.stern, a.aft, 0], a.width, f.teak)
  m.box(a.mast, a.cross, 0, ...a.spar, f.teak, root, false)
  rail(m, root, [a.stem, f.hull[0][1], 0], [a.mast, a.head, 0], a.stay, f.shade)
  rail(m, root, [a.mast, a.head, 0], [a.stern, a.aft, 0], a.stay, f.shade)
  rail(m, root, [a.stern, a.aft, 0], [a.corner, f.after.y, 0], a.stay, f.shade)
  m.sphere(a.mast, a.head, 0, a.lamp, a.lamp, a.lamp, m.paint(f.lights.hue, true), root, false)
}

function deckLights(m: MeshFactory, root: TransformNode) {
  const glass = m.paint(f.gleam, true), warm = m.paint(f.saloon.light, true)
  const windows = assembly(m, 'Kestrel · dining room', (node) => {
    const w = f.window
    for (const sign of both) {
      m.box(f.aft.edge, w.y, sign * f.aft.side, ...f.aft.inset, glass, node, false)
      for (const x of w.x) m.box(x, w.y, sign * (w.z + f.stripe.lip), ...w.wide, f.saloon.ticket.some((place) => place === x) ? warm : glass, node, false)
    }
  })
  windows.parent = root
  const lamps = bay.stations.map(({ dye }) => {
    const l = f.lights
    const lamp = assembly(m, 'Kestrel · answering lamp', (node) => {
      for (const sign of both) m.box(0, l.height, sign * f.silk.edge, l.w, l.h, l.l, m.paint(dye, true), node, false)
    })
    lamp.parent = root
    return lamp
  })
  return (light: number, age: number, tune?: HomeTune) => {
    const index = Math.floor(age / f.lights.period) % lamps.length
    const note = tune?.refrain?.[index]
    const lit = age >= 0 && age < f.lights.reply
    lamps.forEach((lamp, i) => {
      lamp.setEnabled(lit && note?.bell === i)
      lamp.position.x = f.silk.first + index * f.silk.step
    })
    windows.setEnabled(light < f.lights.night || lit)
  }
}

function silk(m: MeshFactory, root: TransformNode) {
  const p = f.silk
  const cloth = f.pennant
  const flags = bay.stations.map((_, i) => {
    const dye = [cloth.red, cloth.indigo, cloth.ochre][i]
    const flag = m.box(0, 0, 0, cloth.width, cloth.height, f.poles.stay, m.paint(dye, true), root, false)
    for (const sign of both) {
      const badge = insignia(m, flag, i, cloth.badge, i === bay.stations.length - 1 ? cloth.indigo : cloth.pearl)
      badge.position.z = sign * cloth.tuck
      if (sign < 0) badge.rotation.y = Math.PI
    }
    return flag
  })
  return (time: number, tune?: HomeTune) => {
    const order = tune?.refrain
    flags.forEach((flag, i) => {
      flag.setEnabled(Boolean(order))
      if (!order) return
      const x = p.first + order.findIndex(({ bell }) => bell === i) * p.step
      const mast = f.poles
      const y = mast.head + (mast.aft - mast.head) * (x - mast.mast) / (mast.stern - mast.mast)
      flag.position.set(x, y - cloth.height * half, 0)
      flag.rotation.z = Math.atan2(mast.aft - mast.head, mast.stern - mast.mast)
      flag.rotation.x = p.flick * Math.sin(time * p.rate + i)
    })
  }
}

function ship(m: MeshFactory) {
  const root = assembly(m, 'Kestrel', (hull) => {
    topsides(m, hull)
    fenders(m, hull)
    passengerDeck(m, hull)
    rigging(m, hull)
  })
  const lights = deckLights(m, root)
  const flags = silk(m, root)
  const show = (visible: boolean) => root.setEnabled(visible)
  function place(time: number, pos: ReturnType<typeof packetPosition>, light: number, age: number, tune?: HomeTune) {
    show(true)
    root.position.set(pos.x, waterLevel + Math.sin(time * f.rate) * f.heave, pos.z)
    root.rotation.set(f.roll * Math.sin(time), pos.yaw, 0)
    lights(light, age, tune)
    flags(time, tune)
  }
  return { show, place }
}

export function passingFerry(m: MeshFactory) {
  let model: ReturnType<typeof ship> | undefined
  return (camera: Point, time: number, light: number, age: number, tune?: HomeTune, hide = false) => {
    if (hide) return model?.show(false)
    const pos = packetPosition(time)
    if (distance(camera, pos) > bay.ferry.show) return model?.show(false)
    model ??= ship(m)
    model.place(time, pos, light, age, tune)
  }
}
