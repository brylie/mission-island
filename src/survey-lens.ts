import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { Scene } from '@babylonjs/core/scene.js'
import { walks, platforms } from './assets/geometry/curiosity.ts'
import type { Player } from './protocol.ts'
import { groundHeight } from './terrain.ts'
import { distance } from './world.ts'

const seconds = 4
const field = 0.79
const near = 0.06
const forward = 0.57

// A look through the sight belongs to the player who pressed E. Both see
// the moving brass in the world. Stepping off the stone releases the lens.
export function surveyLens(scene: Scene) {
  const { survey } = walks, { sight } = platforms
  const lens = new FreeCamera('Brass sight', new Vector3(survey.x, groundHeight(survey) + sight.rise, survey.z + forward), scene)
  lens.fov = field
  lens.minZ = near
  let end = -Infinity
  return {
    toggle(time: number) {
      end = time < end ? -Infinity : time + seconds
    },
    view(time: number, player?: Player) {
      if (time >= end) return
      if (player?.grounded && !player.seat && distance(player, survey) <= sight.tolerance) {
        scene.activeCamera = lens
        return lens
      }
      end = -Infinity
    },
  }
}
