import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { cloud } from './brushed'
import { cut } from './geometry/crew-clothing'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MeshFactory } from '../island-meshes'
import { hairColors, type CrewAppearance } from '../crew-appearance'
import { spectacles } from './spectacles'
import type { createCrewHead } from './crew-head'
import { crewHeadFit } from './geometry/crew-face'
import { salon as s } from './geometry/salon'
import { sweptDetail } from './crew-shapes'
import { whiskers } from './whiskers'

type Head = ReturnType<typeof createCrewHead>
const front = [0, 0, 1] as const
const across = [1, 0, 0] as const

function locks(m: MeshFactory, parent: TransformNode, style: CrewAppearance['hair'], color: string) {
  const moving: TransformNode[] = []
  if (style !== 'plaits' && style !== 'tail' && style !== 'puff') return moving
  const shadow = m.paint(Color3.FromHexString(color).scale(s.shade).toHexString())
  for (const side of style === 'tail' ? [1] : [-1, 1]) {
    const root = new TransformNode('Nape', m.scene)
    root.parent = parent
    root.position.set(...s.roots[style] as [number, number, number])
    root.position.x *= side
    moving.push(root)
    if (style === 'puff') cloud(m, root, color)
    else if (style === 'plaits') {
      for (const strand of [-1, 1]) {
        const braid = sweptDetail(m, root, 'Interlaced locks', color, s.plait.map(([x, y, z, w, d], i) => [side * x + strand * s.tuft * Math.sin(i) * w / s.rx, y, z + strand * s.tuft * Math.cos(i) * w / s.rx, w * s.spec, d * s.spec]), front)
        if (strand === 1)braid.material = shadow
      }
      m.sphere(...s.tie, s.glint, root)
    }
    else sweptDetail(m, root, 'Ponytail', color, s.tail, across)
  }
  return moving
}

export function fittingsFor(m: MeshFactory, head: Head, body: TransformNode) {
  let details: TransformNode | undefined, frames: TransformNode | undefined, moving: TransformNode[] = []
  function fit(a: CrewAppearance) {
    for (const mesh of details?.getChildMeshes() ?? [])m.shadows.removeShadowCaster(mesh, false)
    details?.dispose()
    frames = undefined
    const root = details = new TransformNode('Personal details', m.scene)
    root.parent = head.pivot
    const [x, y, z] = crewHeadFit.scale, [w, h] = s.face[a.face ?? 'oval']
    const width = cut.width * s.build[a.build ?? 'medium']
    // Grow around the hip joint. Keep the legs, ground plane and face proportions independent.
    const height = s.stature[a.stature ?? 'medium']
    const depth = cut.depth * s.chest[a.build ?? 'medium']
    body.scaling.set(width, height, depth)
    head.pivot.scaling.set(x * w / width, y * h / height, z / depth)
    const shade = hairColors[a.hairColor ?? 'chestnut']
    moving = locks(m, root, a.hair, shade)
    whiskers(m, root, a, shade)
    if (a.glasses && a.glasses !== 'none')frames = spectacles(m, root, a)
  }
  function air(time: number, motion: number, wet: number) {
    for (const [i, lock] of moving.entries()) {
      const sway = (s.hang + s.swing * motion) * (1 - wet * s.damp)
      lock.rotation.x = sway * Math.sin(time * s.flutter + i)
      lock.rotation.z = sway * Math.cos(time * s.rhythm + i)
    }
  }
  function headwear(masked: boolean, style: CrewAppearance['hair'], gatherPuffs: boolean) {
    frames?.setEnabled(!masked)
    if (style !== 'puff') return
    for (const lock of moving) lock.position.y = gatherPuffs ? s.puffUnderHat : s.roots.puff[1]
  }
  return { fit, air, headwear }
}
