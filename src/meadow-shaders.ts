import { meadowCups } from './assets/meadow-cups'
import { windSeeds } from './assets/field-stands'
import { blades, meadowTuft } from './assets/understory'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { bladeMotion, poseBlade } from './assets/effects/plant-contact'
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase'
import type { Material } from '@babylonjs/core/Materials/material'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import type { UniformBuffer } from '@babylonjs/core/Materials/uniformBuffer'
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine'
import { Scene } from '@babylonjs/core/scene'
import type { SubMesh } from '@babylonjs/core/Meshes/subMesh'
import type { MeshFactory } from './island-meshes'
import { environmentalMaterialPriority } from './assets/recipes/island-shader-presets'
import { meadowBladeGeometry } from './assets/geometry/meadow-blades'
import { createIslandMaterial } from './materials'
import { seededRandom } from './seeded-random'
import { meadowDefaults, patchNoise, type MeadowSettings } from './shader-studies'
import type { Point } from './world'

const componentsPerVertex = 3
const absent = -10000

const uniforms = 'uniform vec4 meadowControls; uniform vec3 meadowEye;'

class MeadowShader extends MaterialPluginBase {
  private time = 0
  private walkers: readonly Point[] = []
  private settings = meadowDefaults
  private eye?: Point & { y: number }
  private readonly pbr: boolean

  constructor(material: Material, private readonly blades: boolean) {
    super(material, blades ? 'Stem wind' : 'Meadow distance', environmentalMaterialPriority, blades ? { STEM_WIND: true } : { MEADOW_DISTANCE: true })
    this.pbr = material instanceof PBRMaterial
    // Fog comes from the scene-wide plugin in scene-fog.ts, which every material shares.
    this.registerForExtraEvents = true
    this._enable(true)
  }

  pose(time: number, camera: Point & { y: number }, settings: MeadowSettings, walkers: readonly Point[] = []) {
    this.walkers = walkers
    this.time = time
    this.eye = camera
    this.settings = settings
  }

  override getClassName() { return this.name }

  override getUniforms() {
    return { externalUniforms: ['meadowControls', 'meadowEye', 'meadowGuests'] }
  }

  override getAttributes(attributes: string[]) {
    if (this.blades) attributes.push('bladeRoot')
  }

  override hardBindForSubMesh(_buffer: UniformBuffer, _scene: Scene, _engine: AbstractEngine, subMesh: SubMesh) {
    const { gust, grassDistance, patchContrast } = this.settings
    subMesh.effect?.setFloat4('meadowControls', this.time, gust, grassDistance, patchContrast)
    if (this.blades) {
      const [a, b] = this.walkers
      subMesh.effect?.setFloat4('meadowGuests', a?.x ?? absent, a?.z ?? absent, b?.x ?? absent, b?.z ?? absent)
    }
    if (this.eye) subMesh.effect?.setFloat3('meadowEye', this.eye.x, this.eye.y, this.eye.z)
  }

  override getCustomCode(type: string): Record<string, string> {
    if (type === 'vertex') {
      return {
        CUSTOM_VERTEX_DEFINITIONS: this.blades
          ? `${uniforms}
          attribute vec3 bladeRoot;
          uniform vec4 meadowGuests;
          ${bladeMotion}
          varying vec2 stemXZ;
          ${patchNoise}`
          : '',
        CUSTOM_VERTEX_UPDATE_POSITION: this.blades
          ? poseBlade
          : '',
      }
    }
    const patchPoint = this.blades ? 'stemXZ' : 'vPositionW.xz'
    const color = this.pbr ? 'surfaceAlbedo' : 'baseColor.rgb'
    // A coarse mip keeps the recipe's own tint as the close grain fades.
    const farAlbedo = this.pbr
      ? `
      vec3 farAlbedo = vAlbedoColor.rgb;
      #ifdef ALBEDO
        vec3 coarseGrain = texture2D(albedoSampler, vAlbedoUV, 6.).rgb;
        #ifdef GAMMAALBEDO
          coarseGrain = toLinearSpace(coarseGrain);
        #endif
        farAlbedo *= coarseGrain * vAlbedoInfos.y;
      #endif`
      : 'vec3 farAlbedo = vec3(.88);'
    const terrain = this.blades
      ? ''
      : `
      float far = meadowFade(max(1., meadowControls.z), distance(meadowEye, vPositionW));
      ${farAlbedo}
      #ifdef VERTEXCOLOR
        farAlbedo *= vColor.rgb;
      #endif
      ${color} = mix(${color}, farAlbedo, far * .74);
      // The stems recede first. Preserve regions of wind-scoured thatch
      // between the grass texture and the broad hill colour.
      #ifndef JUNIPER_COAST
      vec2 swath = vPositionW.xz * vec2(.74, 1.28);
      float clover = studyNoise(swath + studyNoise(swath.yx*.37));
      float straw = smoothstep(.49, .88, clover*.71 + .29*studyNoise(swath*3.1));
      ${color} *= mix(vec3(.86,.95,.94),vec3(1.37,1.08,.88), straw);
      #endif
      #ifdef NORMAL
        normalW = normalize(mix(normalW, normalize(vNormalW), far));
      #endif`
    const shading = `
      if (meadowControls.w > 0.) {
        ${terrain}
        float grassPatch = meadowPatch(${patchPoint});
        ${color} *= mix(vec3(1.05, .82, .59), vec3(.63, .99, 1.06), grassPatch)
          * (meadowControls.w * 1.7) + (1. - meadowControls.w * 1.7);
      }`
    return {
      // Both Babylon's uniform-buffer and standalone shader variants include this hook.
      CUSTOM_FRAGMENT_DEFINITIONS: `${uniforms}
        ${this.blades ? 'varying vec2 stemXZ;' : ''}
        ${patchNoise}`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: this.pbr ? shading : '',
      CUSTOM_FRAGMENT_UPDATE_DIFFUSE: this.pbr ? '' : shading,
    }
  }
}

export function createMeadowSurface(material: Material) {
  const shader = new MeadowShader(material, false)
  return shader.pose.bind(shader)
}

export function createBendingBed(meshes: MeshFactory, name: string, out: ReturnType<typeof blades>, color = '#ffffff', root?: TransformNode) {
  const material = createIslandMaterial(meshes.scene, name, color)
  material.backFaceCulling = false
  material.twoSidedLighting = true
  const shader = new MeadowShader(material, true)
  const mesh = meshes.surface(name, out.positions, out.indices, material, root)
  mesh.setVerticesData('bladeRoot', out.roots, false, componentsPerVertex)
  mesh.setVerticesData(VertexBuffer.ColorKind, out.colors)
  if (!root) mesh.freezeWorldMatrix()
  return shader.pose.bind(shader)
}

export function createMeadowBlades(meshes: MeshFactory, points: Iterable<Point>, heightAt: (point: Point) => number, seed: number, field = false) {
  const random = seededRandom(seed)
  const out = blades()
  for (const point of points) meadowTuft(out, [point.x, heightAt(point) - meadowBladeGeometry.deep, point.z], random)
  if (field) {
    windSeeds(out)
    meadowCups(out)
  }
  return createBendingBed(meshes, 'Meadow blades', out, meadowBladeGeometry.color)
}
