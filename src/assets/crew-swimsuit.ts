import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { crewSwimsuit } from './geometry/crew-swimwear'
import { crewHips } from './geometry/crew-hips'
import { fittedHips, hipPattern } from './crew-hips'

const { sides } = crewHips
const { torso, bib, strap } = crewSwimsuit
const diameter = 2
const half = sides / diameter

export function createSwimsuit(meshes: MeshFactory, root: TransformNode, legs: TransformNode[], color: string) {
  const pattern = hipPattern(true)
  const { band, ring, vertex, indices } = pattern
  let lower = pattern.lower
  for (const [y, width, depth, z] of torso) {
    const upper = ring((u, v) => vertex(width * u, y, z + depth * v))
    band(lower, upper)
    lower = upper
  }

  // Follow the bib out from its scooped center, across the strap roots and down the armhole.
  const neckline = ring((u, v, i) => {
    const [x, y, front, back] = bib[Math.min(i % half, half - i % half)]
    return vertex(Math.sign(u) * x, y, v > 0 ? front : back)
  })
  band(lower, neckline)
  for (const side of [-1, 1]) {
    const at = (i: number) => neckline[(sides + side * i) % sides]
    let inner = at(strap.front[0]), outer = at(strap.front[1])
    // Cross the sloping collarbone and return to the same vertices on the back bib.
    const rows = strap.profile.map(([innerY, innerZ, outerY, outerZ]) =>
      [vertex(side * strap.innerX, innerY, innerZ), vertex(side * strap.outerX, outerY, outerZ)])
    for (const [nextInner, nextOuter] of [...rows, [at(strap.back[0]), at(strap.back[1])]]) {
      const quad = [inner, nextInner, outer, outer, nextInner, nextOuter]
      indices.push(...(side > 0 ? quad : quad.reverse()))
      inner = nextInner
      outer = nextOuter
    }
  }

  return fittedHips(meshes, root, legs, color, 'Fitted one-piece swimsuit', pattern)
}
