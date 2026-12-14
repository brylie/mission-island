import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { shoreStone } from './assets/shore-stone'
import { northernRockGeometry, northernTreeGeometry } from './assets/geometry/starter-scenery'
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
      if (tree) {
        const { trunkWidth, trunkDepth, trunkHeightRatio, trunkColor, crown, silhouette } = northernTreeGeometry
        meshes.box(x, y + size, z, trunkWidth, size * trunkHeightRatio, trunkDepth, trunkColor, near, false)
        for (let layer = 0; layer < crown.layers; layer++) {
          const width = (crown.baseWidth - layer * crown.widthStep) * size
          meshes.sphere(x, y + (crown.baseY + layer * crown.rise) * size, z, width, size * crown.height, width, zone.color, near, false, crown.segments)
        }
        if (index % silhouette.every === 0) meshes.sphere(x, y + size * silhouette.y, z, size * silhouette.width, size * silhouette.height, size * silhouette.width, zone.color, far, false, silhouette.segments)
      }
      else {
        const { centerHeightRatio, widthRatio, depthRatio, silhouette } = northernRockGeometry
        shoreStone(meshes, { x, y: y + size * centerHeightRatio, z }, size * widthRatio, size, size * depthRatio, angle, meshes.paintSurface('stone', zone.color), near)
        if (index % silhouette.every === 0) meshes.sphere(x, y + size * silhouette.y, z, size * silhouette.width, size, size * silhouette.depth, zone.color, far, false, silhouette.segments)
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
        zone.far.setEnabled(!detailed && (!close || range < closeSilhouetteDistance))
      }
    },
  }
}
