import type { lanternMoon } from '../../lantern-moon'
import type { UniformBuffer } from '@babylonjs/core/Materials/uniformBuffer'
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine'
import type { SubMesh } from '@babylonjs/core/Meshes/subMesh'
import type { Scene } from '@babylonjs/core/scene'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import type { Material } from '@babylonjs/core/Materials/material'
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase'
import { RegisterClass } from '@babylonjs/core/Misc/typeStore'
import { environmentalMaterialPriority } from '../recipes/island-shader-presets'
import { crownLight } from '../effects/crown-light'

type Moon = ReturnType<typeof lanternMoon>
const lowSun = new WeakMap<Scene, { x: number, y: number, z: number, gain: number, light: number, moon: Moon }>()
export function forestSun(scene: Scene, sun: { x: number, y: number, z: number }, gain: number, light: number, moon: Moon) {
  lowSun.set(scene, { x: sun.x, y: sun.y, z: sun.z, gain, light, moon })
}

export const forestLight = (scene: Scene) => lowSun.get(scene)

class CrownLight extends MaterialPluginBase {
  constructor(material: Material) {
    super(material, 'Leaf openings', environmentalMaterialPriority, { CANOPY_OPENINGS: true })
    this.registerForExtraEvents = true
    this._enable(true)
  }

  override getClassName() { return 'CrownLight' }

  override getUniforms() {
    return { fragment: 'uniform vec4 lowSun, rimLight, lunar;', externalUniforms: ['lowSun', 'rimLight', 'lunar'] }
  }

  override hardBindForSubMesh(_buffer: UniformBuffer, scene: Scene, _engine: AbstractEngine, subMesh: SubMesh) {
    const key = lowSun.get(scene)
    if (!key) return
    const { moon } = key
    subMesh.effect?.setFloat4('lowSun', key.x, key.y, key.z, key.gain)
    subMesh.effect?.setFloat4('rimLight', moon.x, moon.y, moon.z, moon.light)
    subMesh.effect?.setFloat4('lunar', moon.tint[0], moon.tint[1], moon.tint[2], key.light)
  }

  override getCustomCode(type: string): Record<string, string> | null {
    return type === 'fragment' ? crownLight : null
  }
}

RegisterClass('BABYLON.CrownLight', CrownLight)

const crowns = new WeakMap<Material, Material>()

// Raw texture clones reset their physical tiling. The two tiers and their
// template can share the original maps while retaining distinct shader variants.
export function retainTreeMaps(original: Material, copy: Material) {
  if (original instanceof PBRMaterial && copy instanceof PBRMaterial) {
    copy.albedoTexture = original.albedoTexture
    copy.bumpTexture = original.bumpTexture
    copy.metallicTexture = original.metallicTexture
  }
  if (original.pluginManager?.getPlugin('Leaf openings') && !copy.pluginManager?.getPlugin('Leaf openings')) new CrownLight(copy)
  return copy
}

export function canopyMaterial(original: Material) {
  const prior = crowns.get(original)
  if (prior) return prior
  const crown = original.clone(original.name + ' sprays') ?? original
  retainTreeMaps(original, crown)
  new CrownLight(crown)
  crowns.set(original, crown)
  return crown
}
