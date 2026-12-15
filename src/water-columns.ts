import { Camera } from '@babylonjs/core/Cameras/camera'
import { Constants } from '@babylonjs/core/Engines/constants'
import { EffectWrapper } from '@babylonjs/core/Materials/effectRenderer'
import { ThinTexture } from '@babylonjs/core/Materials/Textures/thinTexture'
import { Matrix, type Vector3 } from '@babylonjs/core/Maths/math.vector'
import { PostProcess } from '@babylonjs/core/PostProcesses/postProcess'
import { postprocessVertexShader } from '@babylonjs/core/Shaders/postprocess.vertex'
import type { Scene } from '@babylonjs/core/scene'
import { refractLight, lightInWater } from './assets/effects/sea-window'
import { waterShafts as recipe } from './assets/recipes/island-atmosphere'

// Use the colour pass's existing depth. Never render a second view of
// the island. Allocate only when a swimmer first goes under in sunlight.
export function lightColumns(scene: Scene, full: boolean) {
  const engine = scene.getEngine()
  const taps = full ? recipe.high : recipe.low
  const effectWrapper = new EffectWrapper({
    name: 'Shafts under the waves',
    engine,
    vertexShader: postprocessVertexShader.shader,
    fragmentShader: lightInWater.replace('/* sunlight */', refractLight).replace('/* samples */', String(taps)),
    useAsPostProcess: true,
    uniforms: ['inverseViewProjection', 'eye', 'skySun', 'time', 'surfaceY', 'strength'],
    samplers: ['sceneDepth'],
  })
  const pass = new PostProcess('Daylight in water', 'waterColumns', { engine, effectWrapper })
  pass.samples = full ? Math.min(recipe.samples, engine.getCaps().maxMSAASamples) : 1
  let depthSampler: ThinTexture
  pass.onSizeChangedObservable.add(() => {
    const input = pass.inputTexture
    const depth = input.depthStencilTexture ?? input.createDepthStencilTexture(0, false, true, input.samples, Constants.TEXTUREFORMAT_DEPTH24_STENCIL8)
    input.resolveMSAADepth = true
    depthSampler = new ThinTexture(depth)
  })
  const inverse = Matrix.Identity()
  let camera: Camera | undefined
  let clock = 0, strength = 0, level = 0
  let sky: Vector3
  pass.onApplyObservable.add((effect) => {
    if (!camera) return
    scene.getTransformMatrix().invertToRef(inverse)
    effect.setTexture('sceneDepth', depthSampler)
    effect.setMatrix('inverseViewProjection', inverse)
    effect.setVector3('eye', camera.globalPosition)
    effect.setVector3('skySun', sky)
    effect.setFloat('time', clock)
    effect.setFloat('surfaceY', level)
    effect.setFloat('strength', strength)
  })
  scene.onDisposeObservable.addOnce(() => {
    pass.dispose(camera)
    effectWrapper.dispose()
  })
  return (time: number, elevation: number, sun: Vector3, power: number) => {
    strength = power
    sky = sun
    level = elevation
    clock = time
    const active = scene.activeCamera
    const next = power > recipe.threshold && active?.mode === Camera.PERSPECTIVE_CAMERA && pass.isReady() ? active : undefined
    if (next !== camera) {
      camera?.detachPostProcess(pass)
      camera = next
      camera?.attachPostProcess(pass)
    }
  }
}

export function throughWater(scene: Scene, full: boolean) {
  const engine = scene.getEngine()
  const supported = !engine.isWebGPU && engine.version >= recipe.webgl
  let effect: ReturnType<typeof lightColumns> | undefined
  function update(time: number, eyeY: number, level: number, sun: Vector3, rain: number, intensity: number) {
    if (!supported) return
    const sky = Math.min(1, Math.max(0, (sun.y - recipe.horizon) / recipe.gain))
    const entry = Math.min(1, Math.max(0, (level - eyeY) / recipe.wet))
    const power = sky * entry * (1 - rain) ** recipe.storm * recipe.strength * intensity
    if (power > recipe.threshold)effect ??= lightColumns(scene, full)
    effect?.(time, level, sun, power)
  }
  return { supported, update }
}
