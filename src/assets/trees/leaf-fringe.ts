import { leafFringe as look } from '../geometry/leaflet.ts'
import { addFrond, type MeshData, type Vec3 } from './tree-mesh.ts'
import { shade, type FoliagePad } from './tree-kit.ts'
import { between, centered, type Stream } from './tree-catalog.ts'

const turn = Math.PI + Math.PI
const stripTriangles = 4
const half = 0.5

// Leave the inner volumes intact. Overhanging sprays break up the hard boundary
// on the sky side of each bough. A separate seed leaves the branches unchanged.
export function addSprays(mesh: MeshData, pads: FoliagePad[], remaining: number, random: Stream, needles: boolean, spiked = false) {
  const count = Math.min(look.branchlets, Math.floor(remaining / (stripTriangles * pads.length)))
  for (const { center: [x, y, z], radius: [rx, ry, rz], color } of pads) {
    for (let i = 0; i < count; i++) {
      const a = (i + random()) * turn / count
      const h = look.low + (look.high - look.low) * random()
      const along = Math.sqrt(1 - h * h) * look.root
      const p: Vec3 = [x + Math.sin(a) * along * rx, y + ry * h, z + Math.cos(a) * along * rz]
      const b = a + centered(random, look.turn)
      const length = between(random, look.length) * (spiked ? look.juniper.reach : 1) * Math.min((rx + rz) * half, look.reach)
      const up = h + centered(random, look.lean) + (spiked ? look.juniper.rise : needles ? -look.conifer.fall : 0)
      const end: Vec3 = [p[0] + Math.sin(b) * length, p[1] + up * length, p[2] + Math.cos(b) * length]
      const edge: Vec3 = [Math.cos(b), centered(random, look.turn), -Math.sin(b)]
      const tone = look.light + h * look.shadow
      const { width, tip } = needles ? look.conifer : look
      addFrond(mesh, [{ point: p, width: width * length }, { point: end, width: tip * length }], edge, (t) => shade(color, tone * (look.shadow + t * half)))
    }
  }
}
