import { workSurface } from '../penny-post'
import { inPool, millFloor } from '../lantern-water'
import { lanternWater as pond } from './geometry/lantern-site'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { snapshotPose, type AnimalSnapshot } from '../animals/animal-behavior'
import { createAnimal } from '../animals/animal-rig'
import type { MeshFactory } from '../island-meshes'
import { fullTurnRadians } from '../math/angles'
import type { Snapshot } from '../protocol'
import { seededRandom } from '../seeded-random'
import { outletNear, reachFlowAt } from '../stream-flow'
import { groundHeight, waterDepth } from '../terrain'
import type { WildlifeFrame } from '../wildlife'
import { distance, type Point } from '../world'
import { createMarsh, frogBanks } from '../simulation/alder-marsh'
import { alderMarsh, kelpCove } from '../worlds/starter/layout/wildlife'
import { marshBands as recipe } from './geometry/water-gardens'
import { waterGardenShader } from './effects/water-gardens'

const alderOutlet = outletNear(alderMarsh.outlet)
const half = 0.5
const coordinates = 3
const triangleStride = 2
const { tones, reed, head, kelp, stations, radialSides, shelf, influence } = recipe
type Ink = readonly [number, number, number]

function growsHere(at: Point, ground: number, lake: boolean) {
  const relative = ground - (lake ? pond.level : 0)
  if (relative < shelf.bottom || relative > shelf.upper) return false
  if (lake) return !workSurface(at) && !alderMarsh.quietBanks.some((p) => distance(p, at) < shelf.setback) && inPool(at) && !millFloor(at) && Math.abs(at.x - pond.x) > shelf.channel
  return Math.abs(at.x - alderMarsh.outlet.x) >= shelf.channel && !alderMarsh.refuges.some((p) => distance(p, at) < shelf.setback)
}

function gardenMesh(m: MeshFactory, below: boolean, lake = false) {
  const pos: number[] = [], colors: number[] = [], faces: number[] = [], uv: number[] = []
  const random = seededRandom(below ? influence.seed : alderMarsh.seed)
  function vertex(x: number, y: number, z: number, dye: Ink, flex: number, side: number, shade: number) {
    pos.push(x, y, z)
    colors.push(dye[0] * shade, dye[1] * shade, dye[2] * shade, flex)
    uv.push(side, flex)
  }
  function blade(at: Point, base: number, h: number, angle: number, shade: number) {
    const dx = Math.cos(angle), dz = Math.sin(angle)
    const width = below ? kelp.width : reed.width
    const bend = random() * (below ? kelp.lean : reed.bend)
    const dye = below ? tones.kelp : random() > half ? tones.reed : tones.leaf
    const slices = below ? kelp.segments : stations
    for (let i = 0; i <= slices; i++) {
      const t = i / slices, k = pos.length / coordinates
      const w = below
        ? width * (kelp.waist + Math.sin(Math.PI * Math.max(0, t - kelp.stipe) / (1 - kelp.stipe))) * (1 - t ** kelp.segments)
        : width * Math.sin(Math.PI * (t + half) / (1 + half))
      const arc = h * t * t * bend
      const turn = below ? Math.sin(t * fullTurnRadians * kelp.twist + angle) * width * t : 0
      for (const sign of [-1, 1]) {
        const shift = sign * w + turn
        vertex(at.x + arc * dx - shift * dz, base + h * t * (1 - bend * half * t), at.z + arc * dz + shift * dx, dye, t, sign, shade)
      }
      if (i) faces.push(k - triangleStride, k - 1, k, k, k - 1, k + 1)
    }
  }
  function cattail(at: Point, bottom: number, h: number) {
    const start = h * head.rise
    const top = start + head.height
    const total = top + head.spike
    const ring = (y: number, w: number, dye: Ink, connect: boolean) => {
      for (let i = 0; i <= radialSides; i++) {
        const angle = fullTurnRadians * i / radialSides
        const k = pos.length / coordinates, a = k - radialSides - 1
        vertex(at.x + Math.cos(angle) * w, bottom + y, at.z + Math.sin(angle) * w, dye, y / total, Math.cos(angle), 1)
        if (i && connect) faces.push(a - 1, a, k - 1, k - 1, a, k)
      }
    }
    ring(0, head.stem, tones.leaf, false)
    ring(start, head.stem, tones.reed, true)
    ring(start + head.stem, head.width, tones.head, true)
    ring(top - head.stem, head.width, tones.head, true)
    ring(top, head.stem, tones.head, true)
    ring(total, 0, tones.spike, true)
  }
  function patch(cx: number, cz: number, w: number, d: number, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = random() * fullTurnRadians, r = Math.sqrt(random())
      const x = cx + Math.cos(angle) * w * r, z = cz + Math.sin(angle) * d * r
      const at = { x, z }, ground = groundHeight(at), depth = waterDepth(at)
      if (below ? depth < kelp.depth || depth > kelp.limit : !growsHere(at, ground, lake)) continue
      const base = ground - recipe.terrainSink
      const h = below ? depth * (kelp.baseHeight + random() * kelp.variation) : recipe.height.low + random() * recipe.height.spread
      for (let k = 0; k < (below ? kelp.blades : reed.count); k++) blade(at, base, h * (1 - random() * shelf.scatter), random() * fullTurnRadians, 1 - random() * shelf.scatter)
      if (!below && random() < reed.seedChance) cattail(at, base, h)
    }
  }
  if (below) for (const [dx, dz, w, d, count] of kelp.patches) patch(kelpCove.x + dx, kelpCove.z + dz, w, d, count)
  else if (lake) {
    for (const [dx, dz, w, d, count] of recipe.margins) patch(pond.x + dx, pond.z + dz, w, d, count)
  }
  else for (const [x, z, w, d, count] of recipe.banks) patch(x, z, w, d, count)
  const name = below ? 'Driftwood kelp' : lake ? 'Mill rushes' : 'Alder reedbed'
  const shader = new ShaderMaterial(name, m.scene, waterGardenShader, { attributes: ['position', 'color', 'uv'], uniforms: ['worldViewProjection', 'clock', 'light', 'motion'] })
  shader.backFaceCulling = false
  const mesh = m.surface(name, pos, faces, shader, undefined, uv)
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  mesh.freezeWorldMatrix()
  return (time: number, light: number, motion: number, visible: boolean) => {
    mesh.setEnabled(visible)
    if (visible) shader.setFloat('clock', time).setFloat('light', light).setFloat('motion', motion)
  }
}

function marshFrogs(m: MeshFactory) {
  const kit = frogBanks.map(() => createAnimal(m, 'common-frog'))
  return (camera: Point, time: number, frogs: AnimalSnapshot[] | undefined, studio: boolean) => {
    for (const [i, frog] of kit.entries()) {
      const animal = frogs?.[i] ?? (studio ? { ...frogBanks[i], heading: i, state: 'sitting', previous: 'sitting', sinceS: 1 } : undefined)
      const visible = animal && distance(camera, animal) < recipe.frogRange
      frog.root.setEnabled(Boolean(visible))
      if (!animal || !visible) continue
      frog.root.position.set(animal.x, groundHeight(animal), animal.z)
      frog.root.rotation.y = animal.heading
      frog.pose(snapshotPose('common-frog', animal, time))
    }
  }
}

export function createWaterGardens(m: MeshFactory) {
  const reeds = gardenMesh(m, false), algae = gardenMesh(m, true)
  const margins = gardenMesh(m, false, true)
  const showFrogs = marshFrogs(m)
  let study: ReturnType<typeof createMarsh> | undefined
  return ({ time, camera, weather, delta, seek }: WildlifeFrame, light: number, state?: Snapshot) => {
    const near = distance(camera, alderMarsh.outlet) < recipe.range
    const flow = near && state ? reachFlowAt(alderOutlet.index, Math.floor(state.islandTime)).depthM : weather.rain * influence.max
    const swell = Math.min(1, flow / influence.max)
    const motion = influence.flex + influence.active * swell
    reeds(time, light, motion, near)
    margins(time, light, motion, distance(pond, camera) < recipe.range)
    algae(time, light, influence.active, distance(camera, kelpCove) < recipe.range)
    if (!state && (!study || seek)) study = createMarsh()
    const frogs = state ? state.frogs : study?.({ players: [{ ...camera, connected: true, sleeping: false }], weather }, delta)
    showFrogs(camera, time, frogs, !state)
    return frogs
  }
}
