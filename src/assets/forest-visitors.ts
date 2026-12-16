import { walkScenery } from './walk-scenery'
import { washedPaint } from './keepsakes'
import { oldOrchard } from './pear-close'
import { oldShore } from './old-shore'
import { birdLitter } from './bird-litter'
import { fruitingWood } from './fruiting-wood'
import { browseWear } from './browse-wear'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { deerSign } from './contact-shade'
import { farmFlock } from './farm-flock'
import { coppices } from './returning-light'
import { groundLayer } from './ground-layer'
import type { ShaderQuality } from '../shader-studies'
import { foxStance, roeStance } from '../animals/roe-stance'
import { calendarRate } from '../weather'
import { groundHeight } from '../terrain'
import { createPoseBlender } from '../animals/animal-behavior'
import { birdModel } from './branch-bird'
import { createAnimal } from '../animals/animal-rig'
import { stepS } from '../habitat/habitat-state'
import type { MeshFactory } from '../island-meshes'
import type { Snapshot } from '../protocol'
import { jayTag } from '../post-perches'
import { roofGull } from './roof-gull'
import { createForestLife, type ForestFrame, type WoodAnimal } from '../simulation/forest-life'
import type { WildlifeFrame } from '../wildlife'
import { distance } from '../world'
import { woodland } from '../worlds/starter/layout/wildlife'

const { birds: b, view } = woodland
const maxPreviewSteps = 3

interface VisitorModel {
  root: import('@babylonjs/core/Meshes/transformNode').TransformNode
  pose(this: void, activity: string, time: number, mix: number, speed: number, detail: WoodAnimal): void
}

function model(m: MeshFactory, species: WoodAnimal['species'], id: string): VisitorModel {
  if (species === 'gull') return roofGull(m)
  if (species === 'woodpecker' || species === 'jay' || species === 'crested-tit') return birdModel(m, species, id === jayTag)
  const rig = createAnimal(m, species)
  const blend = createPoseBlender(species)
  let stance = 1
  function pose(activity: string, time: number, _mix: number, speed: number) {
    const sampled = blend(activity, time, species === 'roe-deer' ? speed : undefined)
    if (species === 'tawny-owl') sampled.lift = Math.max(0, sampled.lift - b.owlLift)
    if (species === 'red-fox' && activity !== 'resting') {
      const { x, z } = rig.root.position
      rig.root.position.y = groundHeight({ x, z })
      stance += (Number(speed === 0) - stance) * _mix
      foxStance(sampled, { x, z, heading: rig.root.rotation.y }, groundHeight, stance)
    }
    if (species === 'roe-deer') {
      const { x, z } = rig.root.position
      rig.root.position.y = groundHeight({ x, z })
      stance += (Number(speed === 0) - stance) * _mix
      roeStance(sampled, { x, z, heading: rig.root.rotation.y }, groundHeight, stance)
    }
    rig.pose(sampled)
  }
  return { root: rig.root, pose }
}

function visibility(species: WoodAnimal['species']) {
  switch (species) {
    case 'roe-deer': return view.deer
    case 'gull':
    case 'tawny-owl': return view.glide
    case 'crested-tit':
    case 'jay':
    case 'woodpecker': return view.bird
    default: return view.near
  }
}

// Workbench landscape cameras are observers. A game client always uses
// the host frame, including when a site is asleep or the crew is elsewhere.
function preview() {
  let run: ReturnType<typeof createForestLife> | undefined, previous = -Infinity
  let frame: ForestFrame | undefined
  return ({ time, camera, weather, seek, farmTime }: WildlifeFrame) => {
    if (!run || seek || time < previous) {
      run = createForestLife()
      previous = time - stepS
    }
    const observer = { x: camera.x, z: camera.z, connected: true, sleeping: false, id: 0, seat: null }
    previous = Math.max(previous, time - maxPreviewSteps * stepS)
    while (previous + stepS <= time) {
      frame = run({ players: [observer], weather, islandTime: farmTime ?? time }, stepS, true)
      previous += stepS
    }
    return frame
  }
}

export function forestVisitors(m: MeshFactory, shade: ShaderMaterial) {
  const walks = walkScenery(m)
  const close = oldOrchard(m)
  const drift = washedPaint(m)
  const shore = oldShore(m)
  const traces = birdLitter(m)
  const logs = fruitingWood(m)
  const runs = browseWear(m, shade)
  const signs = deerSign(m, shade)
  const models = new Map<string, ReturnType<typeof model>>()
  const study = preview()
  const floor = groundLayer(m)
  const thicket = coppices(m)
  const flock = farmFlock(m, shade)
  function underfoot(frame: WildlifeFrame, light: number, quality: ShaderQuality, snapshot: ForestFrame | undefined, world?: Snapshot, nearest?: WoodAnimal, grips?: readonly TransformNode[]) {
    const local = world ? { ...frame, recovery: { events: world.events, seconds: world.islandTime, minutes: world.dayMinutes }, pasture: world.greenLife?.pasture, threats: world.players.filter((p) => p.connected && p.grounded && !p.seat) } : frame
    shore(frame.camera)
    walks(frame, world)
    close(frame.camera, world ? world.islandTime / calendarRate(world.dayMinutes) : frame.farmTime ?? frame.time, frame.weather)
    drift(frame.camera, world?.islandTime ?? frame.farmTime ?? frame.time)
    traces(frame.camera, snapshot?.signs)
    logs(frame.camera, snapshot?.wood, frame.delta)
    floor(local, light, quality, nearest, snapshot?.bites)
    thicket(local, grips, world?.players)
    const elapsed = ((world?.islandTime ?? frame.farmTime ?? frame.time) - (local.pasture?.rang ?? -Infinity)) / calendarRate(world?.dayMinutes)
    flock(local, local.pasture, elapsed)
  }
  return (frame: WildlifeFrame, light: number, quality: ShaderQuality, world?: Snapshot, previewFrame?: ForestFrame, grips?: readonly TransformNode[]) => {
    const { camera, time, delta } = frame
    const snapshot = world ? world.forest : previewFrame ?? study(frame)
    let nearest: WoodAnimal | undefined
    for (const animal of snapshot?.animals ?? []) {
      if (animal.species === 'roe-deer' && (!nearest || distance(camera, animal) < distance(camera, nearest))) nearest = animal
    }
    underfoot(frame, light, quality, snapshot, world, nearest, grips)
    runs(camera)
    signs(camera, snapshot, nearest)
    if (!snapshot && !models.size) return
    const keep = new Set<string>()
    for (const animal of snapshot?.animals ?? []) {
      const { id, species, x, y, z, heading } = animal
      const d = Math.hypot(distance(camera, animal), y - camera.y)
      const reach = visibility(species)
      let current = models.get(id)
      if (!current && d > reach) continue
      const first = !current || !current.root.isEnabled()
      if (!current) {
        current = model(m, species, id)
        models.set(id, current)
      }
      keep.add(id)
      const { root, pose } = current
      root.setEnabled(d <= reach)
      if (d > reach) continue
      const mix = first || frame.seek ? 1 : 1 - Math.exp(-delta * view.smooth)
      const pos = root.position
      pos.set(pos.x + mix * (x - pos.x), pos.y + mix * (y - pos.y), pos.z + mix * (z - pos.z))
      const turn = heading - root.rotation.y
      root.rotation.y += mix * Math.atan2(Math.sin(turn), Math.cos(turn))
      pose(animal.activity, time, mix, animal.speed, animal)
      frame.onVisitorPose?.(animal.id, pos)
    }
    for (const [id, { root }] of models) {
      if (keep.has(id)) continue
      root.dispose()
      models.delete(id)
    }
    return snapshot
  }
}
