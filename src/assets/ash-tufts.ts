import type { Point } from '../world.ts'
import type { GroundAge } from '../fire-ground.ts'
import type { RecoveryBed } from '../lookout-recovery-art'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import { brush } from './geometry/returning-light'
import { blendColor, shade } from './trees/tree-kit'
import { emptyMesh, type Vec3 } from './trees/tree-mesh'
import { lobe } from './trees/flower-head'
import { seedLeaf } from './trees/seed-leaf'
import { recoveryMesh } from './returning-light'

const { soil, ink, stem, fleck } = brush
const fullTurn = Math.PI + Math.PI
const half = 0.5
export function groundTufts(m: MeshFactory, beds: readonly RecoveryBed[], open: (point: Point) => boolean, stage: GroundAge) {
  const mesh = emptyMesh()
  const fresh = stage === 'ash'
  const young = stage === 'shoots'
  for (const bed of beds) {
    const draw = seededRandom(brush.seed + (bed.identity ?? 0))
    for (let i = 0; i < soil.sites; i++) {
      const turn = fullTurn * draw()
      const d = Math.sqrt(draw()) * soil.fill
      const x = bed.x + Math.cos(turn) * bed.rx * d, z = bed.z + Math.sin(turn) * bed.rz * d
      const rise = draw(), angle = draw() * fullTurn, tint = draw(), wind = draw()
      if (!open({ x, z })) continue
      const y = groundHeight({ x, z }) - brush.shoot.sink
      const root: Vec3 = [x, y, z]
      if (fresh || (young && (d < soil.tip || i % soil.skip === 0))) {
        const color = blendColor(ink.burnt, ink.silver, tint * soil.bleach)
        const length = soil.ash + soil.span * rise
        const along = length * half
        const alongBed = (d: number) => groundHeight({ x: x + Math.cos(angle) * d, z: z + Math.sin(angle) * d })
        const start = alongBed(-along)
        const lift = alongBed(along) - start + fleck.sit * wind
        const centre: Vec3 = [x, Math.min(start, alongBed(0) - lift * half) + fleck.sit, z]
        lobe(mesh, centre, {
          span: [along, fleck.rise, soil.fleck * fleck.scale],
          tint: color,
          angle,
          lift,
          edges: fleck.facets,
        })
        continue
      }
      const green = blendColor(ink.bent, ink.light, tint)
      const length = (soil.min + soil.height * rise) * (young ? soil.fade : 1)
      for (let j = 0; j < soil.sides; j++) seedLeaf(mesh, root, angle + j * stem.turn, length, shade(green, soil.fade + wind))
    }
  }
  return mesh.indices.length ? [recoveryMesh(m, mesh, true)] : []
}
