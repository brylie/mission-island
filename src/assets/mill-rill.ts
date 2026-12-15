import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { mossBank as site, waterLead as w } from './geometry/moss-bank'
import { assembly } from './garden-room'
import { above, feeders } from './mill-channel'
import { beds, pineHollow } from './moss-edge'
import { shoreStone } from './shore-stone'
import type { MeshFactory } from '../island-meshes'
import { bareRill, type Rill } from '../moss-rill'
import { distance, type Point } from '../world'
import type { WildlifeFrame } from '../wildlife'
import type { Snapshot } from '../protocol'
import { calendarRate } from '../weather'
import { millNook } from '../mill-nook'
import { smoothstep } from '../math/smoothstep'

const half = 0.5
const quarters = 4
const rivets = 8
const spokes = 12
const circle = Math.PI + Math.PI
const { plank, timber, supports: s, iron, brass, bronze } = w
const { head, crank, runs } = site
const controls = [{ x: head.x - w.pole.back, z: head.z - w.pole.back }, crank]
type Seat = Point & { y: number }

function stock(m: MeshFactory, root: TransformNode, at: Point, top: number, width: number) {
  const under = above(at, -s.foot)
  m.box(at.x, (under.y + top) * half, at.z, width, top - under.y, width, m.paintSurface('wood', w.weather), root)
  const end = width + w.water
  m.box(at.x, top - s.cap, at.z, end, w.water, end, iron, root)
}

function slipway(m: MeshFactory, root: TransformNode, path: Seat[]) {
  const [a, b] = path
  const length = Math.hypot(distance(a, b), a.y - b.y)
  const heading = Math.atan2(b.x - a.x, b.z - a.z)
  const pitch = Math.atan2(a.y - b.y, distance(a, b))
  const y = (a.y + b.y) * half - s.track
  const x = (a.x + b.x) * half, z = (a.z + b.z) * half
  for (const point of path) stock(m, root, point, point.y - s.track, timber)
  m.box(x, y, z, timber, s.lip, length + timber, m.paintSurface('wood', w.pine), root).rotation.set(pitch, heading, 0)
  m.box(x, y + plank, z, s.wheel, w.water, length, iron, root).rotation.set(pitch, heading, 0)
}

function brace(m: MeshFactory, root: TransformNode, a: Seat, b: Seat, size: number, colour: string) {
  const d = distance(a, b)
  const length = Math.hypot(d, b.y - a.y)
  const heading = Math.atan2(b.x - a.x, b.z - a.z)
  const pitch = Math.atan2(a.y - b.y, d)
  m.box((a.x + b.x) * half, (a.y + b.y) * half, (a.z + b.z) * half, size, size, length, colour, root).rotation.set(pitch, heading, 0)
}

function rigging(m: MeshFactory, root: TransformNode) {
  const hinge = above(runs[0].joint, w.basin - s.track)
  const drum = above(crank, site.height)
  brace(m, root, hinge, { ...drum, y: drum.y - s.hub }, timber, w.weather)
  brace(m, root, { ...hinge, y: hinge.y + s.hub }, drum, w.pin, w.iron)
  brace(m, root, { ...hinge, y: hinge.y - timber }, { ...drum, y: drum.y - w.cleat }, s.lip, w.line)
  for (const [k, run] of runs.entries()) {
    const end = above(run.foot, w.foot)
    const start = above(run.joint, w.basin)
    const tucked = end.y - s.track - s.lip
    brace(m, root, { ...start, y: start.y - s.track - s.lip }, { ...end, y: tucked }, s.lip, w.weather)
    for (const at of [start, end]) {
      const y = at.y - s.track - plank
      m.box(at.x, y, at.z, timber + timber, timber, timber + plank, w.paint[k], root)
      for (const front of [-1, 1]) m.sphere(at.x, y, at.z + front * s.lip, w.pin, w.pin, w.pin, w.brass, root)
    }
  }
}

function plates(m: MeshFactory, root: TransformNode, at: Seat) {
  const { pole: p } = w
  const face = at.z - timber
  const y = at.y + s.crank + p.ears
  m.box(at.x, at.y + p.ears, face, timber, w.cleat, timber, w.weather, root)
  m.box(at.x, y, face, s.side, p.ears, s.wheel, m.paintSurface('wood', w.pine), root)
  for (const [index, path] of runs.entries()) {
    const x = at.x + (index ? 1 : -1) * p.gap
    for (const sign of [-1, 1]) {
      const z = face + sign * (s.wheel * half + w.path.gum)
      m.box(x, y, z, p.ears, p.ears - w.water, w.path.gum, w.paint[index], root)
      const print = z + sign * w.path.gum
      if (path.mark === 'wheel') {
        m.cylinder(x, y, print, p.hole, p.hole, w.path.gum, spokes, brass, root).rotation.x = Math.PI * half
        m.cylinder(x, y, print + sign * w.path.gum, s.wheel, s.wheel, w.path.gum, spokes, w.paint[index], root).rotation.x = Math.PI * half
      }
      else {
        for (const dir of [-1, 1]) {
          m.box(x + dir * w.water, y, print, w.water, s.lip + w.water, w.path.gum, brass, root).rotation.z = dir * half
        }
      }
    }
  }
}

function fountain(m: MeshFactory, root: TransformNode) {
  const a = above(head, w.source)
  stock(m, root, head, a.y - plank, w.mouth)
  for (const [i, [dx, dz, span, height, depth, angle]] of w.stack.entries()) {
    const centre = above({ x: head.x + dx, z: head.z + dz }, height * w.path.fall)
    shoreStone(m, centre, span, height, depth, angle, m.paintSurface('stone', w.stones[i % w.stones.length]), root)
  }
  const up = a.y + s.hub
  const wide = w.spring.outlet
  const narrow = w.spring.neck
  m.cylinder(a.x - wide, up, a.z, wide, narrow, wide + wide, spokes, bronze, root).rotation.z = Math.PI * half
  m.cylinder(a.x, up, a.z, narrow, narrow, wide * half, spokes, iron, root)
  m.cylinder(a.x, a.y + plank, a.z, narrow * half, narrow, s.hub, rivets, w.rim, root, false)
  m.box(a.x - w.spring.outlet, up - timber, a.z, w.spring.width, w.spring.height, w.spring.depth, m.paintSurface('stone', w.stones[1]), root)
  const stem = above(crank, site.height)
  const b = controls[0]
  stock(m, root, b, above(b, site.height).y, timber)
  for (const p of controls) plates(m, root, above(p, site.height))
  rigging(m, root)
  stock(m, root, crank, stem.y, timber + plank)
  m.box(crank.x, stem.y, crank.z, w.cleat, plank, timber, w.pine, root)
  slipway(m, root, runs.map(({ joint }) => above(joint, w.basin)))
  slipway(m, root, runs.map(({ foot }) => above(foot, w.foot)))
}

function wheel(m: MeshFactory, parent: TransformNode, at: Seat) {
  const hub = assembly(m, 'Old mill wheel', (root) => {
    const r = s.crank
    const width = r + r
    for (let i = 0; i < spokes; i++) {
      const t = circle * i / spokes
      m.box(Math.sin(t) * r, Math.cos(t) * r, 0, width * Math.tan(Math.PI / spokes), plank, s.cap, w.bronze, root).rotation.z = -t
    }
    m.box(0, r + s.key, 0, s.wheel, s.hub, plank, w.brass, root)
    for (let i = 0; i < quarters; i++)
      m.box(0, 0, 0, width, w.water, plank, w.iron, root).rotation.z = Math.PI * i / quarters
    m.cylinder(0, 0, 0, s.hub, s.hub, w.pin + timber, rivets, brass, root).rotation.x = Math.PI * half
    m.cylinder(0, r, -timber * half, s.key, w.pin, s.crank, rivets, w.paint[1], root).rotation.x = Math.PI * half
  })
  hub.position.set(at.x, at.y, at.z - timber)
  hub.parent = parent
  return hub
}

function build(m: MeshFactory) {
  const root = new TransformNode('Old Mill · spring', m.scene)
  assembly(m, 'Sliding trestles', (part) => fountain(m, part)).parent = root
  const cranks = controls.map((at) => wheel(m, root, above(at, site.height)))
  const flow = feeders(m, root)
  const carpet = beds(m, root)
  const hollow = pineHollow(m, root)
  return { root, cranks, flow, carpet, hollow }
}

function travel(rill: Rill, knob: number, clock: number, duration: number) {
  const end = knob ? rill.cradle : rill.source
  if (rill.crew[knob] === null) return end
  const rest = smoothstep(1 - (clock - rill.turned[knob]) / duration)
  return end ? 1 - rest : rest
}

export function millRill(m: MeshFactory) {
  let bank: ReturnType<typeof build> | undefined
  let trees: ReturnType<typeof millNook> | undefined
  const bare = bareRill()
  return (frame: WildlifeFrame, light: number, state?: Snapshot) => {
    if (distance(frame.camera, head) > site.wake) {
      bank?.root.setEnabled(false)
      return
    }
    const here = millNook()
    if (trees !== here) {
      bank?.root.dispose()
      bank = undefined
      trees = here
    }
    bank ??= build(m)
    bank.root.setEnabled(true)
    const rill = state?.greenLife?.rill ?? frame.mill?.rill ?? bare
    const clock = state?.islandTime ?? frame.mill?.clock ?? frame.time
    const duration = site.travel * calendarRate(state?.dayMinutes)
    const first = travel(rill, 0, clock, duration)
    const second = travel(rill, 1, clock, duration)
    const linked = rill.cradle === rill.source && Math.abs(first - second) < w.path.adjust
    bank.cranks[0].rotation.z = (half - first) * Math.PI
    bank.cranks[1].rotation.z = (half - second) * Math.PI
    const damp = rill.wet.some((age) => age > 0) ? smoothstep(1 - (clock - rill.moved) / (site.drying * calendarRate(state?.dayMinutes))) : 0
    bank.flow(first, second, linked, frame.time, light, damp)
    bank.carpet(rill, clock)
    bank.hollow?.(rill.lined !== undefined)
  }
}
