import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Scene } from '@babylonjs/core/scene.js'
import { runnerImport } from 'vite'
import { foxgloveRosette, foxgloveSpike } from '../src/assets/geometry/foxglove.ts'
import { updraftMotes } from '../src/assets/recipes/ridge-airflow.ts'
import { liftSites } from '../src/worlds/starter/lift.ts'

const { module: { createMeshFactory } } = await runnerImport('./src/island-meshes.ts')

function scenery(t) {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const casters = new Set()
  const meshes = createMeshFactory(new Scene(engine), { addShadowCaster: (mesh) => casters.add(mesh) })
  return { meshes, casters }
}

test('foxglove copies keep the original pivots, shadows and bell taper', async (t) => {
  const { module: { createFoxglove } } = await runnerImport('./src/assets/foxglove.ts')
  const { meshes, casters } = scenery(t)
  const { root, sway } = createFoxglove(meshes, 3)
  for (const [name, profile] of [['Creased basal leaf', foxgloveRosette.leaf], ['Foxglove bell', foxgloveSpike.bells]]) {
    const parts = meshes.scene.meshes.filter((mesh) => mesh.name === name)
    assert.equal(parts.length, profile.count)
    assert.equal(parts.filter((mesh) => !mesh.isAnInstance).length, profile.colors.length)
    for (const [i, part] of parts.entries()) {
      assert.ok(casters.has(part) && !part.isPickable)
      if (profile === foxgloveRosette.leaf) assert.equal(part.parent, root)
      else {
        assert.equal(part.parent.name, 'Flower spike')
        assert.equal(part.scaling.x, profile.scale.base - profile.scale.taper * (i / (profile.count - 1)))
      }
    }
  }
  const spike = meshes.scene.meshes.at(-1).parent
  sway(1)
  assert.notEqual(spike.rotation.z, 0)
})

test('one sphere per lift column keeps independently moving motes and night shutdown', async (t) => {
  const { module: { createRidgeUpdraft } } = await runnerImport('./src/assets/ridge-updraft.ts')
  const { meshes, casters } = scenery(t)
  const draw = createRidgeUpdraft(meshes)
  draw(1)
  assert.equal(casters.size, 0)
  for (const site of liftSites) {
    const motes = meshes.scene.meshes.filter((mesh) => mesh.parent.name === site.name + ' lift')
    assert.equal(motes.length, updraftMotes.count)
    assert.equal(motes.filter((mesh) => !mesh.isAnInstance).length, 1)
    assert.ok(motes.every((mesh) => mesh.isEnabled() && !mesh.isPickable))
    assert.notEqual(motes[0].position.y, motes[1].position.y)
  }
  draw(2, 0)
  const ridges = liftSites.filter((site) => site.kind === 'ridge')
  assert.equal(meshes.scene.meshes.filter((mesh) => mesh.isEnabled()).length, ridges.length * updraftMotes.count)
})
