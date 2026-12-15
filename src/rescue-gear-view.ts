import type { Point } from './world'
import { localBeam } from './local-beam'
import { SpotLight } from '@babylonjs/core/Lights/spotLight'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Scene } from '@babylonjs/core/scene'
import { flashlightModel, rescueGearScale } from './assets/geometry/rescue-gear'
import type { Snapshot } from './protocol'

// A held flashlight casts a beam ahead: bright at night, faint by day.
export function createFlashlightBeams(scene: Scene, items: readonly { node: TransformNode }[], kinds: readonly string[]) {
  const { beam, lens } = flashlightModel
  const beams = kinds.flatMap((kind, id) => {
    if (kind !== 'flashlight') return []
    const light = new SpotLight('Flashlight beam', new Vector3(0, lens.y * rescueGearScale, beam.z * rescueGearScale), Vector3.Forward(), beam.angle, beam.exponent, scene)
    light.parent = items[id].node
    light.diffuse = Color3.FromHexString(beam.color)
    light.range = beam.range
    light.setEnabled(false)
    return [{ id, light }]
  })
  return (state: Snapshot | undefined, nightStrength: number, eye: Point) => {
    for (const { id, light } of beams) {
      const item = state?.items[id]
      const held = item && item.holder !== null && !state.players.find((player) => player.id === item.holder)?.seat
      // By day the beam is too faint to see, so it only lights from dusk.
      const reach = held && item ? localBeam(item, eye, beam.range) : 0
      const active = reach > 0 && nightStrength > beam.minimumNight
      if (light.isEnabled(false) !== active) light.setEnabled(active)
      light.intensity = beam.nightIntensity * nightStrength * reach
    }
    return beams.some(({ light }) => light.isEnabled())
  }
}
