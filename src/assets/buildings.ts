import { clinicWall } from './clinic'
import { replySlate } from './childrens-post'
import { paintDoor } from './paint-shop'
import { casements } from './casements'
import { marketWall } from './market-wicket'
import { postWall } from './stationers'
import { roofCut } from '../roof-cut'
import { coastalPaint, roofSeams } from './coastal-architecture'
import { finishHouse } from './joinery'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { buildings } from '../world'
import { starterHouseModel } from './geometry/starter-house'

const half = 0.5

export function createHouse(meshes: MeshFactory, building: typeof buildings[number], household?: { rearEntrance?: boolean }) {
  const { scene, box, surface, shadows, paintSurface } = meshes
  const root = new TransformNode('House', scene)
  const { x, z, w, d, h, wall } = building
  root.position.set(x, 0, z)
  root.rotation.y = building.heading ?? 0
  // Occupied panes switch material independently of the batched exterior.
  const lightable = household || building.frontage ? new TransformNode('Household windows', scene) : undefined
  lightable?.position.copyFrom(root.position)
  lightable?.rotation.copyFrom(root.rotation)

  const { roof, foundation, door, chimney } = starterHouseModel
  const frontWall = -d * half

  function buildRoof() {
    const { slope, fascia, gable, ridge } = roof
    const { rise, eave, bias } = roofCut(building.frontage)
    const paint = coastalPaint(meshes, 'slate', building.roof)
    const left = -w * half - roof.sideOverhang
    const right = w * half + roof.sideOverhang
    const front = frontWall - eave
    const back = d * half + eave
    const top = h + rise
    const width = right - left
    for (const [edge, side] of [[front, -1], [back, 1]]) {
      const length = Math.hypot(edge - bias, rise)
      // Recess one slope where the two slabs meet under the ridge cap.
      const slab = box(0, (h + top) * half, (edge + bias) * half, width - (side > 0 ? slope.endRecess : 0), slope.thickness, length, paint, root)
      slab.rotation.x = side * Math.atan2(rise, Math.abs(edge - bias))
      roofSeams(meshes, root, building, edge, width)
      const trim = box(0, h + fascia.rise, edge, width + fascia.widthAllowance, fascia.height, fascia.depth, building.roof, root)
      trim.position.z += side * fascia.setback
    }
    const insetLeft = left + gable.inset, insetRight = right - gable.inset
    const ends = surface('Gables', [
      [insetLeft, h, front],
      [insetLeft, h, back],
      [insetLeft, top, bias],
      [insetRight, h, front],
      [insetRight, top, bias],
      [insetRight, h, back],
    ].flat(), [...gable.triangles], wall, root)
    shadows.addShadowCaster(ends, false)
    box(0, top + ridge.rise, bias, width + ridge.widthAllowance, ridge.height, ridge.depth, building.roof, root)
  }

  box(0, foundation.centerY, 0, w + foundation.edgeAllowance, foundation.height, d + foundation.edgeAllowance, paintSurface('stone', '#998777'), root)
  const plaster = coastalPaint(meshes, 'plaster', wall)
  const desk = building.frontage === 'hall' ? postWall(meshes, root, plaster, w, h, frontWall) : undefined
  const wicket = building.frontage === 'market' && lightable ? marketWall(meshes, root, plaster, w, h, frontWall, lightable) : undefined
  const clinic = building.frontage === 'clinic' && lightable ? clinicWall(meshes, root, plaster, w, h, frontWall, lightable) : undefined
  const school = building.frontage === 'school'
  const drawing = school || clinic ? replySlate(meshes, root, frontWall, school) : undefined
  if (!desk && !wicket && !clinic) box(0, h * half, 0, w, h, d, plaster, root)
  buildRoof()
  if (!desk && !wicket && !clinic) paintDoor(meshes, root, building)
  if (household?.rearEntrance) box(0, door.centerY, -frontWall + door.outset, ...door.size, door.color, root)
  const setRooms = casements(meshes, root, building, Boolean(household), lightable)
  if (w > chimney.houseMinimumWidth) box(w * chimney.xRatio, h + chimney.rise, chimney.z, ...chimney.size, chimney.color, root)
  const clock = finishHouse(meshes, root, building)
  let lit = false
  return {
    root,
    clock,
    drawing,
    isLit: () => lit,
    desk: (pulled: boolean, age?: number) => desk?.(pulled, lit, age),
    showWindows: (next: boolean) => {
      if (!lightable || lit === next) return
      lit = next
      setRooms(next)
      wicket?.(next)
      clinic?.(next)
    },
  }
}
