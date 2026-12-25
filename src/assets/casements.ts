import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { StarterBuilding } from '../worlds/starter/layout/places'
import { coastalDetails } from './geometry/coastal-architecture'
import { sashSectionIndices, householdPaper, sashSection as s } from './geometry/rooms'
import { starterHouseModel } from './geometry/starter-house'
import { atticWindows, openings } from './window-seats'
import { interior } from './rooms'

const { columns, padding, tile, valance } = householdPaper
const { windows } = starterHouseModel
const sides = [-1, 1]
const half = 0.5
const coordinates = 3
const trianglePair = sashSectionIndices
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]

// Two pierced sashes per gable. The room and the textile move against each
// other as the camera passes. Both lifts of every window share one draw per
// house so the residents can still switch their own lights independently.
export function casements(m: MeshFactory, root: TransformNode, house: StarterBuilding, household: boolean, lightable?: TransformNode) {
  const positions: number[] = [], indices: number[] = [], uv: number[] = []
  const { frame, glazing } = windows
  const loft = coastalDetails.loft
  for (const { x, y, z, nx, nz, motif, large, scale, attic } of [...openings(house, household), ...atticWindows(house)]) {
    const W = attic ? loft.span * half - loft.mullion : large ? coastalDetails.sideLights.width : frame.size[0] * scale
    const H = attic ? loft.glazing : large ? coastalDetails.sideLights.height : frame.size[1]
    const w = attic ? W - loft.trim : large ? coastalDetails.sideLights.pane : glazing.size[0] * scale
    const h = attic ? H - loft.trim : large ? coastalDetails.sideLights.pane : glazing.size[1]
    function bead(dx: number, dy: number, out: number, width: number, height: number, depth: number, dye: string) {
      m.box(x + nx * out - nz * dx, y + dy, z + nz * out + nx * dx, nx ? depth : width, height, nx ? width : depth, dye, root)
    }
    const rail = (H - h) * half
    const jamb = (W - w) * half
    const outer = s.stile + s.rebated
    const edgeX = (w + jamb) * half
    for (const sign of sides) {
      const edgeY = (h + rail) * half * sign
      bead(0, edgeY, s.stile * half, W, rail, s.stile, s.face)
      bead(edgeX * sign, 0, s.stile * half, jamb, h, s.stile, s.face)
      bead((w + s.strip) * half * sign, 0, s.stile, s.strip, H, s.strip, s.putty)
      bead(0, edgeY, outer, w, s.strip, s.rebated, s.rebate)
    }
    bead(0, -H * half, s.sill * half, attic ? W : W + s.rails, s.ledge, s.sill, s.face)
    bead(0, -H * half - s.ledge, s.shadow * half, W, s.ledge, s.shadow, s.shadowColour)
    bead(0, H * half, s.stile * half, W + s.depth, s.drip, s.stile + s.strip, s.shade)
    bead(0, 0, s.stile, s.cross, h, s.depth, s.face)
    if (!attic && (!large || motif % householdPaper.panels === 0)) {
      bead(0, large ? s.kitchenBar : 0, s.stile + s.overlap, w, s.cross, s.depth, s.face)
    }
    function plane(out: number, slot: number) {
      const start = positions.length / coordinates
      for (const i of trianglePair) indices.push(start + i)
      for (const [u, v] of corners) {
        const dx = (w * half + s.overlap) * u
        positions.push(x + nx * out - nz * dx, y + (h * half + s.overlap) * v, z + nz * out + nx * dx)
        const extent = half - padding / tile
        uv.push(((slot % columns) + half + extent * u) / columns, 1 - (Math.floor(slot / columns) + half - extent * v) / columns)
      }
    }
    plane(s.backing, motif)
    plane(s.linen, motif + valance.widths.length)
  }
  // A schoolroom has real windows and no painted ones.
  if (!positions.length) return () => {}
  const pane = m.surface('Breakfast rooms', positions, indices, interior(m.scene, false), lightable ?? root, uv)
  return (lit: boolean) => {
    pane.material = interior(m.scene, lit)
  }
}
