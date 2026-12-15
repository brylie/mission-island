import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import type { Scene } from '@babylonjs/core/scene'
import { millReflections as r } from './assets/effects/mill-water'
import { lanternWater as pond } from './assets/geometry/lantern-site'
import { rgba8 } from './assets/rgba8'
import type { TreeTemplateOptions } from './assets/trees/tree-catalog'
import { treeCollision } from './assets/trees/tree-collision'
import { highwoodPlanting, plantTemplateOptions } from './worlds/starter/highwood-planting'
import { groundHeight } from './terrain'

const width = r.reach + r.reach
const unit = width / r.samples
const { red, green, blue, alpha } = rgba8
const height = (h: number) => Math.round(Math.max(0, Math.min(1, (h - pond.level - r.bottom) / (r.top - r.bottom))) * rgba8.max)
const pixel = (col: number, row: number) => rgba8.stride * (row * r.samples + col)
const startX = pond.x - r.reach, startZ = pond.z - r.reach
const centre = (i: number) => (i + r.centre) * unit

// A small stationary relief atlas for a short reflection trace. R holds
// the basin and bank, G the crown tops, B the trestle, A canopy density.
// Individual actors never need a second camera or a reflection render pass.
function bake() {
  const data = new Uint8Array(r.samples * r.samples * rgba8.stride)
  const bridge = pond.crossing
  for (let j = 0; j < r.samples; j++) for (let i = 0; i < r.samples; i++) {
    const x = startX + centre(i), z = startZ + centre(j)
    const k = pixel(i, j)
    const surface = height(groundHeight({ x, z }))
    data[k + red] = data[k + green] = surface
    if (Math.abs(x - bridge.x) <= bridge.w * r.centre && Math.abs(z - bridge.z) <= bridge.d * r.centre) {
      data[k + blue] = rgba8.max
    }
  }
  for (const plant of highwoodPlanting()) {
    if (plant.layer !== 'canopy' || Math.abs(plant.x - pond.x) > r.reach || Math.abs(plant.z - pond.z) > r.reach) continue
    const form = treeCollision(plantTemplateOptions(plant, 'near') as TreeTemplateOptions)
    if (form.shape !== 'upright') continue
    const rise = plant.scale * form.height, radius = rise * r.crown
    const base = groundHeight(plant)
    const cx = plant.x - startX, cz = plant.z - startZ
    const left = Math.max(0, Math.floor((cx - radius) / unit))
    const lower = Math.max(0, Math.floor((cz - radius) / unit))
    for (let j = lower; j < Math.min(r.samples, (cz + radius) / unit); j++) {
      for (let i = left; i < Math.min(r.samples, (cx + radius) / unit); i++) {
        const distance = Math.hypot(centre(i) - cx, centre(j) - cz) / radius
        if (distance > 1) continue
        const k = pixel(i, j)
        const top = base + rise * (1 - distance * distance * r.crownRise)
        data[k + green] = Math.max(data[k + green], height(top))
        data[k + alpha] = Math.max(data[k + alpha], rgba8.max * (1 - distance * r.slope))
      }
    }
  }
  return data
}

let pixels: Uint8Array | undefined
export function millReflections(scene: Scene) {
  pixels ??= bake()
  const map = RawTexture.CreateRGBATexture(pixels, r.samples, r.samples, scene, false, false, Texture.BILINEAR_SAMPLINGMODE)
  map.wrapU = map.wrapV = Texture.CLAMP_ADDRESSMODE
  return map
}
