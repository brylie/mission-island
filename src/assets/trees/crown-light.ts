import { windAt } from '../../island-wind'
import type { lanternMoon } from '../../lantern-moon'
import type { UniformBuffer } from '@babylonjs/core/Materials/uniformBuffer'
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine'
import type { SubMesh } from '@babylonjs/core/Meshes/subMesh'
import type { Scene } from '@babylonjs/core/scene'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import type { Material } from '@babylonjs/core/Materials/material'
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase'
import { materialVariant } from '../../material-variant'
import { RegisterClass } from '@babylonjs/core/Misc/typeStore'
import { environmentalMaterialPriority } from '../recipes/island-shader-presets'
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { atlas } from '../geometry/boughs'
import { drawTreeSheet } from './tree-sheet'
import { crownLight, leafWind } from '../effects/crown-light'

type Moon = ReturnType<typeof lanternMoon>
const lowSun = new WeakMap<Scene, { x: number, y: number, z: number, gain: number, light: number, moon: Moon }>()
export function forestSun(scene: Scene, sun: { x: number, y: number, z: number }, gain: number, light: number, moon: Moon, time: number, wind = time, clock = time) {
  const gust = windAt(clock)
  forestBreeze(scene, wind, gust.x, gust.z)
  lowSun.set(scene, { x: sun.x, y: sun.y, z: sun.z, gain, light, moon })
}

export const forestLight = (scene: Scene) => lowSun.get(scene)

const breeze = new WeakMap<Scene, { time: number, x: number, z: number }>()

export function forestBreeze(scene: Scene, time: number, x: number, z: number) {
  breeze.set(scene, { time, x, z })
}

// Only the third-person camera may cut into a near spray. A birder
// looking through a gap still sees every leaf through the field glasses.
type Eye = NonNullable<Scene['activeCamera']>
const shoulders = new WeakMap<Eye, { x: number, y: number, z: number }>()
export function followThroughLeaves(camera: Eye, shoulder: { x: number, y: number, z: number }) {
  shoulders.set(camera, shoulder)
}

class CrownLight extends MaterialPluginBase {
  constructor(material: Material) {
    super(material, 'Leaf openings', environmentalMaterialPriority, { CANOPY_OPENINGS: true })
    this.registerForExtraEvents = true
    this._enable(true)
  }

  override getClassName() { return 'CrownLight' }

  override getUniforms() {
    return {
      vertex: 'uniform vec4 forestBreeze;',
      fragment: 'uniform vec4 lowSun, rimLight, lunar, shoulderAt;',
      externalUniforms: ['lowSun', 'rimLight', 'lunar', 'forestBreeze', 'shoulderAt'],
    }
  }

  override hardBindForSubMesh(_buffer: UniformBuffer, scene: Scene, _engine: AbstractEngine, subMesh: SubMesh) {
    const key = lowSun.get(scene)
    const wind = breeze.get(scene)
    const shoulder = scene.activeCamera && shoulders.get(scene.activeCamera)
    if (shoulder) subMesh.effect?.setFloat4('shoulderAt', shoulder.x, shoulder.y, shoulder.z, 1)
    else subMesh.effect?.setFloat4('shoulderAt', 0, 0, 0, 0)
    subMesh.effect?.setFloat4('forestBreeze', wind?.time ?? 0, wind?.x ?? 0, wind?.z ?? 0, wind ? Math.hypot(wind.x, wind.z) : 0)
    if (!key) {
      subMesh.effect?.setFloat4('lowSun', 0, 0, 0, 0)
      subMesh.effect?.setFloat4('rimLight', 0, 0, 0, 0)
      subMesh.effect?.setFloat4('lunar', 0, 0, 0, 1)
      return
    }
    const { moon } = key
    subMesh.effect?.setFloat4('lowSun', key.x, key.y, key.z, key.gain)
    subMesh.effect?.setFloat4('rimLight', moon.x, moon.y, moon.z, moon.light)
    subMesh.effect?.setFloat4('lunar', moon.tint[0], moon.tint[1], moon.tint[2], key.light)
  }

  override getCustomCode(type: string): Record<string, string> | null {
    return type === 'fragment' ? crownLight : leafWind
  }
}

RegisterClass('BABYLON.CrownLight', CrownLight)

const crowns = new WeakMap<Scene, PBRMaterial>()

export function treeMaterialVariant(original: Material, tier: string) {
  const copy = materialVariant(original, `${original.name} ${tier}`)
  if (original.pluginManager?.getPlugin('Leaf openings')) new CrownLight(copy)
  return copy
}

// A single mipmapped plate for every species and age. Babylon samples this
// same alpha in its shadow pass. Raw textures take rows in increasing v.
function sheet(scene: Scene, leaves: boolean) {
  const { size, context } = drawTreeSheet(leaves)
  const pixels = context.getImageData(0, 0, size, size).data
  const map = RawTexture.CreateRGBATexture(new Uint8Array(pixels.buffer), size, size, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE)
  const oblique = 4
  map.anisotropicFilteringLevel = oblique
  map.hasAlpha = leaves
  map.gammaSpace = true
  map.wrapU = Texture.CLAMP_ADDRESSMODE
  map.wrapV = leaves ? Texture.CLAMP_ADDRESSMODE : Texture.WRAP_ADDRESSMODE
  return map
}

export function canopyMaterial(scene: Scene) {
  const prior = crowns.get(scene)
  if (prior && scene.materials.includes(prior)) return prior
  const crown = new PBRMaterial('Woodland sprays', scene)
  crown.metallic = 0
  crown.roughness = 1
  crown.albedoTexture = sheet(scene, true)
  crown.alphaCutOff = atlas.cut
  crown.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST
  crown.backFaceCulling = false
  crown.twoSidedLighting = true
  new CrownLight(crown)
  crowns.set(scene, crown)
  return crown
}

const wood = new WeakMap<Scene, PBRMaterial>()

export function trunkMaterial(scene: Scene) {
  const prior = wood.get(scene)
  if (prior && scene.materials.includes(prior)) return prior
  const bark = new PBRMaterial('Silver and russet bark', scene)
  bark.metallic = 0
  bark.roughness = 1
  bark.albedoTexture = sheet(scene, false)
  wood.set(scene, bark)
  return bark
}
