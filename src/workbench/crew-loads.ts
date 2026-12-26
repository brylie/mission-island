import { Quaternion } from '@babylonjs/core/Maths/math.vector'
import type { createCrew } from '../assets/crew'
import { oddCarry } from '../assets/geometry/odd-jobs'
import { ringBuoyMount, toolboxMount } from '../assets/geometry/supply-props'
import { gearHold } from '../assets/geometry/rescue-gear'
import { oddProp } from '../assets/odd-job-props'
import type { OddLoad } from '../odd-jobs'
import { createSupply } from '../assets/props'
import type { MeshFactory } from '../island-meshes'
import { crewGroundClearance } from '../island-render-settings'
import { gearMount, uprightAtSide, type HandGear } from '../rescue-gear'

export const handLoads = {
  'toolbox': 'Carry toolbox',
  'buoy': 'Carry ring buoy',
  'bucket': 'Carry sand bucket',
  'feed': 'Carry feed bucket',
  'kit': 'Carry odd-job first aid kit',
  'parcel': 'Carry parcel',
  'radio': 'Carry radio',
  'whistle': 'Carry whistle',
  'flashlight': 'Carry flashlight',
  'first-aid': 'Carry rescue first aid kit',
  'throw-bag': 'Carry throw bag',
} as const

const isOddLoad = (state: unknown): state is OddLoad => typeof state === 'string' && state in oddCarry
const isGear = (state: unknown): state is HandGear => typeof state === 'string' && state in gearHold

// Things carried in one hand, placed the way the game places them. The host measures the toolbox, ring buoy and small
// gear from the ground, and the crew are drawn slightly above it. The view hangs odd-job things from the hand.
export function handLoad(meshes: MeshFactory, crew: ReturnType<typeof createCrew>, state: unknown) {
  if (isOddLoad(state)) {
    const prop = oddProp(meshes, state)
    return { pose: undefined, oddLoad: state, gear: undefined, follow: () => prop.hang(state, crew) }
  }
  if (isGear(state)) {
    const node = createSupply(meshes, state)
    const { x, y, z, heading, rotation } = gearMount(state)
    node.parent = crew.root
    node.position.set(x, y - crewGroundClearance, z)
    if (rotation) node.rotationQuaternion = new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w)
    else node.rotation.y = heading
    return { pose: 'gear' as const, gear: state, oddLoad: undefined, follow: () => {} }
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
  return { pose: state === 'buoy' ? 'ring-buoy' as const : 'toolbox' as const, oddLoad: undefined, gear: undefined, follow: () => {} }
}
