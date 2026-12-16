import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { WalkJournal } from '../walks'
import { sunriseShow, windRunner } from '../wind-runners'
import { windBirds as g } from './geometry/wind-birds'
import { both, half, turn, type Kit, type Props, type Vec3 } from './walk-kit'

const { rail: r, theatre: t, sunrise: sun, boat: b } = g

function legend({ root, m }: Kit) {
  const { w, h, offset, pixels, rows, font, baseline, name, y } = g.sign
  const label = new DynamicTexture(name, { width: pixels, height: rows }, m.scene, true)
  label.drawText(name, null, baseline, font, g.white, g.blue, true)
  const paint = new StandardMaterial(name, m.scene)
  paint.diffuseTexture = label
  root.onDisposeObservable.addOnce(() => paint.dispose(false, true))
  for (const side of both) {
    const x = -w * half * side, z = offset * side
    const a = y - h * half, d = y + h * half
    m.surface(name, [-x, a, z, x, a, z, x, d, z, -x, d, z], [...g.signTriangles], paint, root, [0, 0, 1, 0, 1, 1, 0, 1])
  }
}

export function rail(kit: Kit) {
  const { ink, ground, random } = kit
  ink.box([0, r.height, 0], [r.width, r.thick, r.depth], g.oak)
  for (const hand of g.hands) {
    const { x, y, side } = hand
    const floor = ground(x, 0)
    ink.beam([x, floor - r.bury, 0], [x, r.height, 0], r.post, r.post, g.oak)
    ink.beam([x, floor - r.bury, 0], [x, floor + g.footing, 0], r.post + g.postBand, r.post + g.postBand, g.dark)
    ink.beam([x, r.height, 0], [x, y, 0], g.braces, g.braces, g.dark)
    ink.beam([x, r.height - g.braceFoot, 0], [x + side * g.braceRun, r.height - r.thick * half, 0], g.braces, g.braces, g.end)
    for (const leg of both) {
      const knee = x + leg * g.hip * hand.size
      const toe = knee - side * g.shin * hand.size
      ink.line([knee, y, 0], [toe, r.height + r.thick * half, 0], g.leg, g.foot)
      ink.line([toe, r.height + r.thick * half, 0], [toe + side * g.toe, r.height + r.thick * half, 0], g.leg, g.coral)
    }
    for (const end of both) {
      const face = end * r.depth * half
      ink.pad([x, r.height, face], [g.bolt, g.bolt, g.edge], g.brass)
      ink.box([x - side * g.braceRun, r.height, face], [g.postBand, r.thick, g.plate], hand.blade)
      for (let i = 0; i < g.score.count; i++) {
        const a = x + g.postBand * (i - 1), z = end * (r.post * half + g.edge)
        ink.line([a, g.braceStart, z], [a + g.edge, g.braceStart + g.stripe, z], g.glint, g.end)
      }
    }
    for (let i = 0; i < g.stones; i++) {
      const angle = turn * i / g.stones
      const u = x + Math.sin(angle) * g.spread, v = Math.cos(angle) * g.spread
      const radius = g.pebble * (half + random())
      ink.pad([u, ground(u, v), v], [g.base, radius, radius], g.stone[i % g.stone.length], angle)
    }
  }
  legend(kit)
}

function scene(p: Props, side: number) {
  const front = (t.depth * half + t.grain) * side
  const step = t.height / g.sky.length
  for (const [i, colour] of g.sky.entries()) {
    const y = t.y - half * t.height + step * (i + half)
    p.box([0, y, front], [t.width, step, t.grain], colour)
  }
  const sky = front + side * t.grain
  p.pad([sun.x * -side, t.y + sun.y, sky], [sun.r, sun.r, t.grain], g.sun)
  const level = sun.sea + t.y
  const depth = sky + side * t.grain
  const height = sun.sea + t.height * half
  p.box([0, level - height * half, depth], [t.width, height, t.grain], g.teal)
  for (let i = 0; i < g.score.count; i++) {
    const x = -side * sun.x + Math.cos(i * turn * half) * sun.dash * half
    const y = level - g.edge - i * sun.swell
    p.box([x, y, depth + side * t.grain], [sun.dash + sun.trail * i, sun.light, t.grain], g.sun)
  }
}

function passengers(p: Props, side: number) {
  const front = side * (half * t.depth + t.frame)
  const hull = (x: number, y: number, rise = 0): Vec3 => [x - side * b.x, y + t.y + b.y, front + side * rise]
  p.beam(hull(-half * b.width, 0), hull(half * b.width, 0), b.thickness, b.hull, g.ink)
  for (const end of both) {
    const x = end * b.lash
    p.line(hull(x, 0), hull(x, b.hull), g.plate, end < 0 ? g.coral : g.white)
    p.pad(hull(x, b.hull + g.plate), [g.plate, g.plate, b.thickness], g.end)
    p.line(hull(half * b.width * end, 0), hull(end * b.wake, b.hull), g.plate, g.box)
  }
  p.line(hull(0, 0), hull(0, b.mast), g.nail, g.white)
  p.box(hull(-side * half * b.lash, b.rise), [b.lash, g.stripe, g.edge], g.coral)
}

export function movingTheatre(kit: Kit) {
  const { ink } = kit, halfWidth = t.width * half
  ink.box([0, t.y, 0], [t.width, t.height, t.depth], g.box)
  const boat = kit.group()
  for (const side of both) {
    scene(ink, side)
    passengers(boat, side)
    ink.box([halfWidth * side, t.y, 0], [t.frame, t.height, r.depth], g.dark)
    ink.box([0, t.y + side * t.height * half, 0], [t.width, t.frame, r.depth], g.end)
  }
  const shutters = both.map((end) => {
    const panel = kit.group(), middle = end * halfWidth * half
    const board = halfWidth / t.panes
    for (const side of both) {
      const z = side * (r.depth * half + t.seam)
      for (let i = 0; i < t.panes; i++) {
        const x = end * (i + half) * board
        panel.box([x, t.y, z], [board - t.grain, t.height, t.slot], i % both.length ? g.teal : g.blue)
      }
      const face = z + side * t.seam
      panel.beam([end * g.plate, t.y - t.height * half, face], [end * halfWidth, t.y + t.height * half, face], g.stripe, g.stripe, g.sea)
      panel.ring([middle, t.y, face], g.score.h, g.edge, g.white)
      panel.pad([end * t.inset, t.y, face], [g.score.knob, g.score.knob, g.plate], g.brass)
    }
    return panel.build('A sliding blue door')
  })
  const ferry = boat.build('Two in one boat', false)
  return (pair: WalkJournal['wheels'], time: number, rate: number) => {
    const open = sunriseShow(pair, time, rate)
    shutters.forEach((p, index) => {
      p.position.x = both[index] * t.slide * open
    })
    const push = Math.max(...g.hands.map((_, i) => windRunner(i, pair?.[i], time, rate).energy))
    ferry.position.x = Math.sin(time) * b.wave * open
    ferry.position.y = Math.sin(time * b.bob) * b.dip * (1 + push)
  }
}
