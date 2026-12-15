import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector'
import type { MeshFactory } from '../island-meshes'
import type { Point } from '../world'
import type { Snapshot } from '../protocol'
import type { StarterBuilding } from '../worlds/starter/layout/places'
import { routeContactHeight } from '../route-contact'
import { starterHouseModel } from './geometry/starter-house'
import { windowPool as p } from './geometry/rooms'
import { sashWidth } from './window-seats'
import { walkingHome } from './effects/window-light'

const sides = [-1, 1]
const half = 0.5
const xyz = 3
const rgba = 4
const { windows } = starterHouseModel
type Street = { building: StarterBuilding, house: { isLit: () => boolean } }[]

// A common receiving surface for the whole street. Never assign a point
// light or a shadow map per room. Only rewrite the buffer at a change of state.
export function lightStreet(m: MeshFactory, houses: Street) {
  const mat = new ShaderMaterial('Light through the sashes', m.scene, walkingHome, {
    attributes: ['position', 'uv', 'color'],
    uniforms: ['worldViewProjection', 'sash', 'dusk', 'viewer', 'crewA', 'crewB'],
    needAlphaBlending: true,
  })
  mat.backFaceCulling = false
  mat.disableDepthWrite = true
  const [w, h] = windows.glazing.size
  mat.setVector4('sash', new Vector4(w * half, h * half, p.sourceZ, p.sourceY))
  const positions: number[] = [], uv: number[] = [], faces: number[] = [], bulbs: number[] = []
  const lamps = houses.map(({ building, house }) => {
    const start = bulbs.length
    const a = building.heading ?? 0
    const east = Math.cos(a), south = Math.sin(a)
    const front = building.d * half
    const y = windows.heightRatio * building.h
    for (const sign of sides) {
      const opening = sashWidth(building.w)
      const centre = sign * opening.centre
      const x = building.x + centre * east - front * south
      const z = building.z - centre * south - front * east
      function add(u: number, d: number, height?: number) {
        const site = { x: x + u * east - d * south, z: z - u * south - d * east }
        positions.push(site.x, height === undefined ? routeContactHeight(site) + p.lift : y + height, site.z)
        uv.push(u / opening.scale, height === undefined ? d : -p.flag - height)
        bulbs.push(x + p.sourceZ * south, y + p.sourceY, z + p.sourceZ * east, 0)
      }
      const top = positions.length / xyz
      for (const i of sides) for (const j of sides) add(i * p.wall, p.offset, j * p.wall)
      faces.push(top, top + 1, top + sides.length, top + sides.length, top + 1, top + xyz)
      const stride = p.across + 1
      for (let i = 0; i <= p.along; i++) for (let j = 0; j <= p.across; j++) {
        const k = positions.length / xyz
        add((j / p.across - half) * p.width, i / p.along * p.length)
        if (i && j) faces.push(k, k - 1, k - stride, k - stride, k - 1, k - stride - 1)
      }
    }
    return { start, end: bulbs.length, house, lit: false }
  })
  const values = new Float32Array(bulbs)
  const batch = m.surface('Coloured light on the path', positions, faces, mat, undefined, uv)
  batch.setVerticesData(VertexBuffer.ColorKind, values, true)
  batch.freezeWorldMatrix()
  const eye = Vector3.Zero(), left = Vector3.Zero(), right = Vector3.Zero()
  function place(pos: Vector3, player?: Snapshot['players'][number]) {
    return player?.connected ? pos.set(player.x, player.y, player.z) : pos.set(0, -p.length, 0)
  }
  return (viewer: Point, dusk: number, crew?: Snapshot['players']) => {
    batch.setEnabled(dusk > 0)
    if (!dusk) return
    let dirty = false
    for (const lamp of lamps) {
      const lit = lamp.house.isLit()
      if (lit === lamp.lit) continue
      lamp.lit = lit
      for (let i = lamp.start + xyz; i < lamp.end; i += rgba) values[i] = Number(lit)
      dirty = true
    }
    if (dirty) batch.updateVerticesData(VertexBuffer.ColorKind, values)
    mat.setFloat('dusk', dusk)
    mat.setVector3('viewer', eye.set(viewer.x, 0, viewer.z))
    mat.setVector3('crewA', place(left, crew?.[0]))
    mat.setVector3('crewB', place(right, crew?.[1]))
  }
}
