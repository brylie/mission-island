import type { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import type { Engine } from '@babylonjs/core/Engines/engine'
import { studioCamera } from '../assets/recipes/workbench-stage.ts'
import type { Entry, Values } from './subject'

// Keep a composed shot in frame when the inspector opens or the viewport
// rotates. Preserve the user's zoom relative to the original framing.
export function compositionFit(entry: Entry, values: Values, camera: ArcRotateCamera, engine: Engine) {
  const aspect = entry.composition?.aspect(values) ?? studioCamera.fit.aspect
  const factor = () => Math.max(1, aspect / Math.max(studioCamera.fit.minAspect, engine.getAspectRatio(camera)))
  if (entry.composition) {
    let previous = factor()
    const observer = engine.onResizeObservable.add(() => {
      const current = factor()
      camera.radius *= current / previous
      camera.upperRadiusLimit = Math.max(camera.upperRadiusLimit ?? 0, camera.radius)
      previous = current
    })
    camera.onDisposeObservable.add(() => engine.onResizeObservable.remove(observer))
  }
  return { factor, fov: entry.composition?.fov ?? studioCamera.fov }
}
