// Slender field cups share the folded lobes of the hand-sized clearing
// flowers. Every vertex of one plant has the same root for wind and feet.
import { wildflowerMeadowGeometry as g } from './geometry/wildflower-meadow.ts'
import { addTube, emptyMesh, type Vec3 } from './trees/tree-mesh.ts'
import { blendColor } from './trees/tree-kit.ts'
import { lobe } from './trees/flower-head.ts'
import type { blades } from './understory.ts'
import { canGrow } from './floor-community.ts'
import { starterWildflowerMeadows } from '../worlds/starter/layout/wildlife.ts'
import { starterFireSites } from '../worlds/starter/layout/fire-sites.ts'
import { beachHasSand } from '../worlds/starter/beach-landforms.ts'
import { coastRadius, coastalSurface, groundHeight, waterLevel } from '../terrain.ts'
import { seededRandom } from '../seeded-random.ts'
import { distance } from '../world.ts'
import { pastureCell } from '../simulation/turf.ts'

const tau = Math.PI + Math.PI
const half = 0.5
const xyz = 3

function sprig(out: ReturnType<typeof blades>, root: Vec3, angle: number, height: number) {
  const mesh = emptyMesh()
  const at = (bearing: number, span: number, rise: number): Vec3 => [root[0] + Math.cos(bearing) * span, root[1] + rise, root[2] + Math.sin(bearing) * span]
  const rake = height * g.lean
  const head = at(angle, rake, height)
  const elbow = at(angle, rake * g.bend, height * half)
  addTube(mesh, [{ point: root, radius: g.width }, { point: elbow, radius: g.width }, { point: head, radius: g.throat }], {
    sides: g.sides,
    color: (_i, along) => blendColor(g.stem, g.leaf, along / height),
  })
  for (const sign of [-1, 1]) {
    const turn = angle + sign * g.skew
    lobe(mesh, [elbow[0] + Math.cos(turn) * g.twig, elbow[1], elbow[2] + Math.sin(turn) * g.twig], {
      angle: turn,
      edges: g.sides,
      span: g.blade,
      tint: g.leaf,
      lift: height * g.curl,
      fold: g.fold,
    })
  }
  for (let i = 0; i < g.petals; i++) {
    const a = angle + i * tau / g.petals
    const lift = g.rim + g.crimp * Math.sin(a)
    const tint = blendColor(g.butter, g.cream, half + half * Math.cos(angle + a))
    lobe(mesh, [head[0] + Math.cos(a) * g.lip, head[1], head[2] + Math.sin(a) * g.lip], {
      angle: a,
      edges: g.edges,
      span: g.petal,
      tint,
      lift,
      fold: -g.crimp,
    })
  }
  lobe(mesh, head, { span: g.centre, angle, edges: g.edges, tint: g.pollen, lift: g.crimp })
  const offset = out.positions.length / xyz
  for (const index of mesh.indices) out.indices.push(offset + index)
  out.positions.push(...mesh.positions)
  out.colors.push(...mesh.colors)
  for (let i = 0; i < mesh.positions.length; i += xyz) out.roots.push(...root)
}

export function inFlowerMargin(p: { x: number, z: number }) {
  return starterFireSites.some((site) => distance(p, site) < g.margin)
}

export function meadowCups(out: ReturnType<typeof blades>) {
  const { seed, patches, samplesPerPatch, patchWidthM, patchDepthM, inlandLimit } = starterWildflowerMeadows
  const random = seededRandom(seed)
  for (const [x, z] of patches) {
    for (let i = 0; i < samplesPerPatch; i++) {
      const p = { x: x + (random() - half) * patchWidthM, z: z + (random() - half) * patchDepthM }
      const angle = random() * tau
      const height = g.height.minimum + random() * g.height.variation
      if (coastRadius(p) > inlandLimit || !canGrow(p) || pastureCell(p) >= 0 || beachHasSand(coastalSurface(p))) continue
      if (inFlowerMargin(p)) continue
      const y = groundHeight(p)
      if (y > waterLevel) sprig(out, [p.x, y - g.sink, p.z], angle, height)
    }
  }
}
