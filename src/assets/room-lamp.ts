import type { Light } from '@babylonjs/core/Lights/light'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Scene } from '@babylonjs/core/scene'
import type { Point } from '../world'

// One crewmate and everything they wear or carry.
export interface LampGuest { root: TransformNode, meshes: readonly AbstractMesh[] }

// A cup leaves its owner's root while it stands on a table, so the list is kept
// and not looked up again. New clothes join it when they are made. That gives the
// guest a new list, which tells the lamp to look again.
export function lampGuests(scene: Scene, crew: readonly { root: TransformNode }[]): LampGuest[] {
  const guests = crew.map(({ root }): LampGuest => ({ root, meshes: root.getChildMeshes() }))
  scene.onNewMeshAddedObservable.add((mesh) => {
    const guest = guests.find(({ root }) => mesh.isDescendantOf(root))
    if (!guest || guest.meshes.includes(mesh)) return
    guest.meshes = [...guest.meshes.filter((worn) => !worn.isDisposed()), mesh]
  })
  return guests
}

const lightSlots = 4

// A mesh lists its lights in the order they reached it, whatever their priority.
// After dark the nearest street lamp gets there first, even through a wall, and
// would leave the lamp of the room in fifth place. Call this only just after the
// lamp joined the mesh, while its shader is already due for a rebuild.
function claimSlot(light: Light, { lightSources }: AbstractMesh) {
  const at = lightSources.indexOf(light)
  if (at < lightSlots) return
  lightSources.splice(at, 1)
  lightSources.splice(lightSlots - 1, 0, light)
}

// Each material takes four lights. The sky, sun and moon hold three, so only one
// room can light a crewmate at a time. A lamp gives its slot back when they leave.
// `inside` has to be the floor that the lamp lights, or people outdoors lose the
// light they really stand in. That includes a pilot in the air above the roof.
export function crewLamp(light: Light, inside: (at: Point & { y: number }) => boolean) {
  let lit: LampGuest['meshes'][] = []
  return (near: boolean, figures?: readonly LampGuest[]) => {
    if (!figures) return
    const next = near ? figures.filter(({ root }) => inside(root.position)).map(({ meshes }) => meshes) : []
    if (next.length === lit.length && next.every((meshes, i) => meshes === lit[i])) return
    const left = new Set(lit.flat())
    const guests = next.flat()
    lit = next
    light.includedOnlyMeshes = [...light.includedOnlyMeshes.filter((mesh) => !left.has(mesh)), ...guests]
    for (const mesh of guests) claimSlot(light, mesh)
  }
}
