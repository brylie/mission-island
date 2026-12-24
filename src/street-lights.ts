import { SpotLight } from '@babylonjs/core/Lights/spotLight.js'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js'
import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { createStreetLamp, type MountLamp } from './assets/street-lamp.ts'
import type { MeshFactory } from './island-meshes.ts'
import { lampPosts as posts } from './worlds/starter/sites.ts'
import { groundHeight } from './terrain.ts'
import { distance } from './world.ts'
import type { Point } from './world.ts'

const streetPriority = -2
const lightRange = 8.6
const beamAngle = 3.075
const tilt = 0.235
const skirt = 1.2
const spill = 14
const nearestLampSearchRadius = 26
const minimumNightStrength = 0.04
const nightIntensity = 1.27
const workIntensity = 1.84

export function createStreetLights(meshes: MeshFactory) {
  const { scene, paint } = meshes
  const fill = new SpotLight('Nearest street lamp', Vector3.Zero(), Vector3.Down(), beamAngle, skirt, scene)
  fill.shadowEnabled = false
  fill.renderPriority = streetPriority
  fill.diffuse = Color3.FromHexString('#ffcc88')
  fill.range = lightRange
  fill.setEnabled(false)
  const glass = paint('#fff0c9')
  const street = { glow: paint('#ffe2a2', true), intensity: nightIntensity, direction: new Vector3(0, -1, tilt).normalize() }
  const lens = new StandardMaterial('Work lamp glass', scene)
  lens.disableLighting = true
  lens.emissiveColor = Color3.FromHexString('#ffe2a2')
  const work = { glow: lens, intensity: workIntensity, direction: Vector3.Down() }
  const bulbs = new TransformNode('Streetlamp bulbs', scene)
  const lamps = posts.map((point: Point) => ({
    point,
    globe: createStreetLamp(meshes, { ...point, y: groundHeight(point) }, glass, bulbs),
    light: street,
  }))
  let lit = false
  const mount: MountLamp = (root, point, support) => {
    // A site can come into view for the first time after sunset.
    lamps.push({ point, globe: createStreetLamp(meshes, point, lit ? work.glow : glass, root, support), light: work })
  }
  function update(camera: Point, strength: number, reserved: boolean) {
    let nearest = -1
    let range = nearestLampSearchRadius
    for (const [index, lamp] of lamps.entries()) {
      const gap = distance(lamp.point, camera)
      if (gap >= range) continue
      nearest = index
      range = gap
    }
    const night = strength > minimumNightStrength
    if (lit !== night) {
      lit = night
      for (const { globe, light } of lamps) globe.material = lit ? light.glow : glass
    }
    const active = !reserved && night && nearest >= 0
    if (fill.isEnabled() !== active) fill.setEnabled(active)
    if (!active) return
    const { globe, light } = lamps[nearest]
    fill.position.copyFrom(globe.position)
    fill.direction.copyFrom(light.direction)
    fill.intensity = strength * light.intensity * Math.min(1, (nearestLampSearchRadius - range) / spill)
  }
  return { mount, update }
}
