import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { createSurfaceMaterial } from '../materials'
import { seededRandom } from '../seeded-random'
import { facetBatch, type Corner } from './stone-facets'
import { millRoom } from './geometry/mill-room'
import { mill } from './geometry/old-mill'
import { lanternWater } from './geometry/lantern-site'

const half = 0.5
const across = [-1, 1]
const { floor: f } = millRoom
const width = lanternWater.hall.w * half
const rear = lanternWater.hall.d * half
const sill = mill.heights.threshold
const bench = mill.fixtures

// Let the floorboards darken under the bench, along the side walls and
// under the corners of the table. The sill stays open to the light.
function wear([x, , z]: Corner): Corner {
  const edge = Math.min(width - Math.abs(x), rear - z, Math.abs(x) < mill.bay.door ? width : z + rear)
  const margin = 1 - f.shade * Math.max(0, 1 - edge / f.fade)
  const under = Math.hypot(Math.max(0, Math.abs(x) - bench.feet), Math.max(0, bench.apron - z))
  const dim = margin * (1 - f.beamShadow * Math.max(0, 1 - under / f.skirt))
  return [dim, dim, dim]
}

function paintedBorder(bank: ReturnType<typeof facetBatch>) {
  const z = f.d * half
  const y = sill + f.fleck
  for (const sign of across) {
    const x = f.x * sign
    const base = (size: number, anchor: number, tone: Corner) =>
      bank.face([[x - size, y, anchor], [x + size, y, anchor], [x + size, y, anchor + f.d], [x - size, y, anchor + f.d]], tone)
    base(f.panel, -z, [...f.blue])
    for (const side of across) {
      const px = x + side * (f.panel + f.rim)
      bank.face([[px - f.rim, y, -z], [px + f.rim, y, -z], [px + f.rim, y, z], [px - f.rim, y, z]], f.red)
    }
    const ink = y + f.fleck
    for (let i = 0; i < f.count; i++) {
      const centre = -z + (i + half) * f.d / f.count
      bank.face([[x, ink, centre - f.stamp], [x + f.stamp, ink, centre], [x, ink, centre + f.stamp], [x - f.stamp, ink, centre]], f.cream)
    }
  }
}

export function grainFloor(m: MeshFactory, root: TransformNode) {
  const random = seededRandom(f.seed)
  const bank = facetBatch(f.repeats, wear)
  const step = lanternWater.hall.d / f.rows
  m.box(0, -f.base, 0, lanternWater.hall.w, sill + sill, lanternWater.hall.d, mill.beams, root)
  for (let k = 0; k < f.rows; k++) {
    const z = -rear + step * k
    const end = z + step - f.gap
    for (let start = -width; start < width;) {
      const run = f.min + f.run * random()
      const finish = start + run + f.min * half > width ? width : start + run
      const x = finish - f.gap
      const tone = f.light + f.scatter * random()
      const tint: Corner = [tone, tone - random() * f.blush, tone - random() * f.blush]
      bank.face([[start, sill, z], [x, sill, z], [x, sill, end], [start, sill, end]], tint, random() * width)
      start = finish
    }
  }
  paintedBorder(bank)
  const wood = createSurfaceMaterial(m.scene, 'wood', f.stock, f.surface)
  bank.mesh(m, 'Old counting room floor', wood, root)
}
