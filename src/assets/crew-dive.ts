import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Skeleton } from '@babylonjs/core/Bones/skeleton'
import type { MeshFactory } from '../island-meshes'
import { divingKit as kit } from './geometry/crew-dive'
import { bindLegMesh } from './crew-knee'
import { garment, sweptDetail, type SweepPoint } from './crew-shapes'

function face(m: MeshFactory, head: TransformNode) {
  function pair(side: number) {
    const mirror = (path: readonly SweepPoint[]): SweepPoint[] => path.map(([x, y, z, a, b]) => [x * side, y, z, a, b])
    return [
      sweptDetail(m, head, 'Mask rim', kit.rubber, mirror(kit.brow), kit.browSide),
      sweptDetail(m, head, 'Mask band', kit.tape, mirror(kit.band), kit.temporal),
    ]
  }
  return [
    ...pair(-1),
    ...pair(1),
    sweptDetail(m, head, 'Breather', kit.rubber, kit.tube, kit.temporal),
    sweptDetail(m, head, 'Citrus tip', kit.trim, kit.tip, kit.temporal),
  ]
}

function fins(m: MeshFactory, legs: TransformNode[], knees: { skeleton: Skeleton }[]) {
  return legs.flatMap((leg, i) => {
    const blade = (name: string, color: string, path: typeof kit.fin | typeof kit.stripe) => {
      const mesh = garment(m, leg, name, color, path.map(([y, x, z, w, d]) => [y, i ? x : -x, z, w, d]))
      bindLegMesh(mesh, knees[i].skeleton)
      return mesh
    }
    return [blade('Teal fin', kit.blade, kit.fin), blade('Citrus stripe', kit.trim, kit.stripe)]
  })
}

export type SwimMode = 'snorkel' | 'fins'

export function borrowMask(m: MeshFactory, head: TransformNode, legs: TransformNode[], knees: { skeleton: Skeleton }[]) {
  let mask: ReturnType<typeof face> | undefined, shoes: ReturnType<typeof fins> | undefined
  let wearing: SwimMode | undefined
  return (mode?: SwimMode) => {
    if (wearing === mode) return
    wearing = mode
    if (mode) mask ??= face(m, head)
    if (mode === 'fins') shoes ??= fins(m, legs, knees)
    for (const mesh of mask ?? []) mesh.setEnabled(Boolean(mode))
    for (const mesh of shoes ?? []) mesh.setEnabled(mode === 'fins')
  }
}
