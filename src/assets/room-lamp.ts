import type { Light } from '@babylonjs/core/Lights/light'
import type { Node } from '@babylonjs/core/node'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Point } from '../world'

function bodyOf(mesh: AbstractMesh) {
  let top: Node = mesh
  while (top.parent) top = top.parent
  return top as TransformNode
}

const lightSlots = 4

// A mesh lists its lights in the order they reached it, whatever their priority.
// After dark the nearest street lamp gets there first, even through a wall, and
// would leave the lamp of the room in fifth place.
function claimSlot(light: Light, { lightSources }: AbstractMesh) {
  const at = lightSources.indexOf(light)
  if (at < lightSlots) return
  lightSources.splice(at, 1)
  lightSources.splice(lightSlots - 1, 0, light)
}

// Each material takes four lights. The sky, sun and moon hold three, so only one
// room can light a crewmate at a time. A lamp gives its slot back when they leave.
export function crewLamp(light: Light) {
  let bodies: Map<TransformNode, AbstractMesh[]> | undefined
  let known: readonly AbstractMesh[] | undefined
  let lit: TransformNode[] = []
  return (near: boolean, figures?: readonly AbstractMesh[], inside: (at: Point) => boolean = () => true) => {
    if (!figures) return
    if (known !== figures || !bodies) {
      known = figures
      bodies = new Map()
      for (const mesh of figures) {
        const body = bodyOf(mesh)
        const parts = bodies.get(body)
        if (parts) parts.push(mesh)
        else bodies.set(body, [mesh])
      }
    }
    const next = near ? [...bodies.keys()].filter(({ position }) => inside(position)) : []
    if (next.length === lit.length && next.every((body, i) => body === lit[i])) return
    lit = next
    const others = light.includedOnlyMeshes.filter((mesh) => !figures.includes(mesh))
    const guests = lit.flatMap((body) => bodies!.get(body)!)
    light.includedOnlyMeshes = [...others, ...guests]
    for (const mesh of guests) claimSlot(light, mesh)
  }
}
