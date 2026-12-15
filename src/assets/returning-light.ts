import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Player } from '../protocol'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { createPoseBlender } from '../animals/animal-behavior'
import { createAnimal } from '../animals/animal-rig'
import { firstWings } from '../simulation/first-wings'
import type { MeshFactory } from '../island-meshes'
import { cups, stump, folded, morningSide, eventsBusy } from '../simulation/brush-shelter'
import { distance } from '../world'
import type { WildlifeFrame } from '../wildlife'
import { starterFireSites } from '../worlds/starter/layout/fire-sites'
import { brush } from './geometry/returning-light'
import { canopyMaterial, trunkMaterial } from './trees/crown-light'
import { springWood, fallenFork } from './trees/spring-wood'
import type { MeshData } from './trees/tree-mesh'

const stride = 4
const flutter = 'pearl-bordered-fritillary'
const weight = 0.4
const alpha = 3

function visitor(m: MeshFactory) {
  const butterfly = createAnimal(m, flutter)
  const sample = createPoseBlender(flutter)
  butterfly.root.scaling.setAll(brush.sun.stretch)
  function show(p: NonNullable<ReturnType<typeof firstWings>>, time: number) {
    butterfly.root.setEnabled(true)
    butterfly.root.position.set(p.x, p.y, p.z)
    butterfly.root.rotation.y = p.heading
    butterfly.pose(sample(p.activity, time))
  }
  return { show, hide: () => butterfly.root.setEnabled(false) }
}

export function recoveryMesh(m: MeshFactory, data: MeshData, leaves: boolean) {
  const paint = leaves ? canopyMaterial(m.scene) : trunkMaterial(m.scene)
  const mesh = m.surface(leaves ? 'Copper bells and young stems' : 'Old coppice', data.positions, data.indices, paint, undefined, data.uvs, data.normals)
  for (let i = alpha; i < data.colors.length; i += stride) data.colors[i] = weight
  mesh.setVerticesData(VertexBuffer.ColorKind, data.colors, false, stride)
  return mesh
}

interface Draw {
  grips?: readonly TransformNode[]
  actors?: readonly Player[]
}
function clearing(m: MeshFactory, site: typeof starterFireSites[number]) {
  let prior: { key: string, plants: ReturnType<typeof recoveryMesh>[], nectar: ReturnType<typeof springWood>['nectar'] } | undefined
  let wings: ReturnType<typeof visitor> | undefined
  let fork: ReturnType<typeof recoveryMesh> | undefined, previous = -1
  let lastSide: number | undefined
  function lay(event: import('../wildfire').FireRecord, now: number, crew: Draw, minutes?: number) {
    const fraction = progress(event, now, minutes)
    // Both endpoints are at rest if a camera missed the entire pull.
    // The branch can change hands without changing this morning’s blooms.
    if (!fork || previous !== fraction || lastSide !== event.refuge?.side) {
      const by = event.refuge?.by
      const grip = by !== undefined && fraction < 1 && crew.grips?.[by]
      const walker = grip && crew.actors?.find((a) => a.id === by && a.connected && a.grounded && !a.seat)
      const hand = (walker && distance(walker, site) < brush.wand.near) ? grip.computeWorldMatrix(true).getTranslation() : undefined
      const part = fallenFork(event, now, minutes, hand ? [hand.x, hand.y, hand.z] : undefined)
      if (!fork) fork = recoveryMesh(m, part, false)
      else {
        fork.setVerticesData(VertexBuffer.PositionKind, part.positions)
        fork.setVerticesData(VertexBuffer.NormalKind, part.normals)
      }
      lastSide = event.refuge?.side
      previous = fraction
    }
    fork.setEnabled(true)
  }
  function vanish() {
    for (const mesh of prior?.plants ?? []) mesh.setEnabled(false)
    fork?.setEnabled(false)
    wings?.hide()
  }
  return ({ time, camera, threats, recovery, weather }: WildlifeFrame, crew: Draw) => {
    const d = distance(camera, site)
    if (d > brush.reach) return vanish()
    const now = recovery?.seconds ?? 0
    const event = recovery && stump(recovery.events, site.id)
    const key = stemStage(event, now)
    if (prior?.key !== key) {
      for (const mesh of prior?.plants ?? []) mesh.dispose()
      fork?.dispose()
      fork = undefined
      const { wood, leaves, nectar } = springWood(site.id, now, event)
      const plants = [recoveryMesh(m, wood, false)]
      if (leaves.indices.length) plants.push(recoveryMesh(m, leaves, true))
      prior = { key, plants, nectar }
    }
    for (const mesh of prior.plants) mesh.setEnabled(true)
    if (event && cups(event, now, 0).age > 0) {
      lay(event, now, crew, recovery?.minutes)
    }
    const pos = d <= brush.watch && recovery && !eventsBusy(recovery.events, site.id) && firstWings(prior.nectar, threats, weather, time + site.z + brush.seed)
    if (!pos) return wings?.hide()
    wings ??= visitor(m)
    wings.show(pos, time)
  }
}
function progress(event: import('../wildfire').FireRecord, now: number, minutes?: number) {
  return event.refuge ? folded(event.refuge, now, minutes) : 1
}

function stemStage(event: import('../wildfire').FireRecord | undefined, now: number) {
  if (!event) return 'whole'
  const { age } = cups(event, now, 0)
  return [Math.min(brush.regain.elder, age), morningSide(event, now)].join('/')
}

export function coppices(m: MeshFactory) {
  const sites = starterFireSites.map((site) => clearing(m, site))
  return (frame: WildlifeFrame, grips?: Draw['grips'], actors?: Draw['actors']) => {
    const crew = { grips, actors }
    for (const visit of sites) visit(frame, crew)
  }
}
