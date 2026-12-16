import { patches } from './contact-shade'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { MeshFactory } from '../island-meshes'
import { fullTurnRadians } from '../math/angles'
import { seededRandom } from '../seeded-random'
import { groundHeight, waterDepth } from '../terrain'
import type { WildlifeFrame } from '../wildlife'
import { distance } from '../world'
import { windfish, vane } from './geometry/windfish'
import { appendScallop } from './strand'
import { seaTile, tileSeed } from '../sea-garden'
import { canGrow } from './floor-community'
import { kelpCove, seaGarden as s } from '../worlds/starter/layout/wildlife'
import { tideBed, reefDetails } from './tide-bed'
import type { Snapshot } from '../protocol'
import { coveReef as reef, tideGarden, shelfLife as life } from './geometry/cove-reef'
import { sunInWater } from '../water-sky'
import { movingLight, refractLight } from './effects/sea-window'
import { ribbonShader } from './effects/kelp-ribbons'

const { blades, floor, habit, tones, sway } = reef
const xyz = 3
const stride = blades.edges.length
const half = 0.5

const uvSize = 2
const shell = 2

function leaf({ pos, colors, faces, uv }: Buffer, random: () => number, segments: number, x: number, y: number, z: number, height: number, angle: number, ink: number, tuft = false) {
  const dx = Math.cos(angle), dz = Math.sin(angle)
  const lean = habit.stand + random() * habit.lean
  const width = (habit.blade + random() * habit.wide) * (tuft ? life.tuftWidth : 1)
  const twist = (random() - half) * blades.twist
  const [r, g, b] = tones[ink]
  const tint = 1 - random() * habit.wave
  const age = random()
  const stem = tuft ? blades.stipe : habit.stem + age * habit.strand
  const sprawl = age * age * blades.crook
  const flick = random() * blades.frill
  const frequency = blades.lobe + random() * blades.breaker
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const lift = height * t
    const flex = Math.max(0, (t - stem) / (1 - stem))
    const gather = Math.sin(Math.PI * flex)
    const w = width * (blades.stipe + gather ** blades.belly) * (1 + habit.wave * Math.sin(t * habit.waver + angle))
    const hook = flex ** blades.bend * sprawl
    const arc = lift * (lean * (1 - blades.gathered * t) + hook)
    const reachHeight = lift * (1 - lean * lean * half - hook * flex * blades.tip)
    const fringe = 1 + flick * Math.sin(t * frequency + angle) * flex
    const theta = angle + twist * t + blades.winding * Math.sin(t * habit.waver + angle)
    const curl = width * Math.sin(t * habit.waver + angle) * flex
    for (const edge of blades.edges) {
      const k = pos.length / xyz
      const reach = edge * w * fringe, keel = w * (1 - Math.abs(edge)) * habit.fold
      const left = Math.cos(theta), front = Math.sin(theta)
      pos.push(x + arc * dx - reach * front + keel * left - curl * dz, y + reachHeight + reach * (blades.curl * Math.sin(t * habit.waver + theta) + flick * flex * Math.sin(t * frequency + theta + edge)), z + arc * dz + reach * left + keel * front + curl * dx)
      colors.push(r * tint, g * tint, b * tint, reachHeight)
      uv.push(edge, t)
      if (i && edge > blades.edges[0]) faces.push(k - stride - 1, k - stride, k, k - stride - 1, k, k - 1)
    }
  }
}

type Buffer = { pos: number[], colors: number[], faces: number[], uv: number[] }
type Bank = ReturnType<typeof seaTile>[number]

function fringes(data: Buffer, bank: Bank, random: () => number) {
  const size = life.pebble + life.slab * bank.rock
  for (let j = 0; j < life.lowBlades; j++) {
    const theta = bank.heading + j * habit.turn
    const x = bank.x + Math.cos(theta) * size, z = bank.z + Math.sin(theta) * size
    const y = groundHeight({ x, z }) - floor.sink
    leaf(data, random, s.segments, x, y, z, s.low + random() * size, theta, j % tones.length, true)
  }
}

function detail(data: Buffer, bank: Bank, random: () => number) {
  const { pos, faces, colors, uv } = data
  if (bank.depth < s.shoal || bank.form === 'shell') {
    if (!bank.offshore && !canGrow(bank)) return true
    const { fans } = tideGarden
    const tone = fans.ink[Math.floor(random() * fans.ink.length)]
    appendScallop(pos, faces, colors, bank, fans.size + fans.extra * random(), bank.heading + fullTurnRadians * random(), tone, (p) => groundHeight(p) + fans.lift)
    while (uv.length < pos.length / xyz * uvSize) uv.push(shell, 1)
    return true
  }
  if (bank.form !== 'shale' && bank.form !== 'grove') return false
  const { shale, bloom } = reefDetails(pos, faces, colors, random)
  const size = life.pebble + life.slab * bank.rock
  const y = groundHeight(bank)
  shale(bank.x, bank.z, size, bank.heading, y)
  for (let j = 0; j < life.chips; j++) {
    const angle = random() * fullTurnRadians
    const x = bank.x + Math.cos(angle) * size * life.outer, z = bank.z + Math.sin(angle) * size
    const chip = j % uvSize ? life.pebble * (half + random()) : size * (life.band + random() * life.stone)
    shale(x, z, chip, bank.heading + angle * life.stone, groundHeight({ x, z }))
  }
  if (random() < bank.shelter * life.band) bloom(bank.x, bank.z, y + size * life.shade, life.tuft)
  while (uv.length < pos.length / xyz * uvSize) uv.push(shell, 1)
  fringes(data, bank, random)
  return bank.form === 'shale'
}

function stand(data: Buffer, bank: Bank, random: () => number) {
  const { pos, faces, colors, uv } = data
  const ink = Math.floor(random() * tones.length)
  const tuft = bank.form === 'tuft'
  const tall = bank.form === 'grove'
  if (bank.form === 'canopy') {
    const { shale } = reefDetails(pos, faces, colors, random)
    shale(bank.x, bank.z, life.hold + bank.rock * life.pebble, bank.heading, groundHeight(bank))
    while (uv.length < pos.length / xyz * uvSize) uv.push(shell, 1)
  }
  const length = tall ? bank.depth * life.crown : (s.low + random() * s.canopy * (bank.shelter + bank.rock * s.tint)) * (tuft ? life.tuft : 1)
  const count = tall ? life.tallBlades : 1 + Math.floor(s.fronds * random() * (tuft ? half : 1))
  for (let n = 0; n < count; n++) {
    const along = (random() - half) * s.spread * (bank.offshore ? life.fan : 1)
    const x = bank.x + along * Math.cos(bank.heading)
    const z = bank.z + along * Math.sin(bank.heading)
    const depth = waterDepth({ x, z })
    if (depth < s.shoal) continue
    const y = groundHeight({ x, z }) - floor.sink
    const height = Math.min(depth, length) * (tall ? life.crown : habit.low + random() * (1 - habit.low))
    const bladesHere = (tuft || tall ? life.stemsPerFan : 1) + Math.floor(random() * s.blades)
    for (let i = 0; i < bladesHere; i++) {
      leaf(data, random, s.segments, x, y, z, height * (habit.low + random() * (1 - habit.low)), bank.heading + i * habit.turn + random() + bank.current * life.lean, ink, tuft)
    }
  }
}

function pocket(m: MeshFactory, shader: ShaderMaterial, dye: ShaderMaterial, column: number, row: number) {
  const data: Buffer = { pos: [], colors: [], faces: [], uv: [] }
  const { pos, colors, faces, uv } = data
  const shade = patches()
  let shaded = false
  for (const bank of seaTile(column, row)) {
    if (bank.offshore && bank.form !== 'shell') {
      shade.bed({ ...bank, size: life.hold + bank.rock * life.slab }, life.shadow)
      shaded = true
    }
    const random = seededRandom(bank.key)
    if (detail(data, bank, random)) continue
    stand(data, bank, random)
  }
  if (!pos.length) return
  const mesh = m.surface('Tide line', pos, faces, shader, undefined, uv, new Array<number>(pos.length).fill(0))
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  mesh.freezeWorldMatrix()
  const base = shaded ? shade.draw(m, dye, 'Sill shade') : undefined
  base?.freezeWorldMatrix()
  return {
    show(eye: WildlifeFrame['camera']) {
      const dx = Math.max(0, Math.abs(eye.x - (column + half) * s.span) - half * s.span)
      const dz = Math.max(0, Math.abs(eye.z - (row + half) * s.span) - half * s.span)
      const gap = Math.hypot(dx, dz)
      mesh.setEnabled(gap < life.draw)
      base?.setEnabled(gap < life.dark)
    },
    dispose() {
      mesh.dispose()
      base?.dispose()
    },
  }
}

// A short rolling window, one new batch per frame. Empty cells also
// count as visited. Cross a seam and only the trailing strip is freed.
function shallows(m: MeshFactory, shader: ShaderMaterial, dye: ShaderMaterial) {
  const cells = new Map<number, ReturnType<typeof pocket>>()
  let key: number | undefined
  let queue: { x: number, z: number, id: number, d: number }[] = []
  return (camera: WildlifeFrame['camera']) => {
    const x0 = Math.floor(camera.x / s.span), z0 = Math.floor(camera.z / s.span)
    const near = camera.y < s.altitude
    const here = near ? tileSeed(x0, z0) : undefined
    if (here !== key) {
      key = here
      queue = []
      const keep = new Set<number>()
      if (near) for (let x = x0 - s.radius; x <= x0 + s.radius; x++) {
        for (let z = z0 - s.radius; z <= z0 + s.radius; z++) {
          const id = tileSeed(x, z)
          keep.add(id)
          if (!cells.has(id)) queue.push({ x, z, id, d: Math.hypot(x - x0, z - z0) })
        }
      }
      queue.sort((a, b) => a.d - b.d)
      for (const [id, mesh] of cells) if (!keep.has(id)) {
        mesh?.dispose()
        cells.delete(id)
      }
    }
    const next = queue.shift()
    if (next) cells.set(next.id, pocket(m, shader, dye, next.x, next.z))
    for (const cell of cells.values()) cell?.show(camera)
    return near
  }
}

// The blades share a small foot. Their axes fan apart before the first
// wide fold. Advance along each individual leaf, not in world height.
export function kelpRibbons(m: MeshFactory) {
  const pos: number[] = [], colors: number[] = [], faces: number[] = [], uv: number[] = []
  const roots: { x: number, z: number, size: number }[] = []
  const random = seededRandom(reef.seed)
  const data = { pos, colors, faces, uv }
  for (const [ox, oz, w, d, count] of reef.beds) {
    for (let i = 0; i < count; i++) {
      const angle = random() * fullTurnRadians, r = Math.sqrt(random())
      const x = kelpCove.x + ox + Math.cos(angle) * r * w
      const z = kelpCove.z + oz + Math.sin(angle) * r * d
      const depth = waterDepth({ x, z })
      if (depth < floor.min || depth > floor.reach || Math.hypot(x - kelpCove.x, z - kelpCove.z) < floor.aisle) continue
      const y = groundHeight({ x, z }) - floor.sink
      // Keep the winding path clear without changing subsequent bed seeds.
      const { grassEdge, grassSlope, sprout } = vane.trolley
      const space = (Math.hypot(x - windfish.site.x, z - windfish.site.z - vane.trolley.offset) - grassEdge) / grassSlope
      const height = Math.min(floor.maxHeight, depth) * (floor.short + random() * floor.spread) * Math.max(sprout, Math.min(1, space))
      roots.push({ x, z, size: Math.min(height, habit.extent) * habit.foot })
      const stems = habit.stems + Math.floor(habit.extra * random())
      const region = Math.sin(x * habit.patch + Math.cos(z * habit.bay)) + Math.sin(z * habit.shade)
      const ink = Math.floor((half + region * habit.bias + random() * habit.grain) * tones.length) % tones.length
      for (let j = 0; j < stems; j++) {
        const length = height * (habit.low + (1 - habit.low) * random())
        leaf(data, random, blades.segments, x, y, z, length, angle + j * habit.turn, ink)
      }
    }
  }
  const name = 'Driftwood ribbons'
  const shader = new ShaderMaterial(name, m.scene, { ...ribbonShader, fragmentSource: ribbonShader.fragmentSource.replace('/* lace */', movingLight + refractLight) }, {
    attributes: ['position', 'color', 'uv'],
    uniforms: ['worldViewProjection', 'clock', 'motion', 'light', 'eye', 'haze', 'fogEnd', 'swell', 'surfSun', 'amber', 'blue'],
  })
  shader.backFaceCulling = false
  const mesh = m.surface(name, pos, faces, shader, undefined, uv)
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  mesh.freezeWorldMatrix()
  const bed = tideBed(m, shader)
  const coast = shallows(m, shader, bed.dye)
  for (const root of roots)bed.shade.bed(root, tideGarden.shadow)
  const show = bed.shadows()
  function wake(key: string) {
    const at = new Vector3(0, tideGarden.offscreen, 0)
    shader.setVector3(key, at)
    return (player: Snapshot['players'][number] | undefined, dt: number) => {
      if (player?.connected && player.swimming) {
        const q = at.y === tideGarden.offscreen ? 1 : 1 - Math.exp(-sway.response * dt)
        at.x += (player.x - at.x) * q
        at.z += (player.z - at.z) * q
        at.y += (player.y - (player.under ?? 0) - at.y) * q
      }
      else at.y = tideGarden.offscreen
    }
  }
  const amber = wake('amber'), blue = wake('blue')
  return ({ time, camera, weather, delta }: WildlifeFrame, light: number, state?: Snapshot) => {
    const visible = distance(camera, kelpCove) < sway.range
    show(visible && camera.y < sway.top)
    mesh.setEnabled(visible)
    amber(state?.players.find((p) => p.id === 0), delta)
    blue(state?.players.find((p) => p.id === 1), delta)
    if (!coast(camera) && !visible) return
    const { scene } = m
    if (scene.activeCamera) bed.dye.setVector3('eye', scene.activeCamera.globalPosition)
    shader.setVector3('surfSun', sunInWater(scene))
    shader.setFloat('clock', time).setFloat('motion', sway.stroke + sway.swell * weather.rain)
    shader.setFloat('light', light).setFloat('swell', light * (1 - weather.rain))
    shader.setColor3('haze', scene.fogColor).setFloat('fogEnd', scene.fogEnd)
    if (scene.activeCamera) shader.setVector3('eye', scene.activeCamera.globalPosition)
  }
}
