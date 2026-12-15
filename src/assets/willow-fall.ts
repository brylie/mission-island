import { seededRandom } from '../seeded-random.ts'
import { willowFall as w } from './geometry/willow-fall.ts'
import { sitePropGeometry } from './geometry/site-props.ts'
import { components } from './surface-maps.ts'
import { add, addPad, addTube, emptyMesh, normalize, scale, type MeshData, type Rgb, type Vec3 } from './trees/tree-mesh.ts'
import { blendColor, shade } from './trees/tree-kit.ts'

const tau = Math.PI + Math.PI
const half = 0.5
const fullByte = 255
const xyz = 3
const { trunk, branch } = sitePropGeometry.log
const [, centre] = trunk.center
const [narrow, wide, length] = trunk.size
const radius = wide * half
const taper = half * (1 - narrow / wide)
const pale = 0.26, late = 0.68, deep = 0.36, soft = 0.78
const groove = 0.32, chalk = 0.29
const quarter = half * half
const splitRows = 2

function vertex(mesh: MeshData, at: Vec3, normal: Vec3, color: Rgb) {
  mesh.positions.push(...at)
  mesh.normals.push(...normal)
  mesh.colors.push(...color, 1)
  mesh.uvs.push(at[0], at[1])
  return mesh.positions.length / xyz - 1
}

function join(mesh: MeshData, a: number, b: number, c: number, d: number) {
  mesh.indices.push(a, b, c, c, b, d)
}

type Arc = { point: Vec3, normal: Vec3, bark: Rgb }
function ring(mesh: MeshData, stations: Arc[], previous: number[], direction: number) {
  const rim = stations.map(({ point, normal, bark }) => vertex(mesh, point, normal, bark))
  for (let i = 0; i < previous.length; i++) {
    const j = (i + direction + rim.length) % rim.length
    join(mesh, previous[i], rim[i], previous[j], rim[j])
  }
  return rim
}

function core(x: number): Vec3 {
  const t = x / length + half
  return [x, centre - w.sag * Math.sin(t * tau), Math.sin(w.twistAlong * t) * w.drift]
}

function section(x: number, angle: number, scaleBy: number) {
  const r = radius * scaleBy
  const side = Math.sin(angle), up = Math.cos(angle)
  const t = x / length + half
  return add(core(x), [0, r * up, r * side * (1 - taper * t)])
}

function cambium(mesh: MeshData, rim: Arc[], face: number) {
  const end = core(half * face * length)
  const normal: Vec3 = [face, 0, 0]
  let previous = ring(mesh, rim.map(({ point }) => ({ point, normal, bark: shade(w.heart, late) })), [], face)
  const cracks = new Set<number>(w.crackLines)
  for (const [radius, band] of w.grain) {
    const grain = rim.map(({ point }, i) => {
      const streak = band + (1 - radius) * w.wear * Math.sin(i)
      const crack = cracks.has(i) && radius * (1 + Math.cos(i) * deep) > groove
      const color = blendColor(w.heart, w.cambium, streak)
      const drift = w.scallop * radius * Math.sin(tau * radius)
      const centre = add(end, [-face * w.heartDip, drift, drift * half])
      const at = add(scale(point, radius), scale(centre, 1 - radius))
      return { point: at, normal, bark: crack ? shade(color, deep) : color }
    })
    previous = ring(mesh, grain, previous, face)
  }
  const knot = vertex(mesh, add(end, [-face * w.heartDip, 0, 0]), normal, shade(w.heart, deep))
  for (let i = 0; i < rim.length; i++) mesh.indices.push(previous[i], knot, previous[(i + rim.length + face) % rim.length])
}

function bark(mesh: MeshData, tint: Rgb, random: () => number) {
  const ribs = Array.from({ length: w.sides }, () => ({
    old: random(),
    split: random(),
    end: random(),
    start: random(),
    flake: random(),
  }))
  const age = random() * tau
  let previous: number[] = []
  for (let row = 0; row <= w.hoops; row++) {
    const t = row / w.hoops
    const turn = Math.min(row, w.hoops - splitRows) / w.hoops
    const ripple = w.furrow * Math.min(1, (w.hoops - row) * quarter)
    const base = length * (t - half)
    const rim = ribs.map(({ old, split, end, start, flake }, i) => {
      // Only the last two courses break into teeth. Scale offsets down moving in
      // from either end to keep the hoops ordered even at the deepest notch.
      const chip = w.splinter * (1 - end * end) * Math.max(0, 1 - (w.hoops - row) * half)
      const heel = w.scallop * (1 - start) * Math.max(0, 1 - row * half)
      const x = base + heel - chip
      const angle = tau * i / w.sides + w.twist * Math.sin(age + w.twistAlong * turn) + ripple * (random() - half)
      const splitDepth = split * split
      const stripe = 1 - w.fissure * splitDepth + ripple * (random() - half)
      const point = section(x, angle, stripe)
      const up = Math.cos(angle)
      const grooveAngle = angle + (flake - half) * groove
      const surface = normalize([w.furrow, Math.cos(grooveAngle), Math.sin(grooveAngle)])
      const grey = blendColor(tint, w.bleached, old * chalk)
      const softwood = blendColor(grey, w.moss.moss, Math.max(0, up * Math.sin(age + tau * t + angle)) * late)
      const relief = soft + pale * up - groove * splitDepth + pale * (random() - half)
      return { point, normal: surface, bark: shade(softwood, relief) }
    })
    previous = ring(mesh, rim, previous, 1)
    if (!row || row === w.hoops) cambium(mesh, rim, row ? 1 : -1)
  }
}

function brokenLimb(mesh: MeshData, tint: Rgb, random: () => number) {
  const [tip, base, span] = branch.size
  const axis = normalize([-Math.sin(branch.tilt), Math.cos(branch.tilt), Math.sin(branch.rake)])
  const start = add(branch.center, scale(axis, -span * half))
  const elbow = add(branch.center, [-w.branch.bend, 0, 0])
  const end = add(branch.center, scale(axis, span * half))
  const chips = Array.from({ length: w.branch.sides }, () => w.branch.break * (random() - 1))
  const rough = chips.map(() => w.branch.ridge * (random() - half))
  const stub = [{ point: start, radius: base * soft }, { point: elbow, radius: base * half }, { point: add(end, scale(axis, -w.branch.fork)), radius: tip * late }, { point: end, radius: tip * half }]
  addTube(mesh, stub, { sides: w.branch.sides, roughness: (_, i) => rough[i], color: (row, _, i) => shade(tint, soft + rough[i] * tau * half + row * w.branch.lip * quarter), cap: { rise: (i) => chips[i] ?? -w.branch.lip, color: w.bleached } })
}

// A shelf is a shallow fan. Close the underside with a pale rim visible from below.
function shelf(mesh: MeshData, x: number, y: number, face: number, size: number) {
  const f = w.shelf
  const under = (y - centre) / radius
  const angle = face * Math.acos(under)
  const root = add(section(x, angle, 1), [0, 0, -face * f.recess])
  const layers = [
    { t: quarter, lift: -f.lip, paint: f.hymenium },
    { t: 1, lift: -f.lip, paint: f.margin },
    { t: 1, lift: 0, paint: f.margin },
    { t: soft, lift: f.lip, paint: f.top },
    { t: late, lift: f.lip, paint: f.hymenium },
    { t: half, lift: f.cap * half, paint: f.top },
    { t: quarter, lift: f.cap, paint: shade(f.top, late) },
  ]
  let last: number[] = []
  for (const [row, { t, lift, paint }] of layers.entries()) {
    const points = Array.from({ length: f.ribs }, (_, i) => {
      const theta = Math.PI * (i / (f.ribs - 1) - half)
      const along = Math.sin(theta)
      const shape = Math.cos(theta) * (1 + w.scallop * Math.sin(theta * tau))
      const h = lift + t * (f.skew * along - f.droop * shape)
      const normal = normalize([along * f.skew, row <= 1 ? -1 : 1, shape * face * f.droop])
      const point = add(root, scale([t * along, h, face * t * shape * f.depth], size))
      return vertex(mesh, point, normal, paint)
    })
    for (let i = 1; i < last.length; i++) {
      const a = face > 0 ? i - 1 : i, b = face > 0 ? i : i - 1
      join(mesh, last[a], points[a], last[b], points[b])
    }
    last = points
  }
}

function lichen(mesh: MeshData, random: () => number) {
  const m = w.moss
  for (let i = 0; i < m.count; i++) {
    const [x, t] = m.centres[i % m.centres.length]
    const angle = t + m.sideSpread * (random() - half)
    const point = section(x + (random() - half) * m.spread * Math.PI, angle, 1 - w.fissure)
    const width = m.spread * (m.tip + random())
    const tint = blendColor(m.moss, m.bright, random())
    addPad(mesh, { center: point, radius: [width, m.height * (1 + random()), m.scale * (m.tip + random())], segments: m.segments, rings: m.rings, flatten: 0, jitter: () => 0, color: (h) => shade(tint, soft + pale * h) })
  }
}

export function fallenWillow(color: string, x: number, z: number) {
  const mesh = emptyMesh()
  const random = seededRandom(Math.round(x * w.seedX + z * w.seedZ))
  const [r, g, b] = components(color)
  const tint: Rgb = scale([r, g, b], 1 / fullByte)
  bark(mesh, tint, random)
  brokenLimb(mesh, tint, random)
  for (const [x, y, face, size] of w.shelf.signs)shelf(mesh, x, y, face, size)
  lichen(mesh, random)
  return mesh
}
