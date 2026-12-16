import { houseStart, houseStep } from '../curiosity-sites'
import { groundHeight } from '../terrain'
import { swingAngle } from '../walks'
import { alder } from './charms'
import { loft as l, forestPatina as c } from './geometry/bough-house'
import { platforms } from './geometry/curiosity'
import { both, half, type Props, type Kit, type Move, type Vec3 } from './walk-kit'

const h = platforms.house
const [tx, tz] = h.trunk
const floor = -h.depth * half

function deck({ ink, random, ground }: Kit) {
  const width = (h.right - h.left) / l.boards
  for (let i = 0; i < l.boards; i++) {
    const x = h.left + (i + half) * width
    const end = h.side + random() * l.trim
    ink.beam([x, floor, -end], [x, floor, end], width - l.trim, h.depth, c.boards[i % c.boards.length])
    for (const sign of both) ink.pad([x, 0, sign * l.pier], l.pins, c.iron)
  }
  for (const sign of both) {
    const z = sign * l.pier
    ink.box([0, -l.cap, z], [h.right - h.left, l.beam, l.beam], c.grain)
    for (const x of [-l.pier, l.pier]) {
      const foot = ground(x, z) - l.sunk
      ink.rod([[x, foot, z, l.shore], [x, -h.depth, z, l.lintel]], c.post, c.grain)
      ink.beam([x, -l.braces, z], [0, -l.cap, z], l.beam, l.lintel, c.post)
      ink.beam([x, -l.braces, z], [x, -l.cap, 0], l.beam, l.lintel, c.post)
    }
    for (const x of l.run) stanchion(ink, x, 0, h.side * sign)
    rail(ink, [h.left, h.rail, sign * h.side], [h.right, h.rail, sign * h.side])
    stanchion(ink, h.left, 0, sign * h.path)
    rail(ink, [h.left, h.rail, sign * h.path], [h.left, h.rail, sign * h.side])
  }
  for (const z of [-h.path, 0, h.path]) stanchion(ink, h.right, 0, z)
  rail(ink, [h.right, h.rail, -h.side], [h.right, h.rail, h.side])
}

function stanchion(p: Props, x: number, y: number, z: number) {
  p.rod([[x, y - l.cap, z, l.stake], [x, y + h.rail + l.cap, z, l.peg]], c.post, c.boards[0], l.awning)
  p.line([x, y + h.rail + l.gate, z], [x, y + h.rail + l.awning, z], l.stake, c.line)
}
function rail(p: Props, a: Vec3, b: Vec3) {
  const drop = (v: Vec3): Vec3 => [v[0], v[1] - l.stripeAt, v[2]]
  p.beam(a, b, l.plank, l.plank, c.boards[1])
  p.line(drop(a), drop(b), l.cord, c.line)
}

function bridge(p: Props) {
  const begin = groundHeight(houseStart)
  const y = (x: number) => houseStep(x, begin) - h.level
  const gap = (h.left - h.foot) / l.slats
  for (let i = 0; i < l.slats; i++) {
    const x = h.foot + gap * (i + half)
    p.box([x, y(x) + floor, 0], [gap - l.trim, h.depth, h.path + h.path], c.boards[i % c.boards.length])
    for (const sign of both) p.pad([x, y(x), sign * (h.path - l.awning)], l.pins, c.iron)
  }
  for (const sign of both) {
    const z = sign * h.path
    p.beam([h.foot, y(h.foot) - l.cap, z], [h.left, -l.cap, z], l.beam, l.beam, c.grain)
    rail(p, [h.foot, y(h.foot) + h.rail, z], [h.left, h.rail, z])
    for (const x of [h.foot, h.foot + (h.left - h.foot) * half]) stanchion(p, x, y(x), z)
  }
}

// Kit and Wren opened four panels of sailcloth around the two alder stems.
// Follow the slope of the boom so the binding and stitches catch the light.
function awning(p: Props, peak: number, start: number) {
  const stripe = (l.mast + l.mast) / l.strips
  const s = l.sleeve, left = -l.mast, right = left + s.strips * stripe
  const at = (u: number, v: number, lift = 0): Vec3 => [u, l.top + (peak - l.top) * (l.pier - v) / (l.pier - start) + lift, v]
  for (let i = 0; i < l.strips; i++) {
    const u = left + stripe * (i + half)
    const dye = i % both.length ? c.canvas : c.ivory
    if (i < s.strips) {
      p.beam(at(u, start), at(u, s.low), stripe, l.seam, dye)
      p.beam(at(u, s.high), at(u, l.pier), stripe, l.seam, dye)
    }
    else p.beam(at(u, start), at(u, l.pier), stripe, l.seam, dye)
    p.box([u, l.top - l.awning, l.pier], [stripe, l.drop, l.seam], dye)
  }
  for (const u of [left, right]) p.line(at(u, s.low), at(u, s.high), s.edge, c.red)
  for (const v of [s.low, s.high]) {
    p.line(at(left, v), at(right, v), s.edge, c.red)
    for (let i = 0; i < s.bites; i++) {
      const u = left + (i + half) * (right - left) / s.bites
      p.line(at(u, v - s.edge, s.lip), at(u + s.stitch, v + s.edge, s.lip), s.stitch, c.ivory)
    }
  }
}

function sail(p: Props) {
  const [x, y, z] = h.swing
  // The salvaged boom extends over the open side. Its mast carries the patched sail.
  for (const u of [-l.mast, l.mast]) {
    p.line([u, 0, l.pier], [u, l.top, l.pier], l.plank, c.post)
    p.line([u, 0, z], [u, y + l.awning, z], l.plank, c.grain)
    p.line([u, y, z], [u, l.top, l.pier], l.peg, c.grain)
    p.line([u, y - l.stay, z], [u - Math.sign(u) * l.strut, y, z], l.peg, c.post)
  }
  p.beam([-h.right, y, z], [h.right, y, z], l.beam, l.beam, c.post)
  p.line([-l.mast, l.top, l.pier], [l.mast, l.top, l.pier], l.peg, c.grain)
  awning(p, y + l.awning, z)
  for (const sign of both) {
    const hook = x + sign * l.swing.x
    for (let i = 0; i < l.lashes; i++) {
      const dx = hook + (i * l.lash - l.seam)
      p.line([dx, y - l.awning, z - l.edge], [dx, y + l.awning, z - l.edge], l.lash, c.line)
    }
  }
  const [bx, by, bz] = l.boardAt
  p.box([bx, by, bz], l.board, c.canvas)
  for (const side of both) p.line([bx + side * l.stripeAt, by, bz], [bx + side * l.stripeAt, h.rail, -h.side], l.nail, c.line)
  for (const letters of l.carving) p.rod(letters.map(([u, v]) => [bx + bx - u, by + v, bz + l.side, l.cut]), c.cut)
}

export function creekLoft(kit: Kit): Move {
  const { ink, ground } = kit
  alder(kit, l, [tx, ground(tx, tz), tz])
  deck(kit)
  bridge(ink)
  sail(ink)
  const p = kit.group()
  const s = l.swing
  const y = -h.swingLength
  for (const side of both) {
    const x = side * s.x
    p.line([x, y - s.ropeEnd, 0], [x, 0, 0], s.rope, c.line)
    p.pad([x, y + s.ropeEnd, 0], s.knots, c.rope)
    p.box([0, y, s.edge * side], s.lip, c.red)
    p.line([x, y + s.binding, 0], [x, y + l.drop, 0], l.seam, c.red)
  }
  p.box([0, y, 0], s.seat, c.boards[2])
  const swing = p.build('A push from the platform')
  swing.position.set(...h.swing)
  return ({ seconds, notes, rate }) => {
    const dt = (seconds - (notes?.swingAt ?? -Infinity)) / rate
    swing.rotation.x = swingAngle(dt)
  }
}
