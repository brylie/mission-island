import assert from 'node:assert/strict'
import test from 'node:test'
import { runnerImport } from 'vite'
import { GetClass } from '@babylonjs/core/Misc/typeStore.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial.js'
import { Scene } from '@babylonjs/core/scene.js'

// Babylon's UBO shader skips the standalone declaration hooks. Per-draw inputs
// must be in the shared definitions, exactly once even without uniform buffers.
function checkStage(plugin, stage, names) {
  const uniforms = plugin.getUniforms()
  const definitions = plugin.getCustomCode(stage)[`CUSTOM_${stage.toUpperCase()}_DEFINITIONS`]
  const declarations = definitions?.match(/uniform\s+\w+\s+[^;]+;/g) ?? []
  for (const name of names) {
    assert.ok(uniforms.externalUniforms.includes(name), name)
    const present = new RegExp(`\\b${name}\\b`)
    assert.equal(declarations.filter((line) => present.test(line)).length, 1, name)
    assert.doesNotMatch(uniforms[stage] ?? '', present)
  }
}

test('landscape shaders declare per-draw uniforms with and without material uniform buffers', async (t) => {
  const { module: { useBeachMaterial } } = await runnerImport('./src/beach-material.ts')
  const { module: { createWetPaving } } = await runnerImport('./src/wet-paving.ts')
  await runnerImport('./src/assets/trees/crown-light.ts')
  const CrownLight = GetClass('BABYLON.CrownLight')
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })

  const beach = useBeachMaterial(new PBRMaterial('beach', scene), { paintRecipe: () => ({}) })
  checkStage(beach, 'fragment', ['surfClock', 'surfSun'])
  const paving = new PBRMaterial('paving', scene)
  createWetPaving(paving)
  checkStage(paving.pluginManager.getPlugin('Wet paving'), 'fragment', ['pavingControls', 'pavingSky'])
  const canopy = new CrownLight(new PBRMaterial('canopy', scene))
  checkStage(canopy, 'vertex', ['forestBreeze'])
  checkStage(canopy, 'fragment', ['lowSun', 'rimLight', 'lunar', 'shoulderAt'])
})
