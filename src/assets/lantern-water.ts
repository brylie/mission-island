import { Vector4 } from '@babylonjs/core/Maths/math.vector'
import type { Mailboat } from '../penny-post'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { createStreamMaterial, streamShade } from '../stream-material'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import type { Point } from '../world'
import { walkLine } from '../lantern-water'
import { lanternWater as site } from './geometry/lantern-site'
import type { MeshFactory } from '../island-meshes'
import { trestle, escarpment, borderStones } from './mill-bank'
import { shoreStone } from './shore-stone'
import { assembly } from './garden-room'
import { millWorks as a } from './geometry/lantern-water'

const { deck, crossing, labyrinth } = site
const sides = [-1, 1]
const half = 0.5
const across = 2
const fullTurn = Math.PI * across
const ink = a.deck

// Sample only the expanded basin. The stone-lined outfall and the inlet
// interrupt the berm. The creek ribbon continues below this surface.
function pool(m: MeshFactory) {
  const { material, pose } = createStreamMaterial(m.scene, true)
  const { n, rings, radius } = a.pool
  const indices: number[] = [], points: number[] = [site.x, site.level, site.z]
  const shade = [0, 0, 0, 1]
  for (let ring = 1; ring <= rings; ring++) {
    for (let i = 0; i < n; i++) {
      const t = i * fullTurn / n, r = radius * ring / rings
      const x = Math.sin(t) * r, z = Math.cos(t) * r
      points.push(site.x + site.west * x * a.pool.rough, site.level, site.z + site.north * z)
      shade.push(x * half, -z * site.north * a.pool.rough, 0, 1)
      const row = 1 + (ring - 1) * n
      const here = row + i, next = row + (i + 1) % n
      if (ring === 1) indices.push(0, next, here)
      else indices.push(here - n, next, here, next, here - n, next - n)
    }
  }
  const water = m.surface('Lantern Water', points, indices, material)
  water.setVerticesData(streamShade.name, shade, false, streamShade.size)
  const cool = Color3.FromHexString(a.creek), wash = Color3.FromHexString(a.rain)
  const tint = Color3.Black()
  const keel = Vector4.Zero()
  material.setColor3('sheenColor', Color3.FromHexString(a.pool.sheen))
  return (time: number, light: number, rain: number, silt: number, boat?: Mailboat) => {
    if (boat && !boat.moored) keel.set(boat.x, boat.z, Math.sin(boat.heading), Math.min(1, boat.elapsed))
    else keel.setAll(0)
    material.setVector4('keel', keel)
    Color3.LerpToRef(cool, wash, silt, tint)
    material.setColor3('clearColor', tint)
    pose(time, light, rain)
  }
}

function boards(m: MeshFactory, root: TransformNode, span: typeof crossing | typeof deck) {
  const bridge = span === crossing
  const rotation = bridge ? Math.PI * half : 0
  const width = bridge ? span.d : span.w, length = bridge ? span.w : span.d
  const rand = seededRandom(a.way.seed)
  const plank = length / ink.count
  function at(u: number, v: number) {
    return bridge ? { x: span.x + v, z: span.z - u } : { x: span.x + u, z: span.z + v }
  }
  for (let i = 0; i < ink.count; i++) {
    const v = (i + half) * plank - length * half
    const { x, z } = at(0, v)
    const timber = m.paintSurface('wood', a.weathered[Math.floor(rand() * a.weathered.length)])
    m.box(x, span.y - ink.height * half, z, width + rand() * ink.jitter, ink.height, plank - ink.gap, timber, root).rotation.y = rotation
    for (const sign of sides) {
      const nail = at((width * half - ink.edge) * sign, v)
      m.box(nail.x, span.y, nail.z, ink.nails, ink.gap, ink.nails, a.zinc, root)
    }
  }
  if (!bridge) {
    // A pale end board reads by starlight. Keep the centre of the deck dark.
    const tip = at(0, length * half - ink.edge * half)
    m.box(tip.x, span.y, tip.z, width, ink.gap, ink.edge, a.stripe, root, false)
  }
  for (const sign of sides) {
    const shoulder = width * half - ink.edge
    const rib = at(shoulder * sign, 0)
    m.box(rib.x, span.y - ink.height - ink.bearer * half, rib.z, ink.bearer, ink.bearer, length, a.tar, root).rotation.y = rotation
    for (const stop of a.stops) {
      if (bridge) continue
      const post = at(sign * (width * half + ink.post * half), stop * (length * half - ink.offset))
      const top = span.y + (bridge ? ink.sole : ink.stilt), bottom = groundHeight(post) - ink.sole
      const y = (top + bottom) * half
      m.cylinder(post.x, y, post.z, ink.post, ink.post, top - bottom, ink.turns, a.tar, root)
      m.cylinder(post.x, top - ink.strip, post.z, ink.post + ink.gap, ink.post + ink.gap, ink.strip, ink.turns, a.stripe, root)
      m.cylinder(post.x, top, post.z, ink.post + ink.band, ink.post + ink.band, ink.band, ink.turns, a.zinc, root)
    }
  }
}

function stones(m: MeshFactory, root: TransformNode) {
  const b = a.bank
  const rand = seededRandom(a.way.seed)
  for (let i = 0; i < b.n; i++) {
    const angle = rand() * fullTurn
    const radius = b.inner + b.width * rand()
    const dx = radius * Math.sin(angle), dz = radius * Math.cos(angle)
    if ((dx > 0 && Math.abs(dz) < b.entry) || (dz < 0 && Math.abs(dx) < b.entry)) continue
    const x = site.x + dx * site.west, z = site.z + dz * site.north
    const y = groundHeight({ x, z }) - b.bury
    const size = b.low + rand() * rand() * b.spread
    shoreStone(m, { x, y, z }, size * b.broad, size * b.high, size, angle, m.paintRecipe('granite'), root, true)
  }
}

function gravel(m: MeshFactory, root: TransformNode) {
  const samples = [-1, 0, 1]
  const path = walkLine(), points: number[] = [], indices: number[] = [], uv: number[] = []
  const rand = seededRandom(a.way.seed)
  const { way: w } = a
  const edging = borderStones(m, root)
  let since = 0
  for (let i = 0; i < path.length; i++) {
    const at = path[i], p = path[i - 1] ?? at, q = path[i + 1] ?? at
    const angle = Math.atan2(q.x - p.x, q.z - p.z)
    since += Math.hypot(at.x - p.x, at.z - p.z)
    for (const sign of samples) {
      const step = sign === 0 ? 0 : sign * (labyrinth.walk * half + (rand() - half) * w.wobble)
      const x = at.x + Math.cos(angle) * step, z = at.z - Math.sin(angle) * step
      const y = groundHeight({ x, z })
      points.push(x, y + w.lift, z)
      uv.push((x + w.haze * Math.sin(z)) * w.scale, (z + w.haze * Math.cos(x)) * w.scale)
      if (sign === 0 || since < w.space) continue
      edging.add(x, y, z, angle)
    }
    if (since >= w.space) since = 0
    if (i) for (let k = 0; k < samples.length - 1; k++) {
      const j = samples.length * i + k, prior = j - samples.length
      indices.push(prior, prior + 1, j, j, prior + 1, j + 1)
    }
  }
  edging.finish()
  m.surface('The long way round', points, indices, m.paintSurface('gravel', w.gravel), root, uv)
}

export function millPond(m: MeshFactory) {
  const water = pool(m)
  const stone = assembly(m, 'Hillside walk', (root) => gravel(m, root))
  const stage = assembly(m, 'Old mill landings', (root) => {
    stones(m, root)
    trestle(m, root)
    escarpment(m, root)
    boards(m, root, deck)
    boards(m, root, crossing)
  })
  return (camera: Point, time: number, light: number, rain: number, silt: number, boat?: Mailboat) => {
    stone.setEnabled(Math.hypot(camera.x - labyrinth.x, camera.z - labyrinth.z) < a.reach)
    stage.setEnabled(Math.hypot(camera.x - site.x, camera.z - site.z) < a.reach)
    water(time, light, rain, silt, boat)
  }
}
