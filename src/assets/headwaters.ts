import { pulledBranch } from './pickup-winch'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Snapshot } from '../protocol'
import { succession } from '../green-life'
import type { MeshFactory } from '../island-meshes'
import { smoothstep } from '../math/smoothstep'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import { distance, type Point } from '../world'
import { dropRimRise } from './culvert-plan'
import { facetBatch, type Corner } from './stone-facets'
import { assembly } from './garden-room'
import { culvertModel } from './geometry/culverts'
import { headwaters as bend, roadside as s } from './geometry/headwaters'

const half = 0.5
const double = 2
const fullTurn = Math.PI * double
const rim = dropRimRise + culvertModel.pipe.proudM
type Kit = { m: MeshFactory, root: TransformNode }
type End = readonly [number, number, number]

function leaves({ m, root }: Kit, centre: End, patch: typeof s.spray | typeof s.litter, random: () => number) {
  const batch = facetBatch()
  const [x, y, z] = centre
  for (let i = 0; i < patch.count; i++) {
    const yaw = random() * fullTurn
    const radius = Math.sqrt(random())
    const r = patch.radius * radius
    const tint = Color3.FromHexString(s.leaves[Math.floor(random() * s.leaves.length)])
    const bright: Corner = [tint.r, tint.g, tint.b]
    const dim: Corner = [tint.r * s.shade, tint.g * s.shade, tint.b * s.shade]
    const height = y + random() * patch.depth * (1 - radius * half)
    const size = s.scale[0] + random() * s.scale[1]
    const pitch = (random() - half) * patch.turn
    const a = yaw + random() * fullTurn
    const profile = s.blade.map(([along, w, mid, curl]) => {
      const at = (u: number, up: number): Corner => [
        x + r * Math.sin(yaw) + size * (u * Math.cos(a) + along * Math.sin(a)),
        height + size * (mid + up + pitch * along),
        z + r * Math.cos(yaw) + size * (along * Math.cos(a) - u * Math.sin(a)),
      ]
      return { left: at(-w, curl), vein: at(-s.spine, 0), rib: at(s.spine, 0), right: at(w, curl) }
    })
    for (let j = 1; j < profile.length; j++) {
      const from = profile[j - 1], to = profile[j]
      batch.face([from.left, from.vein, to.vein, to.left], dim)
      batch.face([from.vein, from.rib, to.rib, to.vein], s.vein)
      batch.face([from.rib, from.right, to.right, to.rib], bright)
    }
  }
  batch.mesh(m, 'Folded alder leaves', m.paint('#ffffff'), root)
}

function fallen({ m, root }: Kit) {
  const random = seededRandom(s.seed)
  for (const [i, [a, b, base, tip]] of s.limbs.entries()) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const len = Math.hypot(dx, dy, dz)
    const limb = m.cylinder(a[0] + dx * half, a[1] + dy * half, a[2] + dz * half, tip * double, base * double, len, s.sides, s.bark[i % s.bark.length], root)
    limb.rotation.set(Math.atan2(Math.hypot(dx, dz), dy), Math.atan2(dx, dz), 0)
    if (i === 0) {
      for (const [width, tone, step] of [[base, s.growth, 0], [base - s.scar, s.pith, s.scar * half]] as const) {
        const end = m.cylinder(a[0] - dx * step, a[1] - dy * step, a[2] - dz * step, width * double, width * double, s.scar, s.sides, tone, root)
        end.rotation.copyFrom(limb.rotation)
      }
    }
  }
  for (const spray of s.sprays) leaves({ m, root }, spray, s.spray, random)
}

// The stone basin itself belongs to the road generator. Fit ironwork and
// one cast-in memory to its rim. The leaf mat hides the prints at first.
function casting({ m, root }: Kit) {
  const { rail, kerb, paw } = s
  for (let i = 0; i < rail.count; i++) {
    const x = (i - (rail.count - 1) * half) * rail.pitch
    m.box(x, rim + rail.h * half, 0, rail.w, rail.h, rail.span, rail.iron, root)
  }
  m.box(0, rim, kerb.at, kerb.w, kerb.h, kerb.d, kerb.stone, root)
  const y = rim + kerb.h * half
  for (const [x, k] of s.prints) {
    const dot = (u: number, v: number, w: number) => m.cylinder(x + u * k, y, kerb.at + v * k, w * k, w * k, paw.depth, s.sides, paw.shade, root)
    dot(0, -paw.offset, paw.pad)
    for (const [u, v] of paw.toes) dot(u, v, paw.toe)
  }
}

interface Position extends Point { yaw: number }

// Only play the lift for a change witnessed here. Returning, joining late
// and scrubbing the Workbench clock place the two pieces directly.
function lift(root: TransformNode, start: Position, finish: Position, duration: number, extra = 0) {
  const from = groundHeight(start) + extra, to = groundHeight(finish)
  let movedAt: number | undefined
  let before: boolean | undefined
  return (done: boolean, time: number, arrival: boolean) => {
    if (arrival || !done) movedAt = undefined
    else if (before === false) movedAt = time
    before = done
    const t = movedAt === undefined ? Number(done) : smoothstep((time - movedAt) / duration)
    if (t === 1) movedAt = undefined
    const mix = (a: number, b: number) => a + (b - a) * t
    root.position.set(mix(start.x, finish.x), mix(from, to) + Math.sin(Math.PI * t) * bend.motion.rise, mix(start.z, finish.z))
    root.rotation.y = mix(start.yaw, finish.yaw)
  }
}

function makeBend(m: MeshFactory) {
  const iron = assembly(m, 'Two small tracks', (root) => casting({ m, root }))
  iron.position.set(bend.grate.x, groundHeight(bend.grate), bend.grate.z)
  iron.rotation.y = bend.grate.yaw
  const alder = assembly(m, 'Split alder', (root) => fallen({ m, root }))
  const mat = assembly(m, 'Leaves in the grate', (root) => leaves({ m, root }, [0, s.bedLift, 0], s.litter, seededRandom(s.seed)))
  const branch = lift(alder, bend.branch, bend.pile, bend.motion.turn)
  const grate = lift(mat, bend.grate, bend.bed, bend.motion.sift, rim + s.rail.h - s.bedLift)
  return { roots: [iron, alder, mat], alder, branch, grate }
}

export function headwatersBend(m: MeshFactory) {
  let model: ReturnType<typeof makeBend> | undefined
  let visible = false, pulling = false
  return (camera: Point, time: number, seconds: number, state?: Snapshot) => {
    if (distance(camera, bend.grate) > bend.range) {
      if (visible && model) for (const root of model.roots) root.setEnabled(false)
      visible = false
      return
    }
    model ??= makeBend(m)
    if (!visible) for (const root of model.roots) root.setEnabled(true)
    const verge = state?.greenLife?.verge
    const progress = state?.winch?.progress
    const { epoch } = succession(seconds)
    model.branch(verge?.branch === epoch, time, !visible || pulling)
    pulling = progress !== undefined
    if (progress !== undefined) {
      const { x, y, z, yaw } = pulledBranch(progress)
      model.alder.position.set(x, y, z)
      model.alder.rotation.y = yaw
    }
    model.grate(verge?.grate === epoch, time, !visible)
    visible = true
  }
}
