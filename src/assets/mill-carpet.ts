import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { waterLead as w } from './geometry/moss-bank'
import { groundHeight } from '../terrain'
import { distance, type Point } from '../world'
import { smoothstep } from '../math/smoothstep'
import { seededRandom } from '../seeded-random'

const { carpet: mat } = w
const half = 0.5
const across = mat.grid + 1
const channels = 4
const white = '#ffffff'

type Seat = Point & { y: number }

// One soft, terrain-following surface. Leave a small level crown under the
// bird's feet. Keep edge noise out of the landing so both poses can use it.
export function makeBank(m: MeshFactory, island: TransformNode, bed: Point, landing?: Seat) {
  const pos: number[] = [], indices: number[] = [], noise: number[] = []
  const random = seededRandom(mat.seed + Math.floor(bed.x))
  const pad = (u: number) => u / mat.grid / half - 1
  const support = (p: Point) => landing ? smoothstep((distance(landing, p) - mat.boot) / mat.fringe) : 1
  for (let j = 0; j < across; j++) {
    for (let i = 0; i < across; i++) {
      const u = pad(i), v = pad(j)
      const x = bed.x + u * mat.width, z = bed.z + v * mat.depth
      const d = Math.hypot(u, v)
      const edge = smoothstep((d - mat.skirt + random() * mat.grit) / mat.edge)
      const folds = Math.sin(mat.swale * u + Math.sin(v * mat.rib)) * Math.cos(v * mat.swale)
      const roll = random() * mat.grit + mat.swell * folds
      const deep = mat.min + mat.height * roll
      const above = groundHeight({ x, z }) + deep - edge * mat.height
      const a = support({ x, z })
      pos.push(x, above * a + (landing?.y ?? above) * (1 - a), z)
      noise.push(roll)
      if (!i || !j) continue
      const next = j * across + i
      indices.push(next - across - 1, next - across, next, next, next - 1, next - across - 1)
    }
  }
  const mesh = m.surface('Seepage ledge', pos, indices, white, island)
  const palettes = [[w.dry, w.soil], [w.wet, w.silt], w.moss]
  const colours = palettes.map((entry) => {
    const tints = entry.map((tone) => Color3.FromHexString(tone))
    const rgb = []
    for (const value of noise) {
      const a = tints[Math.floor(random() * tints.length)]
      const tone = mat.base + value * mat.fleck + random() * mat.grit
      rgb.push(a.r * tone, a.g * tone, a.b * tone, 1)
    }
    return rgb
  })
  let last = -1
  return (stage: number) => {
    if (last !== stage) mesh.setVerticesData(VertexBuffer.ColorKind, colours[stage], false, channels)
    last = stage
  }
}
