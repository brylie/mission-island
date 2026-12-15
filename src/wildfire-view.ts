import type { Scene } from '@babylonjs/core/scene'
import { particleRecipes } from './assets/recipes/particle-recipes'
import { createLookoutFire } from './fire-effect'
import type { MeshFactory } from './island-meshes'
import { createObjectiveMarker } from './objective-marker'
import { objectiveMarkerLook } from './assets/geometry/starter-cues'
import { createParticleEffect } from './particle-effect'
import type { Snapshot } from './protocol'
import { groundHeight } from './terrain'
import { fireCentre, fireStrength, wildfireSizes, type IslandEvents } from './wildfire'
import { windAt } from './island-wind'
import { createRecoveryGround } from './lookout-recovery-art'
import { footprint, youngerEdges, scarCache, type Patch, type GroundAge } from './fire-ground'

const smokeSeed = 7310
const markerDiameterPerHotspot = 3.2
const markerBaseDiameter = 5
const markerColor = '#ff7a4d'
const smokeLiftM = 1.6
// The plume stays tall while any hotspot burns, then thins with the fire.
const minimumPlume = 0.45
const largestFire = wildfireSizes.blaze.hotspots
// Three visible ages at most, regardless of how many events have passed.
const colours = ['ash', 'shoots', 'established'] as const
const ashTint = '#4a4440'
export function createBurnScar(meshes: MeshFactory) {
  const read = scarCache()
  const soil = new Map<GroundAge, { key: string, dispose(): void }>()
  let last: Patch[] = []
  return (events: IslandEvents, seconds: number) => {
    const patches = read(events, seconds)
    if (patches === last) return
    last = patches
    for (const stage of colours) {
      const area = patches.filter((p) => p.stage === stage)
      const younger = youngerEdges(patches, stage)
      const key = area.concat(younger).map((p) => p.event + '/' + p.site + '/' + p.index + '/' + p.stage).join('+')
      if (soil.get(stage)?.key === key) continue
      soil.get(stage)?.dispose()
      soil.delete(stage)
      if (!area.length) continue
      const ground = createRecoveryGround(meshes, area.map(footprint), { ashTint, younger, only: stage, name: 'Wildfire ' + stage })
      ground.show(stage)
      soil.set(stage, { key, dispose: () => ground.dispose() })
    }
  }
}

export function createWildfireView(meshes: MeshFactory, scene: Scene) {
  const flames = Array.from({ length: largestFire }, () => createLookoutFire(scene, 0, 0))
  const placed: (string | undefined)[] = []
  const column = createParticleEffect(scene, 'Wildfire smoke column', particleRecipes['wildfire-smoke-column'], smokeSeed)
  const marker = createObjectiveMarker(meshes, { x: 0, z: 0 }, markerBaseDiameter, markerColor)
  marker.setEnabled(false)
  const showScar = createBurnScar(meshes)

  return (state: Pick<Snapshot, 'events' | 'islandTime'>, time: number) => {
    showScar(state.events, state.islandTime)
    const fire = state.events.fire
    for (const [index, flame] of flames.entries()) {
      const spot = fire?.hotspots[index]
      const key = spot && `${fire.id}:${index}`
      if (spot && key !== placed[index]) {
        flame.move(spot.x, spot.z)
        placed[index] = key
      }
      flame.pose(time, spot?.heat ?? 0)
    }
    if (!fire) {
      column.stream(time, undefined, { strength: 0, footprint: 1 })
      marker.setEnabled(false)
      return
    }
    const centre = fireCentre(fire)
    const ground = groundHeight(centre)
    const strength = fireStrength(fire)
    const yaw = windAt(state.islandTime).heading
    column.stream(time, strength > 0 ? { ...centre, y: ground + smokeLiftM, yaw } : undefined, { strength: minimumPlume + (1 - minimumPlume) * strength, footprint: 1 })
    marker.setEnabled(fire.located)
    if (fire.located) {
      marker.position.set(centre.x, ground + objectiveMarkerLook.groundOffset, centre.z)
      const scale = (markerBaseDiameter + markerDiameterPerHotspot * (wildfireSizes[fire.size].hotspots - 1)) / markerBaseDiameter
      marker.scaling.set(scale, 1, scale)
    }
  }
}
