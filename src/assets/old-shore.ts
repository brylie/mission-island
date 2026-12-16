import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { shingle } from '../old-shore'
import { seededRandom } from '../seeded-random'
import { distance, type Point } from '../world'
import { shoreEcho } from '../worlds/starter/layout/wildlife'
import { fieldMesh } from './field-mesh'
import { spit as s } from './geometry/old-close'

const half = 0.5
const stride = 2
function seam(m: MeshFactory) {
  const random = seededRandom(s.seed)
  const mesh = fieldMesh(random)
  const root = new TransformNode('The older strand', m.scene)
  for (const beach of [false, true]) {
    for (const { x, y, z, radius: r, shell } of shingle(beach)) {
      const width = r * (s.widthMin + random() * s.fall)
      const h = r * (s.fall + half * random())
      const yaw = random() * Math.PI
      const tone = s.stone[Math.floor(random() * s.stone.length)]
      mesh.pad([x, y, z], [r, h, width], tone, yaw)
      if (!shell) continue
      const lift = y + h - random() * s.lip
      mesh.pad([x, lift, z], [r * half, s.lip, r * half], s.salt)
      for (let i = 0; i < s.whorl; i++) {
        const a = i / s.whorl * Math.PI + yaw
        const reach = r * half
        mesh.tube([[x + Math.sin(yaw) * r * s.fall, lift + s.lip, z - Math.cos(yaw) * r * s.fall, s.lip * half], [x + Math.cos(a) * reach, lift + s.lip, z + Math.sin(a) * reach, s.lip * half]], s.groove)
      }
    }
  }
  mesh.draw(m, root, 'Tide-worn stones')
  return root
}

export function oldShore(m: MeshFactory) {
  let bank: TransformNode | undefined
  return (camera: Point) => {
    const d = distance(camera, shoreEcho)
    if (d < s.far) bank ??= seam(m)
    if (bank && d > s.far + s.width * stride) {
      bank.dispose()
      bank = undefined
    }
  }
}
