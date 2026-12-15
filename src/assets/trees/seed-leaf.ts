import { leafTiles } from '../geometry/boughs.ts'
import { brush } from '../geometry/returning-light.ts'
import { shade } from './tree-kit.ts'
import { addFrond, type MeshData, type Rgb, type Vec3 } from './tree-mesh.ts'

const { shoot: g, leaf } = brush
const half = 0.5
const reach = [0, g.start, half, g.lift, 1]

// At binocular range these are single leaves. The same solid atlas
// tile spans the blade from its buried foot to the rolled-over tip.
export function seedLeaf(mesh: MeshData, root: Vec3, theta: number, size: number, ink: Rgb) {
  const turn = Math.cos(theta * leaf.twist)
  const spine = reach.map((t) => {
    const angle = theta + t * turn * g.turn
    const radius = t * t * size * leaf.bend
    const y = t * (g.lift + turn * g.start - t * t * g.bow)
    const point: Vec3 = [
      root[0] + Math.cos(angle) * radius,
      root[1] + size * y + t * g.sink,
      root[2] + Math.sin(angle) * radius,
    ]
    const width = size * (g.tip + g.wide * Math.sin(t * Math.PI))
    return { point, width }
  })
  const edge: Vec3 = [-Math.sin(theta), turn * g.start, Math.cos(theta)]
  addFrond(mesh, spine, edge, (t) => shade(ink, g.dim + t * (1 - g.dim)), leafTiles.solid)
}
