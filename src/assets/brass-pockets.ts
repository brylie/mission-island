import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { printShop as f } from './geometry/penny-post'
import { brassModel as b, brassPockets } from './geometry/seabrook-post'
import { quarterTurnRadians } from '../math/angles'
import type { MeshFactory } from '../island-meshes'
import { nextRound, postGuide } from '../island-post'
import type { Snapshot } from '../protocol'

export function villagePost(m: MeshFactory) {
  const pockets = Object.entries(brassPockets).map(([id, site]) => {
    const root = new TransformNode('Brass mail pocket', m.scene)
    root.position.set(site.x, b.y, site.z)
    root.rotation.y = site.facing * quarterTurnRadians
    m.box(0, 0, 0, ...b.slot, b.paint, root)
    m.box(0, b.sill, 0, ...b.lid, b.brass, root).rotation.x = b.angle
    m.box(0, b.opening, -b.projection, ...b.flap, b.brass, root)
    m.box(0, -b.opening, -b.projection, ...b.handle, b.brass, root)
    m.batchModel(root)
    const flag = new TransformNode('Village letter', m.scene)
    flag.position.copyFrom(root.position)
    flag.rotation.copyFrom(root.rotation)
    m.box(0, b.delivery, 0, ...b.card, b.letter, flag, false).rotation.z = b.tilt
    const seal = m.box(f.stampX, f.stampY, f.stampZ, ...f.stamp, f.rust, flag, false)
    seal.rotation.z = b.tilt
    return { id, flag, seal }
  })
  return (state?: Snapshot) => {
    const active = state && postGuide(state)
    const route = state && nextRound(state)
    const next = active?.target ?? (!state || route ? 'post' : undefined)
    for (const { id, flag, seal } of pockets) {
      flag.setEnabled(id === next)
      seal.setEnabled(route === 'shipyard' && id === next)
    }
  }
}
