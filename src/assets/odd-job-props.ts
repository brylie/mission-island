import type { MeshFactory } from '../island-meshes'
import type { createCrew } from './crew'
import type { OddLoad } from '../odd-jobs'
import { hangOddLoad } from './crew-reach'
import { groundHeight } from '../terrain'
import type { Point } from '../world'
import { assembly } from './garden-room'
import { oddPropModels, type PropPart } from './geometry/odd-jobs'

export type OddProp = keyof typeof oddPropModels
const roundSides = 12
const ballSegments = 6

function part(m: MeshFactory, root: Parameters<Parameters<typeof assembly>[2]>[0], { shape, at, size, color, turn }: PropPart) {
  const mesh = shape === 'box'
    ? m.box(...at, ...size, color, root)
    : shape === 'round' ? m.cylinder(...at, ...size, roundSides, color, root) : m.sphere(...at, ...size, color, root, true, ballSegments)
  if (turn) mesh.rotation.set(...turn)
}

export function oddProp(m: MeshFactory, kind: OddProp) {
  const root = assembly(m, 'Odd job ' + kind, (root) => {
    for (const piece of oddPropModels[kind]) part(m, root, piece)
  })
  root.setEnabled(false)
  return {
    root,
    place(at: Point, heading: number) {
      root.position.set(at.x, groundHeight(at), at.z)
      root.rotation.y = heading
      root.setEnabled(true)
    },
    // Hang it upright from the free hand, so a partner can see who has the bucket.
    hang(load: OddLoad, { root: carrier, hands: [, free] }: Pick<ReturnType<typeof createCrew>, 'root' | 'hands'>) {
      hangOddLoad(root, load, free, carrier.rotation.y)
      root.setEnabled(true)
    },
  }
}
