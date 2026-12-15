import type { MeshFactory } from '../island-meshes'
import { islandLightingPreset } from './recipes/island-lighting'
import { crewFace } from './geometry/crew-face'
import { createIslandMaterial } from '../materials'

// A soft return from the sky under the chin and brim. Share a small
// palette across everyone in one scene, separate from walls and cloth.
function palette({ scene }: MeshFactory) {
  const tones = new Map<string, ReturnType<typeof createIslandMaterial>>()
  const b = crewFace.bounce
  const sky = scene.getLightByName(islandLightingPreset.skyFill.name)
  scene.onBeforeRenderObservable.add(() => {
    const light = sky?.intensity ?? b.studio
    const lift = b.value * Math.min(1, light / b.dusk) * Math.max(b.candle, 1 - Math.max(0, light - b.dusk) / b.sky)
    const [r, g, blue] = b.warm
    for (const mat of tones.values()) mat.emissiveColor.set(r * lift, g * lift, blue * lift)
  })
  return (colour: string) => {
    const cached = tones.get(colour)
    if (cached) return cached
    const surface = createIslandMaterial(scene, 'Portrait ' + colour, colour)
    surface.linkEmissiveWithDiffuse = true
    tones.set(colour, surface)
    return surface
  }
}

const faces = new WeakMap<MeshFactory['scene'], ReturnType<typeof palette>>()
export function portraitPaint(m: MeshFactory, colour: string) {
  let collection = faces.get(m.scene)
  if (!collection) faces.set(m.scene, collection = palette(m))
  return collection(colour)
}
