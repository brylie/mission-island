import { clinicWall } from './clinic'
import { replySlate } from './childrens-post'
import { paintDoor } from './paint-shop'
import { casements } from './casements'
import { marketWall } from './market-wicket'
import { postWall } from './stationers'
import { roofCut } from '../roof-cut'
import { coastalPaint, entranceDye, roofSeams } from './coastal-architecture'
import { walkInShell } from './walk-in-shell'
import { roomPlan } from '../walk-in-rooms'
import { finishHouse } from './joinery'
import type { Material } from '@babylonjs/core/Materials/material'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { buildings } from '../world'
import { starterHouseModel } from './geometry/starter-house'

const half = 0.5

// Shops with a counter or an open room build their own front wall. Every other
// house is one closed block with a painted door.
function streetFront(m: MeshFactory, root: TransformNode, building: typeof buildings[number], plaster: Material, lightable?: TransformNode) {
  const { w, h, d, frontage } = building
  const front = -d * half
  const plan = roomPlan(building)
  const school = frontage === 'school'
  const desk = frontage === 'hall' ? postWall(m, root, plaster, w, h, front) : undefined
  const wicket = frontage === 'market' && lightable ? marketWall(m, root, plaster, w, h, front, lightable) : undefined
  const clinic = frontage === 'clinic' && lightable ? clinicWall(m, root, plaster, w, h, front, lightable) : undefined
  const drawing = school || clinic ? replySlate(m, root, front, school) : undefined
  const closed = !desk && !wicket && !clinic && !plan
  if (plan && lightable) walkInShell(m, root, plaster, building, plan, lightable, entranceDye(frontage))
  if (closed) m.box(0, h * half, 0, w, h, d, plaster, root)
  return { desk, wicket, clinic, drawing, closed }
}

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
    const { rise, eave, bias } = roofCut(building)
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

  const plan = roomPlan(building)
  if (!plan) box(0, foundation.centerY, 0, w + foundation.edgeAllowance, foundation.height, d + foundation.edgeAllowance, paintSurface('stone', '#998777'), root)
  const plaster = coastalPaint(meshes, 'plaster', wall)
  const { desk, wicket, clinic, drawing, closed } = streetFront(meshes, root, building, plaster, lightable)
  buildRoof()
  if (closed) paintDoor(meshes, root, building)
  if (household?.rearEntrance) box(0, door.centerY, -frontWall + door.outset, ...door.size, door.color, root)
  const setRooms = casements(meshes, root, building, Boolean(household), lightable)
  if (w > chimney.houseMinimumWidth) box(w * chimney.xRatio, h + chimney.rise + roofCut(building).lift, chimney.z, ...chimney.size, chimney.color, root)
  const { clock, bell } = finishHouse(meshes, root, building)
  let lit = false
  return {
    root,
    clock,
    bell,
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
