import { onTrack } from '../goldfinch'
import { workSurface } from '../penny-post'
import { grounds } from './geometry/recreation'
import { pressure, type Contact } from '../foot-contact'
import { inPool, millFloor, onCircle, waterAt } from '../lantern-water'
import { loftDeck } from '../boat-loft'
import { Vector2, Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { greenFootprints } from '../garden-sites'
import type { MeshFactory } from '../island-meshes'
import { nearGradedRoad, roadClearance } from '../roads'
import { distanceToRoads, distanceToRoute, footpaths, walkways } from '../routes'
import { seededRandom } from '../seeded-random'
import type { ShaderQuality } from '../shader-studies'
import { coastalSurface, groundHeight } from '../terrain'
import type { WildlifeFrame } from '../wildlife'
import { buildings, ferryTerminal, distance, type Point } from '../world'
import { inFerryYard, rampDeck } from '../worlds/starter/ferry-terminal'
import { highwoodGroundCover } from '../worlds/starter/highwood-planting'
import { groundLayerShader } from './effects/ground-layer'
import { groundLayer as g } from './geometry/ground-layer'

const half = 0.5
const positionSize = 3
const bendVertex = 2
const blades = [-1, 1]
const nowhere = -9999
const footprints = ['sole0', 'sole1', 'sole2', 'sole3', 'sole4', 'sole5']
function compression(at?: Contact) {
  return at ? new Vector4(at.x, at.z, pressure(at), at.age) : new Vector4(nowhere, nowhere, 0, 0)
}
const pitches = Object.values(grounds)
const keepOff = [loftDeck, ...buildings, ...greenFootprints]
const trails = [...footpaths, ...walkways]

function canGrow(p: Point, hill: boolean) {
  if (nearGradedRoad(p) && roadClearance(p) < g.clearance) return false
  if (p.z < ferryTerminal.z && p.z > rampDeck.far && Math.abs(p.x - ferryTerminal.x) < ferryTerminal.width * half + g.gap) return false
  if (millFloor(p) || onCircle(p, g.gutter) || workSurface(p) || onTrack(p)) return false
  if (pitches.some((b) => Math.abs(b.x - p.x) < b.w * half && Math.abs(b.z - p.z) < b.d * half)) return false
  if (hill) return true
  return distanceToRoads(p) > g.road && !inFerryYard(p, g.gap)
    && !trails.some(({ points, width }) => distanceToRoute(p, points) < width * half + g.clearance)
    && !keepOff.some((b) => Math.abs(b.x - p.x) < b.w * half + g.gap && Math.abs(b.z - p.z) < b.d * half + g.gap)
}

type Tone = readonly [number, number, number]

function carpet(m: MeshFactory, shader: ShaderMaterial, column: number, row: number) {
  const pos: number[] = [], uv: number[] = [], rgb: number[] = [], faces: number[] = []
  const rand = seededRandom(column * g.offset + row + g.seed)
  function leaf(at: Point, y: number, angle: number, height: number, width: number, reach: number, dye: Tone, sun: number) {
    const index = pos.length / positionSize
    const dx = Math.sin(angle), dz = Math.cos(angle)
    function vertex(t: number, side: number) {
      const along = reach * height * t * t
      const w = width * side * (1 - t * half)
      pos.push(at.x + dx * along + dz * w, y + height * t, at.z + dz * along - dx * w)
      uv.push(height * t, side)
      rgb.push(dye[0] * sun, dye[1] * sun, dye[bendVertex] * sun, t)
    }
    for (const side of blades) vertex(0, side)
    for (const side of blades) vertex(half, side)
    vertex(1, 0)
    const mid = index + bendVertex, top = mid + bendVertex
    faces.push(index, index + 1, mid, mid, index + 1, mid + 1, mid, mid + 1, top)
  }
  for (let i = 0; i < g.count; i++) {
    const x = (column + rand()) * g.span, z = (row + rand()) * g.span
    const at = { x, z }, y = groundHeight(at), hill = z > g.rural || x < -g.rural
    if (y < waterAt(at) || !canGrow(at, hill)) continue
    const { moss, litter, bracken } = highwoodGroundCover(at)
    const wet = (y < g.upland && hill) || inPool(at)
    const patch = half + half * Math.sin(x * g.clump + Math.sin(z)) * Math.cos(z * g.field + Math.sin(x * g.detail))
    if (rand() > patch + g.verge + moss || (!hill && coastalSurface(at, y).sand > g.sward)) continue
    const low = rand() < moss + g.moss.chance + litter * g.soft
    const tall = !low && rand() < g.seedHead.chance
    const tone = wet ? g.wet : low ? g.fern : rand() < bracken + litter ? g.shade : rand() < patch ? g.green : g.gold
    const sun = g.clump + patch * g.verge + rand() * g.detail
    const size = hill ? 1 : g.sward
    const h = size * (g.leaf.low + (wet ? g.rush.high : low ? g.moss.rise : g.leaf.high) * rand()) * sun
    const shape = low ? g.moss : wet ? g.rush : g.leaf
    const angle = rand() * Math.PI
    for (let k = 0; k < g.leaf.blades; k++) {
      const turn = angle + k * g.leaf.twist
      leaf(at, y - g.sink, turn, h * (g.verge + rand() * g.clump), shape.width, shape.lean * (half + rand()), tone, sun)
    }
    if (tall) leaf(at, y - g.sink, angle, h * g.seedHead.rise, g.seedHead.width, g.soft, g.seedColor, sun)
  }
  if (!pos.length) return
  const mesh = m.surface('Moss and bent grass', pos, faces, shader, undefined, uv, new Array<number>(pos.length).fill(0))
  mesh.setVerticesData(VertexBuffer.ColorKind, rgb)
  mesh.freezeWorldMatrix()
  return mesh
}

// Fill the nearest gaps first. Tile work is amortized across frames even
// after a checkpoint jump, with neither a global grass mesh nor an endless cache.
export function groundLayer(m: MeshFactory) {
  const shader = new ShaderMaterial('Woodland floor', m.scene, groundLayerShader, {
    attributes: ['position', 'color', 'uv'],
    uniforms: ['worldViewProjection', 'light', 'clock', 'rangeM', 'observer', 'hoof', 'guestA', 'guestB', ...footprints],
  })
  shader.backFaceCulling = false
  const active = new Map<string, Mesh | undefined>()
  let queue: { key: string, x: number, z: number, d: number }[] = []
  let previous = ''
  function refresh(at: Point, radius: number) {
    queue = []
    const centreX = Math.floor(at.x / g.span), centreZ = Math.floor(at.z / g.span)
    const keep = new Set<string>()
    for (let x = centreX - radius; x <= centreX + radius; x++) {
      for (let z = centreZ - radius; z <= centreZ + radius; z++) {
        const key = x + '/' + z
        keep.add(key)
        if (!active.has(key)) queue.push({ key, x, z, d: distance(at, { x: (x + half) * g.span, z: (z + half) * g.span }) })
      }
    }
    queue.sort((a, b) => a.d - b.d)
    for (const [key, mesh] of active) {
      if (keep.has(key)) continue
      mesh?.dispose()
      active.delete(key)
    }
  }
  return ({ time, camera, threats, steps }: WildlifeFrame, light: number, quality: ShaderQuality, deer?: Point) => {
    const high = quality === 'full'
    const radius = quality === 'off' || camera.y - groundHeight(camera) > g.altitude ? -1 : high ? g.radius : 1
    const current = radius < 0 ? 'off' : [Math.floor(camera.x / g.span), Math.floor(camera.z / g.span), radius].join('/')
    if (current !== previous) refresh(camera, radius)
    previous = current
    if (radius < 0) return
    for (const { key, x, z } of queue.splice(0, g.perFrame)) active.set(key, carpet(m, shader, x, z))
    shader.setFloat('clock', time).setFloat('light', light).setFloat('rangeM', high ? g.range : g.low)
    shader.setVector3('observer', new Vector3(camera.x, camera.y, camera.z))
    let index = 0
    for (const trail of steps ?? []) for (const mark of trail) shader.setVector4(footprints[index++], compression(mark))
    while (index < footprints.length) shader.setVector4(footprints[index++], compression())
    for (const [name, at] of [['hoof', deer], ['guestA', threats[0]], ['guestB', threats[1]]] as const) shader.setVector2(name, new Vector2(at?.x ?? nowhere, at?.z ?? nowhere))
  }
}
