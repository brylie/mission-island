import type { Light } from '@babylonjs/core/Lights/light'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'

// Each material takes four lights. The sky, sun and moon hold three, so only one
// room can light the crew at a time. A lamp gives its slot back when they leave.
export function crewLamp(light: Light) {
  let shared = false
  return (near: boolean, figures?: readonly AbstractMesh[]) => {
    if (!figures || near === shared) return
    shared = near
    const others = light.includedOnlyMeshes.filter((mesh) => !figures.includes(mesh))
    light.includedOnlyMeshes = near ? [...others, ...figures] : others
  }
}
