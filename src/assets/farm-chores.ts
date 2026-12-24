import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { TransformNode as Node } from '@babylonjs/core/Meshes/transformNode'
import { slateLines } from '../farm-day'
import { coats, jobFor, jobOpen, oddJobs, waitsForSun, type FarmWeek, type OddJob, type PaintJob, type YardJob } from '../farm-week'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { quarterTurnRadians } from '../math/angles'
import { groundHeight } from '../terrain'
import { distance, type Point } from '../world'
import { farmyard, oddJobSpots } from '../worlds/starter/layout/sites'
import { farmBoard } from './farm'
import { painted } from './farm-produce'
import { buildTreeTemplate } from './trees/tree-template'
import { choreLook as look, slateLook as s } from './geometry/farm-chores'

const coarse = 3
const middle = 0.5
type Draw = (m: MeshFactory, part: TransformNode, spot: number) => void

function litter(m: MeshFactory, part: TransformNode, seed: number, count: number, w: number, d: number, y: number) {
  const roll = seededRandom(seed)
  const { size, lift, hues } = look.leaves
  for (let i = 0; i < count; i++) {
    const leaf = m.sphere((roll() + roll() - 1) * w, y + lift * roll(), (roll() + roll() - 1) * d, ...size, hues[i % hues.length], part, true, coarse)
    leaf.rotation.set(roll(), Math.PI * roll(), roll())
  }
}

function weeds(m: MeshFactory, part: TransformNode, spot: number) {
  const w = look.weeds
  const roll = seededRandom(w.seed + spot)
  for (let i = 0; i < w.count; i++) {
    const x = (roll() + roll() - 1) * w.radius, z = (roll() + roll() - 1) * w.radius
    for (let blade = 0; blade < w.blades; blade++) {
      const leaf = m.box(x, w.y, z, ...w.blade, w.hues[blade % w.hues.length], part)
      leaf.rotation.set((roll() - roll()) * w.lean, Math.PI * roll(), (roll() - roll()) * w.lean)
    }
    if (i % coats.length) m.sphere(x, w.top, z, ...w.flower, w.yellow, part, true, coarse)
  }
}

function treeStake(m: MeshFactory, part: TransformNode, straight: boolean) {
  const t = look.stakes
  m.box(straight ? t.stakeX : t.leanX, t.stakeY, 0, ...t.stake, t.wood, part).rotation.z = straight ? 0 : t.lean
  if (straight) m.box(t.tieX, t.tieY, 0, ...t.tie, t.strap, part)
  else m.box(t.slackX, t.slackY, 0, ...t.slack, t.strap, part).rotation.z = t.slackTilt
}

// A flat strip with an uneven edge that narrows at both ends. Rounded shapes
// shade dark at the rim here and read as tyres lying in the lane.
function wetStrip(m: MeshFactory, part: TransformNode, roll: () => number, at: { x: number, y: number, z: number, width: number, length: number }, hue: string) {
  const { steps, uneven } = look.ruts
  const positions: number[] = [], indices: number[] = [], uvs: number[] = []
  for (let i = 0; i <= steps; i++) {
    const along = i / steps, reach = at.width * middle * Math.sqrt(Math.sin(Math.PI * along))
    const z = at.z + (along - middle) * at.length
    positions.push(at.x - reach * (1 - uneven * roll()), at.y, z, at.x + reach * (1 - uneven * roll()), at.y, z)
    uvs.push(0, along, 1, along)
    if (i === steps) break
    const left = i + i, right = left + 1
    const nextLeft = right + 1, nextRight = nextLeft + 1
    indices.push(left, right, nextLeft, right, nextRight, nextLeft)
  }
  m.surface('Wet strip', positions, indices, hue, part, uvs)
}

function ruts(m: MeshFactory, part: TransformNode, spot: number, filled: boolean) {
  const r = look.ruts
  const roll = seededRandom(r.seed + spot)
  for (const x of r.tracks) {
    if (!filled) {
      wetStrip(m, part, roll, { x, y: r.mudY, z: 0, ...r.mud }, r.mudHue)
      for (const z of r.pools) wetStrip(m, part, roll, { x, y: r.poolY, z, ...r.pool }, r.water)
      continue
    }
    m.sphere(x, r.fillY, 0, ...r.fill, r.stone, part)
    for (let i = 0; i < r.chips; i++)
      m.box(x + (roll() - roll()) * r.side, r.chipY, (roll() - roll()) * r.spread, ...r.chip, r.chipHues[i % r.chipHues.length], part).rotation.y = Math.PI * roll()
  }
}

function slab(m: MeshFactory, part: TransformNode, level: boolean) {
  const b = look.slab
  m.box(0, b.holeY, 0, ...b.hole, level ? b.joint : b.sand, part)
  const stone = m.box(0, level ? b.y : b.raised, 0, ...b.size, b.stone, part)
  if (level) return
  stone.rotation.z = b.tilt
  m.box(b.chockX, b.chockY, 0, ...b.chock, b.sand, part)
}

function looseRail(m: MeshFactory, part: TransformNode, fixed: boolean) {
  const r = look.rail
  const plank = m.box(fixed ? r.x : r.looseX, fixed ? r.y : r.looseY, 0, ...r.plank, fixed ? r.fresh : r.worn, part)
  if (!fixed) plank.rotation.x = r.loose
  else for (const z of r.pegs) m.box(r.pegX, r.y, z, ...r.peg, r.worn, part)
}

function channel(m: MeshFactory, part: TransformNode) {
  const d = look.ditch
  m.sphere(0, d.bedY, 0, ...d.channel, d.hue, part)
  m.sphere(0, d.bedY, 0, ...d.stream, d.water, part)
}

function ditch(m: MeshFactory, part: TransformNode, spot: number) {
  const d = look.ditch
  channel(m, part)
  m.sphere(0, d.y, 0, ...d.silt, d.hue, part)
  m.sphere(d.poolX, d.poolY, 0, ...d.pool, d.water, part)
  litter(m, part, d.seed + spot, d.leaves, d.spread, d.depth, d.leafY)
}

const before: Partial<Record<OddJob, Draw>> = {
  rail: (m, part) => looseRail(m, part, false),
  ruts: (m, part, spot) => ruts(m, part, spot, false),
  stakes: (m, part) => treeStake(m, part, false),
  slab: (m, part) => slab(m, part, false),
  court: (m, part, spot) => litter(m, part, look.leaves.seed + spot, look.leaves.count, look.leaves.radius, look.leaves.radius, look.leaves.y),
  weeds,
  ditch,
}
const after: Partial<Record<OddJob, Draw>> = {
  rail: (m, part) => looseRail(m, part, true),
  ruts: (m, part, spot) => ruts(m, part, spot, true),
  stakes: (m, part) => treeStake(m, part, true),
  slab: (m, part) => slab(m, part, true),
  ditch: channel,
}

// Bare wood or a coat of paint, wrapped over the timber already there.
function coat(m: MeshFactory, part: TransformNode, id: PaintJob, spot: number, colour: string) {
  const p = look.paint
  if (id === 'posts') return void m.box(0, p.postY, 0, ...p.post, colour, part)
  for (const y of p.bands) m.box(0, y, 0, p.lengths[id][spot], ...p.board, colour, part)
  if (id === 'gate') part.rotation.y = quarterTurnRadians
}

function marker(m: MeshFactory, part: TransformNode, id: OddJob) {
  const f = look.flag, p = look.paint
  const lane = f.laneSide.includes(id)
  const x = lane ? -f.x : f.x
  m.cylinder(x, f.poleY, f.z, ...f.pole, look.stakes.wood, part)
  if (jobFor(id).trade !== 'paint') return
  const potX = lane ? -p.potX : p.potX
  m.cylinder(potX, p.potY, p.potZ, ...p.pot, p.tin, part)
  m.cylinder(potX, p.lidY, p.potZ, ...p.lid, p.trim, part)
}

function paintwork(week: FarmWeek, id: PaintJob, spot: number, job?: YardJob) {
  const working = job && jobOpen(job)
  const colour = working ? (job.done[spot] ? week.tin : undefined) : week.coats[id]
  if (colour !== undefined) return look.paint.colours[colour]
  return working ? look.paint.bare : undefined
}

// Which model a spot shows. Saplings, stepping stones and the open ditch
// stay put all year. A coat of paint lasts until the next one. The rest appears for its job.
function appearance(week: FarmWeek, id: OddJob, spot: number) {
  const job = week.slate.find((entry) => entry.id === id)
  if (id === 'gate' || id === 'posts' || id === 'boards') return paintwork(week, id, spot, job)
  if (!job) return id === 'stakes' || id === 'slab' || id === 'ditch' ? 'after' : undefined
  return job.done[spot] ? 'after' : 'before'
}

// One spot in one state: a flag, before, after, or the colour of its paint.
export function drawChore(m: MeshFactory, root: TransformNode, id: OddJob, spot: number, state: string) {
  if (state === 'flag') marker(m, root, id)
  else if (state === 'before') before[id]?.(m, root, spot)
  else if (state === 'after') after[id]?.(m, root, spot)
  else coat(m, root, id as PaintJob, spot, state)
}

// Parts with their own light or leaves. Batching keeps only a plain
// colour, so these join a spot after its timber is merged.
export function finishChore(m: MeshFactory, part: TransformNode, id: OddJob, spot: number, state: string) {
  if (id === 'stakes' && state !== 'flag') buildTreeTemplate(m, { species: 'birch-sapling', age: 'mature', exposure: 'sheltered', seed: spot, tier: 'near' }, part)
  if (state !== 'flag') return
  const f = look.flag
  const cloth = m.paint(f.colour, true)
  if (f.laneSide.includes(id)) m.box(-f.x, f.clothY, f.z + f.clothX, ...f.cloth, cloth, part).rotation.y = quarterTurnRadians
  else m.box(f.x + f.clothX, f.clothY, f.z, ...f.cloth, cloth, part)
}

export function farmChores(m: MeshFactory) {
  const parts = new Map<string, TransformNode>()
  const spots = oddJobs.flatMap(({ id }) => oddJobSpots[id].map((at: Point, spot) => ({ id, at, spot })))
  const shown = new Map<string, TransformNode>()

  function model(id: OddJob, spot: number, at: Point, state: string) {
    const key = id + spot + state
    const built = parts.get(key)
    if (built) return built
    const part = painted(m, 'Farm job · ' + key, (root) => void drawChore(m, root, id, spot, state))
    finishChore(m, part, id, spot, state)
    part.position.set(at.x, groundHeight(at), at.z)
    parts.set(key, part)
    return part
  }
  function swap(key: string, next?: TransformNode) {
    const last = shown.get(key)
    if (last === next) return
    last?.setEnabled(false)
    next?.setEnabled(true)
    if (next) shown.set(key, next)
    else shown.delete(key)
  }

  return (week: FarmWeek, camera: Point) => {
    for (const { id, at, spot } of spots) {
      const near = distance(camera, at) < look.reach
      const kind = near ? appearance(week, id, spot) : undefined
      swap(id + spot, kind && model(id, spot, at, kind))
      const open = near && week.slate.some((job) => job.id === id && !job.done[spot] && !waitsForSun(job, week.day))
      swap('flag' + id + spot, open ? model(id, spot, at, 'flag') : undefined)
    }
  }
}

// Chalked fresh each dawn: one line for each job and one for the market.
export function yardSlate(m: MeshFactory, parent: TransformNode) {
  const root = new Node('Yard slate', m.scene)
  const at = farmyard.slate
  root.position.set(at.x, groundHeight(at), at.z)
  root.parent = parent
  painted(m, 'Slate frame', (part) => {
    for (const x of s.posts) m.box(x, s.postY, 0, ...s.post, s.timber, part)
    m.box(0, s.backY, 0, ...s.back, s.face, part)
    for (const y of s.rims) m.box(0, y, 0, ...s.rim, s.timber, part)
    m.box(0, s.ledgeY, s.ledgeZ, ...s.ledge, s.timber, part)
    for (const [x, hue] of s.chalks) m.box(x, s.chalkY, s.ledgeZ, ...s.chalk, hue, part)
  }, root)
  farmBoard(m, root, 'TODAY ON THE FARM', s.title, s.green).position.set(0, s.titleY, s.z)
  const signs = new Map<string, TransformNode>()
  let shown: TransformNode[] = []
  return (week: FarmWeek) => {
    const text = slateLines(week, s.lines.length)
    const next = text.map((line, i) => {
      const last = i === text.length - 1
      let sign = signs.get(line)
      if (!sign) {
        sign = farmBoard(m, root, line, s.line, last ? s.gold : s.face)
        signs.set(line, sign)
      }
      sign.position.set(0, s.lines[last ? s.lines.length - 1 : i], s.z)
      return sign
    })
    for (const sign of shown) if (!next.includes(sign)) sign.setEnabled(false)
    for (const sign of next) sign.setEnabled(true)
    shown = next
  }
}
