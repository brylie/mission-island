import type { CameraState, createStage } from './stage'
import type { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import type { Engine } from '@babylonjs/core/Engines/engine'
import { studioCamera } from '../assets/recipes/workbench-stage.ts'
import type { Entry, Values } from './subject'

// Keep a composed shot in frame when the inspector opens or the viewport
// rotates. Preserve the user's zoom relative to the original framing.
export function compositionFit(entry: Entry, values: Values, camera: ArcRotateCamera, engine: Engine) {
  const aspect = entry.composition?.aspect(values) ?? studioCamera.fit.aspect
  const room = entry.composition?.clearance
  const factor = () => {
    const fit = aspect / Math.max(studioCamera.fit.minAspect, engine.getAspectRatio(camera))
    // Preserve space for the fixed-size wardrobe readout and orbit hint.
    const inset = room ? Math.min(room.limit, Math.max(room.width / engine.getRenderWidth(), room.height / engine.getRenderHeight())) : 1
    return Math.max(1, fit, inset)
  }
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

// A saved composition already includes its viewport zoom. Let the inspector
// and geometry readout settle before applying that exact camera once.
export function composedView(entry: Entry, camera?: CameraState) {
  const composed = entry.composition || entry.framing
  return {
    initial: composed ? undefined : camera,
    afterLayout(engine?: Engine, stage?: ReturnType<typeof createStage>) {
      if (!composed || !camera) return
      engine?.resize()
      stage?.setCamera(camera)
    },
  }
}

// An untouched 3D view can follow a change of pose. Retain any deliberate
// orbit, pan, lens or zoom when the inspector rebuilds the same subject.
export function atPosePreset(entry: Entry, camera: ArcRotateCamera, factor: number) {
  if (!entry.framing || !entry.cameraFocus || !entry.cameraRadius) return false
  const tolerance = 0.00001
  const target = camera.target.asArray()
  return Math.abs(camera.radius - entry.cameraRadius * factor) < tolerance
    && camera.alpha === entry.angle && camera.beta === entry.cameraBeta
    && camera.fov === entry.composition?.fov
    && entry.cameraFocus.every((value, i) => Math.abs(target[i] - value) < tolerance)
}
