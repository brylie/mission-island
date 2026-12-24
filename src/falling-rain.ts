import { Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import type { Scene } from '@babylonjs/core/scene'
import { islandAtmosphere } from './assets/recipes/island-atmosphere'
import { showerShader } from './assets/effects/shower'
import { windAt } from './island-wind'
import { fold } from './assets/geometry/sky-fold'
import { atFold } from './sky-fold'
import { groundHeight } from './terrain'
import { millShelter } from './mill-hall'
import { nearestRoom, walkInRooms } from './walk-in-rooms'
import { seededRandom } from './scenery'

export interface RainRoof { x: number, y: number, z: number, width: number, depth: number, ridge?: number }

const { rain } = islandAtmosphere
const half = 0.5
const corners = [[-1, 0], [1, 0], [-1, 1], [1, 1]]
const [left, right, bottomLeft, bottomRight] = corners.keys()
const quad = [left, right, bottomLeft, right, bottomRight, bottomLeft]

// Seed the volume once. The shader receives the same initial conditions
// in both seats and in a Workbench replay, including when seeking in time.
function seedRain() {
  const data = new VertexData()
  const pick = seededRandom(rain.seed)
  const positions = [], uvs = [], indices = []
  for (let i = 0; i < rain.count; i++) {
    const x = pick(), y = pick(), z = pick()
    for (const [side, along] of corners) {
      positions.push(x, y, z)
      uvs.push(side, along)
    }
    for (const vertex of quad) indices.push(i * corners.length + vertex)
  }
  data.positions = positions
  data.uvs = uvs
  data.indices = indices
  return data
}

export function fallingRain(scene: Scene, roof: RainRoof = millShelter) {
  const material = new ShaderMaterial('Passing shower', scene, showerShader, {
    attributes: ['position', 'uv'],
    uniforms: ['viewProjection', 'volume', 'shelter', 'observer', 'shower', 'eave', 'rainTint', 'viewSize'],
    needAlphaBlending: true,
  })
  material.backFaceCulling = false
  material.disableDepthWrite = true
  const mesh = new Mesh('Rain', scene)
  seedRain().applyToMesh(mesh)
  mesh.material = material
  mesh.isPickable = false
  mesh.alwaysSelectAsActiveMesh = true
  const engine = scene.getEngine()
  const screen = Vector4.Zero(), intensity = Vector4.Zero(), tint = Vector3.Zero()
  material.setVector4('volume', new Vector4(rain.width, rain.span, rain.floorOffset, rain.fallSpeed))
  const shelf = atFold(fold.brow)
  const shelter = new Vector4(roof.x, roof.z, roof.width * half, roof.depth * half)
  const ledge = new Vector4(shelf.x, shelf.z, shelf.w * half, shelf.d * half)
  const houses = walkInRooms.map(({ building: { x, z, w, d, h } }) => ({ x, z, h, cover: new Vector4(x, z, w * half, d * half) }))
  return (amount: number, time: number, clock: number, eye: Vector3, light: number) => {
    mesh.setEnabled(amount > rain.activation)
    if (!mesh.isEnabled()) return
    // One roof at a time stays dry, so it is the one nearest the lens.
    const next = houses[walkInRooms.indexOf(nearestRoom(eye))]
    const house = Math.hypot(eye.x - next.x, eye.z - next.z) < rain.width ? next : undefined
    const remote = Math.abs(eye.x - shelf.x) < rain.width
    material.setVector4('shelter', house ? house.cover : remote ? ledge : shelter)
    material.setFloat('eave', house ? house.h : remote ? groundHeight(fold) + shelf.bottom : roof.ridge ?? roof.y)
    const gust = windAt(clock)
    const fill = rain.gloom + (1 - rain.gloom) * light
    tint.set(...rain.tint).scaleInPlace(fill)
    screen.set(engine.getRenderWidth(), engine.getRenderHeight(), rain.opacity, 0)
    intensity.set(time, amount, gust.x * rain.slant, gust.z * rain.slant)
    material.setVector3('observer', eye).setVector3('rainTint', tint)
    material.setVector4('shower', intensity).setVector4('viewSize', screen)
  }
}
