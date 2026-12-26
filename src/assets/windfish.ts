import { pennon } from './school-sail'
import { windAt } from '../island-wind'
import { fullTurnRadians } from '../math/angles'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Snapshot } from '../protocol'
import { waterLevel } from '../terrain'
import type { MeshFactory } from '../island-meshes'
import type { WildlifeFrame } from '../wildlife'
import { distance } from '../world'
import { bridles, flying, type Bridle, type Grip } from '../windfish'
import { bridleRing, weatherFish } from './weather-fish'
import { vane as v, windfish as w } from './geometry/windfish'
import { skiffFinish } from './geometry/waterfront'
import { assembly } from './garden-room'
import { rope } from './boat-loft'

const half = 0.5
const ramp = 3
const smoothness = 2
const alternating = 2
const across = Math.PI * half
const { trolley, cage, drum, swivel, bob, height, cuff, pennant } = v

function rivets(m: MeshFactory, node: TransformNode) {
  const d = v.drumCase
  m.cylinder(0, d.wrap, 0, d.diameter, d.diameter, d.w, v.sides, v.brass, node)
  m.cylinder(0, d.crown, 0, d.rim, d.rim, d.h, v.sides, v.deep, node)
  for (let i = 0; i < d.heads; i++) {
    const yaw = fullTurnRadians * i / d.heads
    const radius = d.rim * half
    const x = Math.sin(yaw) * radius, z = Math.cos(yaw) * radius
    m.sphere(x, d.crown, z, d.w, d.w, d.w, v.brass, node)
    m.cylinder(x, d.base, z, d.w, d.h, d.rise, d.round, v.lead, node)
  }
}

function floatworks(m: MeshFactory, root: TransformNode) {
  const { top, width, deckY, deckW, deckBase, deckH, cheekY, cheekW, cheekH, barrelY, radius, length, rim, pad, collars } = swivel
  const footing = assembly(m, 'Old school float', (node) => {
    rivets(m, node)
    m.cylinder(0, deckY, 0, deckW, deckBase, deckH, v.sides, v.iron, node)
    m.cylinder(0, cheekY, 0, cheekW, deckW, cheekH, v.sides, v.repair, node)
    m.cylinder(0, cage.trunk, 0, cage.waist, cage.rim, cage.pole, v.sides, v.deep, node)
    m.cylinder(0, barrelY, 0, radius, radius, length, v.sides, v.lead, node).rotation.z = across
    for (const x of collars) m.cylinder(x, barrelY, 0, rim, rim, pad, v.sides, v.brass, node).rotation.z = across
    for (const [x, y, z, width, up] of v.patches) m.sphere(x, y, z, width, up, width, v.repair, node)
  })
  footing.parent = root
  const cork = assembly(m, 'Patched cork', (node) => {
    m.cylinder(0, drum.level, 0, drum.base, drum.foot, drum.height, v.sides, v.repair, node)
    for (const [i, [y, a, b, h]] of v.bands.entries()) m.cylinder(0, y, 0, a, b, h, v.sides, i % alternating ? v.milk : v.brass, node)
    m.sphere(0, pennant.height, 0, cuff.sleeve, cuff.sleeve, cuff.sleeve, v.brass, node)
    m.cylinder(0, top, 0, width, cuff.sleeve, pennant.height, v.sides, v.deep, node)
  })
  cork.parent = root
  const flutter = pennon(m, cork)
  return (time: number, clock: number) => {
    cork.position.y = bob.depth * Math.sin(time * bob.rate)
    flutter(time, clock)
  }
}

// The game passes each player's hoe, which hangs at the palm, not the hand node whose origin is near the shoulder.
function puller(to: Vector3, grip: Grip, cleat: TransformNode, palms?: readonly TransformNode[]) {
  const end = grip.from === 'boat' ? cleat : palms?.[grip.by]
  if (!end) return
  end.computeWorldMatrix(true)
  to.copyFrom(end.getAbsolutePosition())
  to.y -= waterLevel
  to.x -= w.site.x
  to.z -= w.site.z
}

function tow(m: MeshFactory, root: TransformNode, side: Bridle, cleat: TransformNode) {
  const { x, y, z, color } = w.lines[side]
  const loop = bridleRing(m, color)
  loop.parent = root
  const start = new Vector3(0, side ? 0 : swivel.barrelY, 0)
  const hand = new Vector3()
  const back = rope(m, root, color, cuff.cord)
  const end = rope(m, root, v.milk, cuff.cord)
  const middle = new Vector3()
  return (time: number, done: boolean, grip?: Grip | null, state?: Snapshot, palms?: readonly TransformNode[]) => {
    const sway = Math.sin(time * bob.rate + x)
    if (grip && state) puller(hand, grip, cleat, palms)
    else hand.set(x, y + sway * bob.depth, z)
    if (done) hand.scaleInPlace(cuff.turn).addInPlaceFromFloats(0, y * (1 - cuff.turn), 0)
    loop.position.copyFrom(hand)
    loop.rotation.y = Math.sin(time * bob.roll) * cuff.turn
    loop.rotation.z = cuff.turn * sway
    loop.scaling.setAll(grip ? trolley.hand : done ? half : 1)
    const radius = cuff.eye * loop.scaling.x
    hand.x += radius * Math.sin(loop.rotation.z) * Math.cos(loop.rotation.y)
    hand.z -= radius * Math.sin(loop.rotation.z) * Math.sin(loop.rotation.y)
    hand.y -= radius * Math.cos(loop.rotation.z)
    middle.copyFrom(hand).addInPlace(start).scaleInPlace(half)
    middle.y -= grip ? cuff.cord : cuff.give
    back(start, middle)
    end(middle, hand)
  }
}

function drums(m: MeshFactory, root: TransformNode) {
  const d = v.ratchet
  const spools = w.lines.map(({ side, color }) => {
    const reel = assembly(m, 'Winding barrel', (node) => {
      m.cylinder(0, 0, 0, d.wrap, d.wrap, d.spindle, v.sides, color, node).rotation.z = across
      for (let i = 0; i < d.pawls; i++) {
        const a = i * fullTurnRadians / d.pawls
        const y = Math.cos(a) * d.radius, z = Math.sin(a) * d.radius
        m.box(0, y, z, d.spindle, d.pad, d.depth, i ? v.deep : v.milk, node).rotation.x = a
        m.sphere(side * d.splice, y, z, d.star, d.star, d.star, i ? v.brass : v.milk, node)
      }
    })
    reel.position.set(side * d.stripe, swivel.barrelY, 0)
    reel.parent = root
    return reel
  })
  return (blue: number, gold: number) => {
    spools[0].rotation.x = -blue * fullTurnRadians * d.turns
    spools[1].rotation.x = gold * fullTurnRadians * d.turns
  }
}

// A little falling water marks the instant the tin comes clear, even
// from the skiff behind the float. Keep no particle clock across a seek.
function shakeOff(m: MeshFactory, root: TransformNode) {
  const s = v.spray
  let drops: ReturnType<MeshFactory['sphere']>[] | undefined
  return (rise: number) => {
    if (rise <= s.cut || rise >= s.end) {
      if (drops) for (const drop of drops) drop.setEnabled(false)
      return
    }
    drops ??= Array.from({ length: s.drops }, () => m.sphere(0, 0, 0, s.size, s.tail, s.size, s.pearl, root, false))
    for (const [i, drop] of drops.entries()) {
      const t = (rise - s.cut - s.phase * Math.abs(Math.sin(i))) / (s.end - s.cut - s.phase)
      drop.setEnabled(t >= 0 && t <= 1)
      if (!drop.isEnabled()) continue
      const angle = i * s.fan
      const span = t * (s.span + Math.cos(i) * s.spread) + s.start
      drop.position.set(span * Math.cos(angle), (s.splash + s.arc * Math.cos(i)) * s.weight * t * (1 - t), trolley.offset + span * Math.sin(angle))
      drop.scaling.setAll(Math.sin(t * Math.PI))
      drop.rotation.z = Math.cos(angle) * (t - half)
    }
  }
}

function mooring(m: MeshFactory, boat: TransformNode) {
  const root = new TransformNode('Wind fish', m.scene)
  root.position.set(w.site.x, waterLevel, w.site.z)
  const flag = floatworks(m, root)
  const spin = drums(m, root)
  const spray = shakeOff(m, root)
  const fish = weatherFish(m)
  fish.parent = root
  const slide = m.cylinder(0, 0, 0, trolley.sleeve, trolley.sleeve, trolley.depth, v.sides, v.brass, root)
  const axle = rope(m, root, v.lead, trolley.rail)
  const end = new Vector3()
  const mast = rope(m, root, v.brass, swivel.width)
  const foot = new Vector3(0, swivel.barrelY, 0)
  // The host measures travel at midships. The visible loop rides
  // with the stern fitting through interpolation, heave and pitch.
  const cleat = new TransformNode('Stern line', m.scene)
  cleat.parent = boat
  const { x, horn, z } = skiffFinish.cleat
  cleat.position.set(x, horn, z)
  const pulls = bridles.map((i) => tow(m, root, i, cleat))
  return {
    root,
    pose(frame: WildlifeFrame, state?: Snapshot, grips?: readonly TransformNode[]) {
      const time = frame.time
      const story = state?.greenLife?.windfish ?? frame.windfish
      const clock = state?.islandTime ?? time
      const rise = flying(story, clock, state?.dayMinutes)
      const blue = story?.ends[0].paid ?? 0, gold = story?.ends[1].paid ?? 0
      const first = height.bottom + blue * height.blueLift + gold * height.goldLift
      const lift = rise * rise * (ramp - smoothness * rise)
      fish.position.y = first + lift * (height.top - first)
      fish.rotation.z = (gold - blue) * height.tip + lift * bob.roll * Math.sin(time * bob.wink)
      const turn = Math.max(0, (rise - half) / half)
      fish.rotation.y = turn * turn * (ramp - smoothness * turn) * (windAt(clock).heading + across + bob.roll * Math.sin(time * bob.sun))
      fish.position.z = trolley.offset
      end.set(0, v.vane.y - half * v.vane.length, 0)
      Vector3.TransformCoordinatesToRef(end, fish.computeWorldMatrix(true), end)
      end.subtractInPlace(root.position)
      slide.position.y = end.y
      axle(slide.position, end)
      mast(foot, slide.position)
      flag(time, clock)
      spin(blue, gold)
      spray(rise)
      for (const side of bridles) pulls[side](time, story?.ends[side].paid === 1, state?.sheets?.[side], state, grips)
    },
  }
}

export function windfishView(m: MeshFactory, boat: TransformNode) {
  let model: ReturnType<typeof mooring> | undefined
  return (frame: WildlifeFrame, state?: Snapshot, grips?: readonly TransformNode[]) => {
    const near = distance(frame.camera, w.site) < v.reach
    if (near) model ??= mooring(m, boat)
    model?.root.setEnabled(near)
    if (near) model?.pose(frame, state, grips)
  }
}
