import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import type { Material } from '@babylonjs/core/Materials/material'
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase'
import { RegisterClass } from '@babylonjs/core/Misc/typeStore'
import { environmentalMaterialPriority } from '../recipes/island-shader-presets'
import { crownLight } from '../effects/crown-light'

class CrownLight extends MaterialPluginBase {
  constructor(material: Material) {
    super(material, 'Leaf openings', environmentalMaterialPriority, { CANOPY_OPENINGS: true })
    this._enable(true)
  }

  override getClassName() { return 'CrownLight' }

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
