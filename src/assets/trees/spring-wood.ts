import { blossom, lobe } from './flower-head.ts'
import { groundHeight } from '../../terrain.ts'
import { starterFireSites } from '../../worlds/starter/layout/fire-sites.ts'
import { seededRandom } from '../../seeded-random.ts'
import { cups, nook, folded } from '../../simulation/brush-shelter.ts'
import { fireSite, type FireRecord, type FireSiteId } from '../../wildfire.ts'
import { leafTiles } from '../geometry/boughs.ts'
import { brush as b } from '../geometry/returning-light.ts'
import { addFrond, addTube, emptyMesh, type MeshData, type Rgb, type Vec3 } from './tree-mesh.ts'
import { blendColor, shade } from './tree-kit.ts'

const parity = 2
const tau = Math.PI + Math.PI
const half = 0.5
const { ink, timber, stem, leaf, foot, roll, newGrowth, bank, regain } = b
const point = (p: Vec3, theta: number, span: number, rise: number): Vec3 =>
  [p[0] + Math.cos(theta) * span, p[1] + rise, p[2] + Math.sin(theta) * span]
const base = (x: number, z: number, lift: number): Vec3 => [x, groundHeight({ x, z }) + lift, z]
const sink = (p: Vec3, height: number) => base(p[0], p[2], height)
const fork = (at: Vec3, radius: number) => ({ point: at, radius })

function limb(mesh: MeshData, spine: ReturnType<typeof fork>[], colour: Rgb, broken = false) {
  addTube(mesh, spine, {
    sides: timber.facets,
    color: (i, ratio, edge) => shade(colour, timber.dim + ratio * half + timber.rough * Math.sin(edge * stem.turn + i)),
    roughness: (i, edge) => 1 + timber.rough * Math.cos(edge + i),
    cap: { rise: (i) => broken ? Math.sin(i * stem.turn) * timber.chip : timber.cap, color: broken ? ink.core : colour },
  })
}

// Fold a pair of solid blades round a twig, then soften the tips with the
// tree atlas. Even very small leaves have an actual petiole at the joint.
export function shoot(mesh: MeshData, p: Vec3, theta: number, size: number, ink: Rgb) {
  const fall = size * (regain.narrow + regain.dim * Math.sin(theta * leaf.twist))
  const width = size * regain.narrow * leaf.bend
  const side: Vec3 = [-Math.sin(theta), leaf.droop * Math.sin(theta), Math.cos(theta)]
  addFrond(mesh, [
    { point: p, width: bank.width },
    { point: point(p, theta, size * regain.narrow, fall * leaf.bend + size * leaf.droop), width },
    { point: point(p, theta + bank.ripple, size * leaf.bend, fall + size * regain.lift), width: width * leaf.slope },
    { point: point(p, theta, size, fall), width: bank.width },
  ], side, (u) => shade(ink, regain.dim + u * stem.low), leafTiles.leaf)
}

function spray(mesh: MeshData, p: Vec3, angle: number, scale: number, ink: Rgb, count: number = leaf.count) {
  for (let i = 0; i < count; i++) {
    const turn = angle + i * leaf.twist
    const width = leaf.size * scale
    const span = leaf.spread * scale
    const rise = span * (leaf.slope - i / count)
    shoot(mesh, p, turn, span * (regain.dim + half * Math.abs(Math.sin(turn))), ink)
    addFrond(mesh, [
      { point: p, width: width * leaf.bend },
      { point: point(p, turn, span * leaf.bend, rise), width },
      { point: point(p, turn, span, rise - span * leaf.droop), width: width * leaf.bend },
    ], [-Math.sin(turn), 0, Math.cos(turn)], (u) => shade(ink, leaf.shade + u * half), i % parity ? leafTiles.leaf : leafTiles.heath)
  }
}

function bole(wood: MeshData, leaves: MeshData, at: Vec3, height: number, angle: number, age: number) {
  const burned = age >= 0
  const bark = age < 0 ? ink.wood : age ? ink.silver : ink.burnt
  const length = height * (age < 0 ? 1 : age ? stem.stump : stem.coal)
  const knee = point(at, angle, stem.curve * half, length * stem.ring)
  const end = point(at, angle - stem.ring, stem.curve * half, length)
  limb(wood, [fork(sink(at, -stem.sink), stem.foot), fork(at, stem.foot), fork(knee, stem.foot * stem.coal), fork(end, stem.head)], bark, burned)
  for (let i = 0; i < foot.toes; i++) {
    const a = i * tau / foot.toes + angle
    const root = point(at, a, foot.reach, 0)
    limb(wood, [fork(point(at, angle, stem.head, foot.start), foot.girth), fork(sink(point(at, a, foot.start, 0), 0), foot.girth), fork(sink(root, -stem.head), stem.head)], bark)
  }
  for (let i = 0; i < stem.ends; i++) {
    const dir = angle + stem.turn * i + stem.low * Math.sin(i * leaf.twist)
    const f = stem.low + (1 - stem.low) * i / stem.ends
    const start = f < stem.ring ? blendColor(at, knee, f / stem.ring) : blendColor(knee, end, (f - stem.ring) / (1 - stem.ring))
    const reach = stem.reach * length * (1 - f * half) * (leaf.bend + half * Math.abs(Math.sin(dir)))
    const elbow = point(start, dir, reach * stem.coal, reach * stem.low)
    const tip = point(elbow, dir + stem.ring, reach * half, reach * (leaf.bend + stem.ring * Math.sin(i)))
    const bud = point(elbow, dir - 1, reach * stem.coal, reach * leaf.bend)
    limb(wood, [fork(start, stem.head), fork(elbow, stem.head * stem.coal), fork(tip, stem.head * stem.low)], bark, burned)
    if (!burned) {
      limb(wood, [fork(elbow, stem.head * half), fork(bud, bank.width)], bark)
      spray(leaves, bud, dir, length * leaf.bend, blendColor(ink.bent, ink.light, f))
      spray(leaves, tip, dir, length * leaf.bend, i ? ink.light : ink.russet)
      spray(leaves, elbow, dir, length * half, ink.bent)
    }
  }
  if (!burned) spray(leaves, end, angle, length * leaf.bend, ink.young)
}

function windfall(wood: MeshData, leaves: MeshData, root: Vec3, theta: number, age: number) {
  const size = newGrowth.size * Math.min(regain.mature, regain.dim + regain.lift * age)
  for (let i = 0; i < newGrowth.stems; i++) {
    const dir = theta + i * newGrowth.angle
    const base = point(root, dir, stem.head, 0)
    const knee = point(base, dir, newGrowth.fan, size * half)
    const top = point(knee, dir + stem.foot, newGrowth.fan, size * (leaf.bend + stem.ring * Math.sin(i)))
    limb(wood, [fork(base, newGrowth.tip), fork(knee, newGrowth.tip * half), fork(top, bank.width)], ink.wood)
    const twig = blendColor(knee, top, regain.narrow)
    spray(leaves, knee, dir, size * leaf.bend, ink.bent)
    spray(leaves, twig, dir, size, ink.light)
    spray(leaves, top, dir, size * regain.size, i ? ink.bent : ink.young)
  }
}

export function fallenFork(record: FireRecord, seconds: number, minutes?: number, grip?: Vec3) {
  const wood = emptyMesh()
  const at = fireSite(record.site)
  const root = base(at.x, at.z, 0)
  const { angle } = nook(record.site, 1)
  const turn = (side: number) => side ? -roll.resting : -Math.PI + roll.resting
  const rest = -Math.PI * half
  const { refuge } = record
  const start = refuge?.moved ? turn(1 - refuge.side) : rest
  const phase = refuge ? folded(refuge, seconds, minutes) : 1
  const progress = half - half * Math.cos(phase * Math.PI)
  const lift = roll.spread * Math.sin(Math.PI * progress)
  const theta = angle + start + ((refuge ? turn(refuge.side) : rest) - start) * progress
  const fallen = [root]
  for (let i = 0; i < roll.elbows; i++) {
    const far = point(root, theta + roll.curve * Math.cos(i), roll.length * (i + 1) / roll.elbows, 0)
    const here = sink(far, roll.lip + lift * (i + 1) / roll.elbows)
    const end = sink(point(here, theta + (i % parity ? 1 : -1), roll.reach, 0), roll.lip + roll.curve + lift * (i + 1) / roll.elbows)
    limb(wood, [fork(here, stem.head), fork(end, stem.head * half)], ink.burnt, true)
    fallen.push(here)
  }
  limb(wood, fallen.map((p, i) => fork(p, roll.diameter * (1 - half * i / roll.elbows))), ink.silver, true)
  // One flexible switch stays attached. During the pull the end follows
  // the same left palm that carries the farm tools and tows Goldfinch.
  const { wand } = b
  const joint = fallen[roll.elbows]
  const atRest = point(joint, theta, wand.span, wand.tall)
  const hold = Math.max(0, Math.min(1, (Math.min(phase, 1 - phase) - wand.take * half) / wand.take))
  const palm = grip && hold > 0 ? blendColor(atRest, grip, hold) : atRest
  const reach = blendColor(joint, palm, half)
  const bend = point(reach, theta - half, wand.tail, wand.bend * (1 - hold * half))
  const tip = blendColor(bend, palm, 1 + wand.bend)
  limb(wood, [fork(joint, stem.head), fork(bend, stem.head * wand.taper), fork(tip, stem.head * half)], ink.core)
  return wood
}

function blade(leaves: MeshData, at: Vec3, angle: number, size: number, tint: Rgb) {
  const { herb } = b
  lobe(leaves, point(at, angle, size * half, 0), {
    span: [size * half, size * herb.point, size * herb.wedge],
    lift: size * (herb.tuck + leaf.droop * Math.sin(angle)),
    fold: size * herb.curl,
    vein: size * herb.vein,
    edges: b.cup.small,
    angle,
    tint,
  })
}

function bankSide(wood: MeshData, leaves: MeshData, record: FireRecord, seconds: number, side: number) {
  const bed = nook(record.site, side)
  const { flowers, bank: crowded } = cups(record, seconds, side)
  const n = crowded ? bank.group : bank.alone
  const head = base(bed.x, bed.z, flowers ? bank.high : bank.high * bank.young)
  const colour = side ? ink.pink : ink.honey
  const turn = bed.angle + (side ? 0 : Math.PI)
  for (let i = 0; i < n; i++) {
    const a = turn + i * stem.turn
    const origin = sink(point(head, a, i ? bank.scatter * (1 + bank.knee * Math.sin(a)) : 0, 0), 0)
    const h = (head[1] - groundHeight(bed)) * ((flowers ? bank.rise : bank.young) + bank.knee * Math.cos(a))
    const knee = point(origin, a + bank.knee, bank.bud * half, h * bank.knee)
    const tip = i ? point(origin, a, bank.push, h) : head
    limb(wood, [fork(origin, bank.width), fork(knee, bank.width), fork(tip, bank.width * bank.scale)], b.herb.stem)
    blade(leaves, knee, a + bank.knee, bank.push, ink.young)
    for (let j = 0; j < regain.leaves; j++) blade(leaves, origin, a + stem.turn * j, regain.lift, j % parity ? ink.bent : ink.young)
    blade(leaves, blendColor(knee, tip, regain.dim), a + stem.turn, bank.push * regain.dim, ink.light)
    blossom(leaves, tip, colour, a, flowers, i === 0)
  }
  return head
}

const across = [0, 1]

export function springWood(id: FireSiteId, seconds: number, record?: FireRecord) {
  const wood = emptyMesh(), leaves = emptyMesh()
  const at = fireSite(id)
  const index = starterFireSites.indexOf(at)
  const angle = seededRandom(b.seed + index)() * tau
  const age = record ? cups(record, seconds, 0).age : -1
  const root = base(at.x, at.z, 0)
  bole(wood, leaves, root, b.tall[index], angle, age)
  const nectar: Vec3[] = []
  if (record && age > 0) {
    const { angle } = nook(record.site, 1)
    windfall(wood, leaves, root, angle, age)
    for (const side of across) {
      const flower = bankSide(wood, leaves, record, seconds, side)
      if (cups(record, seconds, side).flowers) nectar.push(flower)
    }
  }
  return { wood, leaves, nectar }
}
