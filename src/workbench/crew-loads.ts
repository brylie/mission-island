import { Quaternion } from '@babylonjs/core/Maths/math.vector'
import type { createCrew } from '../assets/crew'
import { oddCarry } from '../assets/geometry/odd-jobs'
import { ringBuoyMount, toolboxMount } from '../assets/geometry/supply-props'
import { oddProp } from '../assets/odd-job-props'
import type { OddLoad } from '../odd-jobs'
import { createSupply } from '../assets/props'
import type { MeshFactory } from '../island-meshes'
import { crewGroundClearance } from '../island-render-settings'
import { uprightAtSide } from '../rescue-gear'

export const handLoads = {
  toolbox: 'Carry toolbox',
  buoy: 'Carry ring buoy',
  bucket: 'Carry sand bucket',
  feed: 'Carry feed bucket',
  kit: 'Carry first aid kit',
  parcel: 'Carry parcel',
} as const

const isOddLoad = (state: unknown): state is OddLoad => typeof state === 'string' && state in oddCarry

// Things carried in one hand, placed the way the game places them. The host sets the toolbox and ring buoy down
// from the ground, and the crew are drawn slightly above it. The view hangs odd-job things from the hand.
export function handLoad(meshes: MeshFactory, crew: ReturnType<typeof createCrew>, state: unknown) {
  if (isOddLoad(state)) {
    const prop = oddProp(meshes, state)
    return { pose: undefined, oddLoad: state, follow: () => prop.hang(state, crew) }
  }
  if (state !== 'toolbox' && state !== 'buoy') return
  const node = createSupply(meshes, state === 'buoy' ? 'ring-buoy' : state)
  const { x, y, z } = state === 'buoy' ? ringBuoyMount : toolboxMount
  node.parent = crew.root
  node.position.set(x, y - crewGroundClearance, z)
  if (state === 'buoy') {
    const upright = uprightAtSide(0)
    node.rotationQuaternion = new Quaternion(upright.x, upright.y, upright.z, upright.w)
  }
  return { pose: state === 'buoy' ? 'ring-buoy' as const : 'toolbox' as const, oddLoad: undefined, follow: () => {} }
}
