import { seededRandom } from '../seeded-random.ts'
import { hollowMeadow as h } from './geometry/hollow-meadow.ts'
import { add, addTube, emptyMesh, normalize, scale, type MeshData, type Rgb, type Vec3 } from './trees/tree-mesh.ts'
import { blendColor } from './trees/tree-kit.ts'

const tau = Math.PI + Math.PI
const half = 0.5
const across = [-1, 0, 1]
const xyz = 3
const { clover: c, grass: g } = h
const undersideLight = 0.81
const tiltUp = 0.38
const bladeLight = 0.86
const taper = 0.07
const curlAngle = 0.46
const capPoint = 0.34
const sway = 0.12
const halfGrown = 0.72
const upperBud = 0.45
const lowerBud = -0.75
const outward = (a: number, along: number, lift: number, side = 0): Vec3 => [
  Math.cos(a) * along - Math.sin(a) * side,
  lift,
  Math.sin(a) * along + Math.cos(a) * side,
]

// A folded leaf is two strips sharing a vein. Give the reverse a dimmer transmitted colour,
// keeping the vein visible from the ground without turning off culling on shared paint.
function leaf(mesh: MeshData, rows: number, point: (row: number, side: number) => [Vec3, Vec3, Rgb]) {
  for (const front of [true, false]) {
    const start = mesh.positions.length / xyz
    for (let i = 0; i < rows; i++) {
      for (const side of across) {
        const [position, normal, pigment] = point(i, side)
        mesh.positions.push(...position)
        mesh.normals.push(...(front ? normal : normalize([-normal[0], tiltUp, -normal[2]])))
        mesh.colors.push(...(front ? pigment : scale(pigment, undersideLight)), 1)
        mesh.uvs.push((side + 1) * half, i / (rows - 1))
        if (side === 1 || i === rows - 1) continue
        const base = start + i * across.length + side + 1
        const end = base + across.length
        if (front) mesh.indices.push(base, end, base + 1, base + 1, end, end + 1)
        else mesh.indices.push(base, base + 1, end, base + 1, end + 1, end)
      }
    }
  }
}

function grassShoot(mesh: MeshData, base: Vec3, angle: number, index: number, random: () => number) {
  const height = g.height + g.extra * random()
  for (let j = 0; j < g.leaves; j++) {
    const a = angle + j * h.angle
    const fan = j / g.leaves
    const reach = height * (1 - g.fan * fan)
    const sun = random() < g.straw * fan ? g.dry : g.sun
    const mid = blendColor(g.blade, sun, random() * half)
    const width = g.halfWidth * (halfGrown + random() * half)
    leaf(mesh, g.rows, (i, side) => {
      const t = i / (g.rows - 1)
      const curve = g.bend * t * t + g.rake * t
      const length = curve * (tiltUp + fan) * height
      const w = width * (1 - (1 - taper) * t * t)
      const lift = reach * (t - t * t * t * g.curl * fan) + w * Math.abs(side) * g.midrib
      const norm = normalize(outward(a, -1 + fan * t, tiltUp + curve, -side * curlAngle))
      const color = blendColor(blendColor(g.root, mid, Math.min(1, t + t)), sun, t * t)
      return [add(base, outward(a, length, lift, side * w)), norm, scale(color, side < 0 ? bladeLight : 1)]
    })
  }
  if (index >= g.seedHeads) return
  const head = add(base, outward(angle, g.lean, height + g.bloomHeight - g.panicle))
  const tip = outward(angle, g.lean, g.panicle)
  addTube(mesh, [{ point: base, radius: g.stalk }, { point: head, radius: g.stalk * halfGrown }, { point: add(head, tip), radius: g.stalk * capPoint }], { sides: h.stemSides, color: (i) => i ? g.dry : g.blade })
  for (let j = 0; j < g.grains; j++) {
    const root = add(head, scale(tip, j / g.grains))
    const grain = outward(angle + h.angle * j, g.lean * (1 - halfGrown * j / g.grains), g.lean)
    addTube(mesh, [{ point: root, radius: g.awn * capPoint }, { point: add(root, scale(grain, half)), radius: g.awn }, { point: add(root, grain), radius: g.awn * taper }], { sides: h.stemSides, color: (i) => i ? g.bloom : g.dry })
  }
}

function blossom(mesh: MeshData, node: Vec3, angle: number) {
  const f = c.floret
  for (let j = 0; j < f.count; j++) {
    const up = lowerBud + (1 - lowerBud) * j / f.count
    const spoke = outward(angle + h.angle * j, Math.sqrt(1 - up * up) * f.radius, up * f.radius)
    const start = node
    const shoulder = add(node, spoke)
    const end = add(shoulder, add(scale(spoke, tiltUp), [0, f.radius * upperBud * half, 0]))
    addTube(mesh, [{ point: start, radius: f.tube * half }, { point: shoulder, radius: f.tube }, { point: end, radius: f.tube * halfGrown }], { sides: f.sides, color: (i) => i ? blendColor(f.blush, f.cream, Math.min(1, upperBud + up * half + i * sway)) : f.base, cap: { rise: () => capPoint, color: f.cream } })
  }
}

function cloverShoot(mesh: MeshData, base: Vec3, angle: number, index: number, random: () => number) {
  const height = c.height + random() * c.growth
  const bloom = (index * c.floret.shoots) % c.shoots < c.floret.shoots
  let node = add(base, outward(angle, c.reach * random(), height + (bloom ? c.floret.height : 0)))
  const drift = c.drift * random() * half
  const path = (t: number) => ({
    point: add(add(scale(base, 1 - t), scale(node, t)), outward(angle, -drift * Math.sin(t * Math.PI), 0)),
    radius: c.pipe,
  })
  const pipe = { sides: h.stemSides, color: (i: number) => i ? c.crown : c.base }
  const stem = [path(0), path(half * half), path(half), path(1 - half * half), path(1)]
  addTube(mesh, stem, pipe)
  if (bloom) {
    blossom(mesh, node, angle)
    const elbow = stem[1]
    node = add(elbow.point, outward(angle, -c.reach, c.height))
    addTube(mesh, [elbow, { point: node, radius: c.pipe }], pipe)
  }
  const pigment = blendColor(c.leaf, c.light, random())
  const width = c.spread * (halfGrown + random() * half)
  for (let j = 0; j < c.leafCount; j++) {
    const a = angle + tau * j / c.leafCount
    const tilt = c.rake * (random() - tiltUp)
    leaf(mesh, c.profile.length, (i, side) => {
      const [t, edge, across, v] = c.profile[i]
      const along = side ? edge : t
      const lift = c.raised * Math.sin(t * Math.PI) + tilt * t * width + (side ? c.curl * across : 0)
      const norm = normalize(outward(a, (t - half) * c.tilt - tilt, 1, -side * c.tilt))
      const color = blendColor(pigment, c.arrow, v)
      return [add(node, outward(a, width * along, lift, width * side * across)), norm, scale(color, side ? 1 : bladeLight)]
    })
  }
}

export function meadowPatch(grass: boolean, seed: number, heightAt: (x: number, z: number) => number) {
  const random = seededRandom(seed + h.salt)
  const data = emptyMesh()
  const stems: { base: Vec3, end: number }[] = []
  const count = grass ? g.shoots : c.shoots
  const grow = grass ? grassShoot : cloverShoot
  const twist = random() * tau + seed * h.angle
  for (let i = 0; i < count; i++) {
    const angle = twist + h.angle * i + h.stagger * random()
    const spread = h.radius * Math.sqrt((i + random()) / count)
    const x = Math.cos(angle) * spread, z = Math.sin(angle) * spread
    const base: Vec3 = [x, heightAt(x, z) - h.depth, z]
    grow(data, base, angle, i, random)
    stems.push({ base, end: data.positions.length })
  }
  return { data, stems }
}

// Scale the green parts around the individual roots, even across a steep bank.
export function grazePatch(patch: ReturnType<typeof meadowPatch>, growth: number, out: Float32Array) {
  let index = 0
  for (const { base, end } of patch.stems) {
    for (; index < end; index++) {
      const root = base[index % xyz]
      out[index] = root + (patch.data.positions[index] - root) * growth
    }
  }
}
