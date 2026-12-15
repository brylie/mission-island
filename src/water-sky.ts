import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { Scene } from '@babylonjs/core/scene'
import type { lanternMoon } from './lantern-moon'

// One shared celestial frame per scene. No reflection camera or spare
// texture target. Unlit previews have no lunar contribution by default.
const skies = new WeakMap<Scene, ReturnType<typeof makeSky>>()
function makeSky() {
  return { direction: Vector3.Up(), tint: Color3.Black(), sun: Vector3.Up(), light: 0, phase: 0, strength: 0 }
}
export function shareSky(scene: Scene, moon: ReturnType<typeof lanternMoon>, sun: Vector3) {
  const sky = skies.get(scene) ?? makeSky()
  sky.direction.set(moon.x, moon.y, moon.z)
  sky.sun.copyFrom(sun)
  sky.tint.set(moon.tint[0], moon.tint[1], moon.tint[2])
  sky.light = moon.light
  sky.phase = moon.phase
  sky.strength = moon.strength
  skies.set(scene, sky)
}

export const moonUniforms = ['moonDirection', 'moonTint', 'moonLight', 'moonPhase', 'moonStrength', 'skySun']
const unlit = makeSky()
export function sunInWater(scene: Scene) {
  return (skies.get(scene) ?? unlit).sun
}
export function copySky(scene: Scene, material: ShaderMaterial) {
  const sky = skies.get(scene) ?? unlit
  material.setVector3('moonDirection', sky.direction)
  material.setColor3('moonTint', sky.tint)
  material.setFloat('moonLight', sky.light)
  material.setFloat('moonPhase', sky.phase)
  material.setFloat('moonStrength', sky.strength)
  material.setVector3('skySun', sky.sun)
}
