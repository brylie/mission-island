import assert from 'node:assert/strict'
import test from 'node:test'
import { runnerImport } from 'vite'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { Scene } from '@babylonjs/core/scene.js'
import { graphicsTiers } from '../src/assets/recipes/graphics-quality.ts'

test('sun shafts follow live shadow availability at sunset, including a drop to Low and return to High', async (t) => {
  const { module: { createSunShafts } } = await runnerImport('./src/island-sun-shafts.ts')
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const camera = new FreeCamera('sunset', Vector3.Zero(), scene)
  const light = { shadowEnabled: false }
  const update = createSunShafts(scene, { getLight: () => light })
  for (const tier of ['low', 'high', 'low', 'low', 'high', 'high']) {
    light.shadowEnabled = graphicsTiers[tier].shadows
    update(0.15, { hour: 17.4, rain: 0 }, Color3.White(), 1)
    assert.equal(camera._postProcesses.filter(Boolean).length, tier === 'high' ? 1 : 0, tier)
  }
})

test('physical sky allocates the sky view table and skips the unused aerial perspective layers', async (t) => {
  const { module: { createAtmosphere } } = await runnerImport('./src/island-atmosphere.ts')
  const engine = new NullEngine()
  // Exercise Babylon’s WebGL 2 atmosphere setup without rendering a frame.
  Object.defineProperty(engine, 'version', { value: 2 })
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const sun = new DirectionalLight('sun', Vector3.Down(), scene)
  createAtmosphere(scene, undefined, sun, { usePercentageCloserFiltering: false })
  const textures = scene.textures.map((texture) => texture.name)
  assert.ok(textures.includes('atmo-skyView'))
  assert.ok(!textures.includes('atmo-aerialPerspective'))
})
