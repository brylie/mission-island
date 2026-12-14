import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { shoreStone } from './assets/shore-stone'
import { northernRockGeometry } from './assets/geometry/starter-scenery'
import { northernRegionProps, northernRegions } from './scenery'
import { distance } from './world'
import type { Point } from './world'
import type { MeshFactory } from './island-meshes'

const detailDistance = 66
const closeSilhouetteDistance = 146

export function createNorthernScenery(meshes: MeshFactory) {
  const regionProps = northernRegionProps()
  const zones = northernRegions.map((zone, zoneIndex) => {
    const near = new TransformNode(zone.name + ' detail', meshes.scene)
    const far = new TransformNode(zone.name + ' silhouette', meshes.scene)
    for (const { x, y, z, size, angle, index, tree } of regionProps[zoneIndex]) {
      if (!tree) {
        const { centerHeightRatio, widthRatio, depthRatio, silhouette } = northernRockGeometry
        // Keep a subset of the same stones on the skyline. Their skirts
        // meet the downslope even when the camera drops the smaller rocks.
        const group = index % silhouette.every === 0 ? far : near
        shoreStone(meshes, { x, y: y + size * centerHeightRatio, z }, size * widthRatio, size, size * depthRatio, angle, meshes.paintSurface('stone', zone.color), group, true)
      }
    }

    return { ...zone, near, far }
  })

  return {
    update(camera: Point, close: boolean) {
      for (const zone of zones) {
        const range = distance(camera, zone.at)
        const detailed = close && range < detailDistance
        zone.near.setEnabled(detailed)
        zone.far.setEnabled(!close || range < closeSilhouetteDistance)
      }
    },
  }
}
