import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Scene } from '@babylonjs/core/scene'
import { createCrew, poseCrew } from './assets/crew'
import { wardrobeStand } from './assets/geometry/wardrobe-preview'
import type { FaceExpression } from './assets/crew-expression'
import type { CrewAppearance } from './crew-appearance'
import { createIslandLighting, createMeshFactory } from './island-meshes'

const halfWidthDivisor = 2
const orbitTilt = 1.48
const mirrorKey = 0.71
const mirrorFill = 0.81
const orbitRadius = 3.15
const orbitTargetY = 0.94
const minimumOrbitRadius = 0.66
const portraitHeight = 0.275
const faceCenter = new Vector3(0, portraitHeight, 0)
const faceRadius = 0.73
const portraitAspect = 0.81
const frontAngle = Math.PI / halfWidthDivisor
const angles = { close: frontAngle, quarter: frontAngle / halfWidthDivisor, profile: 0 }
export type PortraitAngle = keyof typeof angles
const nearPlane = 0.024
const walkSpeed = 1.4
const walkStride = 0.58
const smoothing = 0.19
const maximumOrbitRadius = 4.2
const minimumOrbitTilt = 0.55
const orbitZoomSensitivity = 0.035
const millisecondsPerSecond = 1000

export function createWardrobePreview(canvas: HTMLCanvasElement, id: number) {
  const engine = new Engine(canvas, true)
  const scene = new Scene(engine)
  scene.clearColor = Color4.FromHexString('#688884ff')
  const { shadows, sunlight, sky } = createIslandLighting(scene)
  sunlight.direction.z = -Math.abs(sunlight.direction.z)
  sunlight.intensity = mirrorKey
  sky.intensity = mirrorFill
  sky.groundColor.set(mirrorKey, mirrorKey, mirrorKey)
  const meshes = createMeshFactory(scene, shadows)
  const crew = createCrew(meshes, id)
  const stand = meshes.cylinder(0, wardrobeStand.y, 0, wardrobeStand.top, wardrobeStand.bottom, wardrobeStand.height, wardrobeStand.segments, wardrobeStand.color, undefined, false)
  stand.receiveShadows = true
  const camera = new ArcRotateCamera('Wardrobe orbit', Math.PI / halfWidthDivisor, orbitTilt, orbitRadius, new Vector3(0, orbitTargetY, 0), scene)
  camera.minZ = nearPlane
  camera.lowerRadiusLimit = minimumOrbitRadius
  camera.upperRadiusLimit = maximumOrbitRadius
  camera.lowerBetaLimit = minimumOrbitTilt
  camera.upperBetaLimit = Math.PI / halfWidthDivisor
  camera.panningSensibility = 0
  camera.wheelDeltaPercentage = orbitZoomSensitivity
  camera.attachControl(canvas, false)
  const focus = new Vector3()
  let portrait = false
  function portraitRadius() {
    return faceRadius * Math.max(1, portraitAspect * engine.getRenderHeight() / Math.max(1, engine.getRenderWidth()))
  }
  const resize = new ResizeObserver(() => {
    engine.resize()
    if (portrait) camera.radius = portraitRadius()
  })
  resize.observe(canvas)
  let walking = false
  const started = performance.now()
  engine.runRenderLoop(() => {
    const time = (performance.now() - started) / millisecondsPerSecond
    crew.blink(time)
    if (portrait) {
      // Hold the listener's attention so the idle hand stays away from the face.
      poseCrew(crew, 0, 0, false, undefined, 0, 1, 0, false, false, { interest: 1 })
      Vector3.TransformCoordinatesToRef(faceCenter, crew.head.pivot.computeWorldMatrix(true), focus)
      camera.target.copyFrom(focus)
    }
    else poseCrew(crew, time * walkSpeed, walking ? walkStride : 0, false, undefined, 0, smoothing)
    scene.render()
  })
  return {
    show(appearance: CrewAppearance) {
      crew.setAppearance(appearance)
    },
    walk(value: boolean) { walking = value },
    expression(value: FaceExpression) {
      if (value !== crew.beat.expression) crew.beat.shySince = value === 'shy' ? crew.beat.time : undefined
      crew.beat.expression = value
    },
    view(rear: boolean, angle?: PortraitAngle) {
      portrait = Boolean(angle)
      camera.radius = portrait ? portraitRadius() : orbitRadius
      camera.target.set(0, orbitTargetY, 0)
      camera.inertialRadiusOffset = camera.inertialAlphaOffset = camera.inertialBetaOffset = 0
      camera.alpha = angle ? angles[angle] : rear ? -frontAngle : frontAngle
      camera.beta = portrait ? frontAngle : orbitTilt
    },
    dispose() {
      resize.disconnect()
      engine.dispose()
    },
  }
}
