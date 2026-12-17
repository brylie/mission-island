import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { crewArmClothing } from './geometry/crew-clothing.ts'
import { craft } from './geometry/crew-craft.ts'

const stride = 3
const zAxis = 2

// The palm and forearm have different parents. Span both sides of their
// shared edge to include the slope of the wrist as well as its oval section.
export function wristNormals(side: number) {
  const [, x, z, width, depth] = crewArmClothing.forearm[0]
  const [a, ax, az, aw, ad] = crewArmClothing.forearm[1]
  const [b, bx, bz, bw, bd] = craft.palm.rings[0]
  const point = Vector3.Zero()
  return (rest: ArrayLike<number>, normals: number[], arm = Matrix.IdentityReadOnly, bend = 0) => {
    const sin = Math.sin(bend), cos = Math.cos(bend)
    for (let i = 0; i < craft.palm.sides * stride; i += stride) {
      const u = (rest[i] - side * x) / width, v = (rest[i + zAxis] - z) / depth
      const dx = side * (ax - bx) + u * (aw - bw)
      const dz = az - bz + v * (ad - bd)
      const nx = u / width, nz = v / depth
      const ny = -(dx * nx + dz * nz) / (a - b)
      Vector3.TransformNormalFromFloatsToRef(nx, ny * cos - nz * sin, nz * cos + ny * sin, arm, point)
      point.normalize().toArray(normals, i)
    }
  }
}
