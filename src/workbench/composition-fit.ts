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
  function applyFit(radius: number, ratio: number) {
    camera.radius = radius * ratio
    camera.upperRadiusLimit = Math.max(camera.upperRadiusLimit ?? 0, camera.radius)
  }
  function restoreRadius({ radius, viewportFit }: CameraState) {
    // Older links and explicit camera commands use absolute distances.
    const maximum = Math.max(1, aspect / studioCamera.fit.minAspect, room?.limit ?? 1)
    if (entry.composition && typeof viewportFit === 'number' && viewportFit >= 1 && viewportFit <= maximum) {
      applyFit(radius, factor() / viewportFit)
    }
    else camera.radius = radius
  }
  if (entry.composition) {
    let previous = factor()
    const observer = engine.onResizeObservable.add(() => {
      const current = factor()
      applyFit(camera.radius, current / previous)
      previous = current
    })
    camera.onDisposeObservable.add(() => engine.onResizeObservable.remove(observer))
  }
  return { factor, restoreRadius, fov: entry.composition?.fov ?? studioCamera.fov }
}

// Measure the destination fit after the inspector and geometry readout settle.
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
