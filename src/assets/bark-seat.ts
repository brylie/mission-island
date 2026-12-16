import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { plantMatrix } from '../plant-matrix.ts'
import { plantTemplateOptions, type Planting } from '../worlds/starter/highwood-planting.ts'
import { shrubGrowth } from './geometry/shrub-species.ts'
import type { TreeTemplateOptions } from './trees/tree-catalog.ts'
import { generateTreeGeometry } from './trees/tree-geometry.ts'

const triangle = 3
const quad = 2
const top = 0.25

// The first faces in growLog are the bowed, tapered bark. Faceting
// duplicates vertices in a,c,b / b,c,d order. Sample those triangles
// directly, before applying exactly the same tilt and seat as the tree.
export function barkSeat(plant: Planting) {
  const { bark } = generateTreeGeometry(plantTemplateOptions(plant, 'near') as TreeTemplateOptions)
  const { logRings, logSides } = shrubGrowth
  const transform = plantMatrix(plant)
  return (along: number, across: number) => {
    const x = along * logRings, y = top * logSides + across
    const u = x - Math.floor(x), v = y - Math.floor(y)
    const second = u + v > 1
    const face = (Math.floor(x) * logSides + Math.floor(y)) * quad + Number(second)
    const index = face * triangle * triangle
    const corner = (n: number) => Vector3.FromArray(bark.positions, index + n * triangle)
    const a = corner(0), b = corner(1), c = corner(quad)
    const p = second
      ? a.scale(1 - u).add(b.scale(1 - v)).add(c.scale(u + v - 1))
      : a.scale(1 - u - v).add(b.scale(u)).add(c.scale(v))
    return Vector3.TransformCoordinates(p, transform)
  }
}
