import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { gustAt } from '../wind'
import { ribbonColours } from './geometry/bough-house'
import { windRunner } from '../wind-runners'
import { windBirds as g } from './geometry/wind-birds'
import { movingTheatre, rail } from './wind-theatre'
import { both, half, turn, type Kit, type Move, type Props, type Vec3 } from './walk-kit'

const { rotor: r } = g
type Hand = typeof g.hands[number]

// Saw the keel and crown out of one board. The two sides of the
// painted belly follow the same edge, including the little bevel.
function carving(p: Props) {
  function band(a: Vec3, b: Vec3, c: Vec3, d: Vec3, colour: string, side: number) {
    if (side < 0) p.face(a, b, c, d, colour)
    else p.face(a, d, c, b, colour)
  }
  for (let i = 1; i < g.profiles.length; i++) {
    const [x, bottom, seam, top, z] = g.profiles[i - 1]
    const [u, low, line, high, v] = g.profiles[i]
    p.face([x, top, -z], [u, high, -v], [u, high, v], [x, top, z], g.tail)
    p.face([x, bottom, z], [u, low, v], [u, low, -v], [x, bottom, -z], g.oak)
    for (const side of both) {
      const near = side * z, far = side * v
      band([x, bottom, near], [u, low, far], [u, line, far], [x, seam, near], g.white, side)
      band([x, seam, near], [u, line, far], [u, high - g.bevel, far], [x, top - g.bevel, near], g.ink, side)
      band([x, top - g.bevel, near], [u, high - g.bevel, far], [u, high, far], [x, top, near], g.tail, side)
    }
  }
  for (const side of both) {
    const [x, bottom, , top, z] = side < 0 ? g.profiles[0] : g.profiles[g.profiles.length - 1]
    band([x, bottom, -z], [x, bottom, z], [x, top, z], [x, top, -z], g.oak, -side)
    const [a, b, depth] = g.eye
    p.pad([a, b, depth * side], [g.iris, g.iris, g.edge], g.brass)
    p.pad([a, b, (depth + g.edge) * side], [g.pupil, g.pupil, g.edge], g.ink)
    p.pad([a + g.glint, b + g.glint, (depth + g.pupil) * side], [g.glint, g.glint, g.glint], g.white)
  }
  p.rod(g.bill, g.coral, g.brass)
}

// Keep a constant pitch across the face of each blade. A beam with a
// world-up axis would present its narrow edge on the horizontal spokes.
function paddle(p: Props, hand: Hand, angle: number, z: number) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const tip = (radius: number, y = 0, depth = 0): Vec3 => [c * radius - s * y, s * radius + c * y, z + y * r.pitch + depth]
  const end = (distance: number, width: number) => {
    const w = width * half, d = r.thickness * half
    return [tip(distance, -w, -d), tip(distance, w, -d), tip(distance, w, d), tip(distance, -w, d)] as const
  }
  p.line(tip(0), tip(r.grip), r.edge * half, g.dark)
  let foot = end(r.grip, r.feather)
  p.face(...foot, g.oak)
  function paint(distance: number, width: number, colour: string) {
    const head = end(distance, width)
    for (let i = 0; i < foot.length; i++) {
      const j = (i + 1) % foot.length
      p.face(foot[i], head[i], head[j], foot[j], colour)
    }
    foot = head
  }
  paint(r.tip, r.width, hand.blade)
  paint(r.tip + r.band, r.width, g.white)
  paint(r.reach, r.feather, hand.stripe)
  const [a, b, d, e] = foot
  p.face(e, d, b, a, g.end)
}

function vanes(p: Props, hand: Hand) {
  for (const side of both) {
    for (let j = 0; j < r.blades; j++) paddle(p, hand, turn * j / r.blades, r.depth * side)
    p.line([0, 0, 0], [0, 0, r.face * side], r.boss, g.box, r.root)
    p.pad([0, 0, (r.face + g.edge) * side], [r.rivet, r.rivet, r.edge], g.brass)
  }
}

function twine(p: Props, hand: Hand) {
  const { high, x, thickness, knot, slack, loop, green, light, wrap } = g.cord
  const low = (g.rail.height - hand.y) / hand.size
  for (const side of both) {
    const z = wrap * side, tie = side * g.rail.depth * half / hand.size
    p.rod([[0, low, tie, thickness], [x, low * half, z, thickness], [x, 0, z, thickness], [0, high, z, thickness], [high, 0, z, thickness], [0, -slack, z, thickness], [-slack, -slack, z, thickness]], green, light)
    for (const end of both) p.ring([x + end * loop, -slack, z], loop, thickness, light, false, half)
    p.pad([x, -slack, z], [knot, knot, knot], green)
  }
}

// Salvage the freed cord for a little flag. These are the same two
// colours as the Wishing Tree, with one or two pale bars to tell them apart at dusk.
function pennants(kit: Kit, hand: Hand) {
  const { pennant: f, rail } = g
  return ribbonColours.map((colour, slot) => {
    const p = kit.group()
    const w = f.width * half
    for (const side of both) {
      const z = side * (rail.depth * half + g.plate)
      const tip: Vec3 = [0, -f.length, z]
      const a: Vec3 = [-side * w, 0, z], b: Vec3 = [side * w, 0, z]
      const c: Vec3 = [side * w, f.dip - f.length, z], d: Vec3 = [-side * w, f.dip - f.length, z]
      p.face(a, b, c, d, colour)
      p.face(d, c, tip, tip, colour)
      for (let i = 0; i <= slot; i++) {
        const y = -f.band - f.gap * i
        p.box([0, y, z + side * g.glint], [f.width, f.stitch, g.edge], g.white)
      }
      p.line([0, 0, z], [0, 0, side * rail.depth * half], g.leg, g.cord.green)
      p.pad([0, 0, z], [g.bolt, g.bolt, g.bolt], g.brass)
    }
    const flag = p.build('Cord saved for a pennant')
    flag.position.set(hand.x - hand.side * g.braceRun, rail.height, 0)
    return flag
  })
}

// The axle stays horizontal. The rocker nods around it independently
// of the bearing, so the paddles keep turning through the nod.
function mechanism(kit: Kit, hand: Hand) {
  const axle = new TransformNode(hand.name, kit.m.scene)
  axle.parent = kit.root
  axle.position.set(hand.x, hand.y, 0)
  axle.scaling.setAll(hand.size)
  if (hand.side < 0) axle.rotation.y = Math.PI
  function mount(name: string, paint: (p: Props) => void) {
    const p = kit.group()
    paint(p)
    const mesh = p.build(name)
    mesh.parent = axle
    return mesh
  }
  const body = mount('A carved oystercatcher', carving)
  const wheel = mount(hand.name, (p) => vanes(p, hand))
  const snarl = mount('Green cord round the axle', (p) => twine(p, hand))
  return { body, wheel, snarl, flags: pennants(kit, hand) }
}

export function windBirds(kit: Kit): Move {
  rail(kit)
  const stage = movingTheatre(kit)
  const birds = g.hands.map((hand) => mechanism(kit, hand))
  return ({ time, rain, rate, notes }) => {
    const pair = notes?.wheels
    const breeze = g.pennant.swing * gustAt(time, rain)
    birds.forEach(({ body, wheel, snarl, flags }, index) => {
      const state = pair?.[index]
      const pose = windRunner(index, state, time, rate)
      body.rotation.z = pose.tilt
      wheel.rotation.z = pose.angle
      snarl.setEnabled(!state)
      flags.forEach((f, slot) => {
        f.setEnabled(state?.by === slot)
        f.rotation.z = breeze * Math.sin(time * g.pennant.pulse + g.hands[index].x)
      })
    })
    stage(pair, time, rate)
  }
}
