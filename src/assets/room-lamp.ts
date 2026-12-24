import type { Light } from '@babylonjs/core/Lights/light'
import type { Node } from '@babylonjs/core/node'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Point } from '../world'

function bodyOf(mesh: AbstractMesh) {
  let top: Node = mesh
  while (top.parent) top = top.parent
  return top as TransformNode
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
    light.includedOnlyMeshes = [...others, ...lit.flatMap((body) => bodies!.get(body)!)]
  }
}
