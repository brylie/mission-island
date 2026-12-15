import type { Material } from '@babylonjs/core/Materials/material'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import { SerializationHelper } from '@babylonjs/core/Misc/decorators.serialization'

// For independent shader variants that live and die with one scene.
// Babylon's RawTexture.clone allocates a map before substituting
// the source. Share the sheets from the start, even while copying materials.
export function materialVariant(original: Material, name: string) {
  if (!(original instanceof PBRMaterial)) return original.clone(name) ?? original
  const copy = SerializationHelper.Instanciate(() => new PBRMaterial(name, original.getScene()), original)
  copy.id = copy.name = name
  return copy
}
