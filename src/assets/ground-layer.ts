import { stoneCover } from '../old-shore'
import type { Bite } from '../simulation/nibbles'
import { tokens } from './geometry/keepsakes'
import { browseRun, pearClose } from '../worlds/starter/layout/wildlife'
import { browseRuns } from '../simulation/browse-runs'
import { wornGround } from './browse-wear'
import '@babylonjs/core/Meshes/thinInstanceMesh'
import type { MeshFactory } from '../island-meshes'
import { pressure, type Contact } from '../foot-contact'
import { pastureCell } from '../simulation/turf.ts'
import { pastureTile } from './pasture-tile'
import { changedPatches, scarsIn, underAsh, type Patch, scarCache } from '../fire-ground'
import { plantRows } from './floor-community'
import { grassFocus, grassRadius, grassSpray, instance, visibleBlades } from './grass-spray'
import { Vector2, Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { forestLight } from './trees/crown-light'
import { millDoor } from '../mill-hall'
import { nightLighting } from '../weather'
import { herbs } from './ground-herbs'
import type { ShaderQuality } from '../shader-studies'
import { groundHeight } from '../terrain'
import type { WildlifeFrame } from '../wildlife'
import { distance, type Point } from '../world'
import { groundLayerShader } from './effects/ground-layer'
import { groundLayer as g } from './geometry/ground-layer'

const half = 0.5
const colorStride = 4
const nowhere = -9999
const bites = ['nipA', 'nipB', 'nipC', 'nipD']
const footprints = ['sole0', 'sole1', 'sole2', 'sole3', 'sole4', 'sole5']
function compression(at?: Contact) {
  return at ? new Vector4(at.x, at.z, pressure(at), at.age) : new Vector4(nowhere, nowhere, 0, 0)
}
const fullFan = grassSpray()
const lightFan = grassSpray(true)
function* carpet(m: MeshFactory, shader: ShaderMaterial, companion: ShaderMaterial, column: number, row: number, seed: number, patches: readonly Patch[], low: boolean) {
  const tuft = low ? lightFan : fullFan
  const transforms: number[] = [], tints: number[] = []
  const affected = scarsIn(patches, column * g.span, row * g.span, g.span, g.pioneer.clearing)
  const flowers = herbs()
  const centre = { x: (column + half) * g.span, z: (row + half) * g.span }
  const wear = wornGround(centre, g.span)
  const gate = distance(centre, pearClose.gate) < g.span + tokens.clearing
  const gravel = stoneCover(centre, g.span)
  const hidden = herbs()
  const sward = pastureTile()
  yield* plantRows(column, row, (plant, random) => {
    if (pastureCell(plant) >= 0) return sward.add(transforms, tints, plant, random)
    const compression = wear(plant)
    const recovery = affected.length ? underAsh(plant, affected) : 1
    const scale = gate && distance(plant, pearClose.gate) < tokens.clearing ? 0 : compression * recovery * (gravel?.(plant) ?? 1)
    if (compression < half && recovery >= half) flowers.scatter(plant)
    // Draw the same random numbers even for herbs lost to the burn.
    if (scale < half) hidden.add(plant, random)
    else flowers.add(plant, random, affected)
    if (scale > 0) instance(transforms, tints, scale === 1 ? plant : { ...plant, height: plant.height * scale, width: plant.width * scale })
  }, seed, low)
  if (!transforms.length) return
  const mesh = m.surface('Moss and bent grass', tuft.pos, tuft.indices, shader, undefined, tuft.uv, new Array<number>(tuft.pos.length).fill(0))
  mesh.setVerticesData(VertexBuffer.ColorKind, tuft.rgb)
  const growth = sward.bind(mesh, new Float32Array(transforms))
  mesh.thinInstanceSetBuffer(VertexBuffer.ColorInstanceKind, new Float32Array(tints), colorStride, true)
  mesh.freezeWorldMatrix()
  // The shader folds every blade down outside the fade. Skip that entire
  // instanced draw when even the nearest scattered root is out of range.
  const x = (column + half) * g.span, z = (row + half) * g.span
  function show(at: Point, range: number, grass?: string) {
    const dx = Math.max(0, Math.abs(at.x - x) - g.span * half)
    const dz = Math.max(0, Math.abs(at.z - z) - g.span * half)
    const nearest = Math.hypot(dx, dz) - g.rootMargin
    const blades = visibleBlades(nearest, range)
    const on = blades > 0
    if (on) mesh.subMeshes[0].indexCount = tuft.indicesPerBlade * Math.min(blades, tuft.count)
    if (mesh.isEnabled() !== on) mesh.setEnabled(on)
    if (on && grass) growth?.(grass)
    return nearest < range * g.accentReach
  }
  if (!flowers.pos.length) return { show, dispose: () => mesh.dispose() }
  const accents = m.surface('Buds and leaf litter', flowers.pos, flowers.indices, companion, undefined, flowers.uv, new Array<number>(flowers.pos.length).fill(0))
  accents.setVerticesData(VertexBuffer.ColorKind, flowers.rgb)
  accents.freezeWorldMatrix()
  return {
    show(at: Point, range: number, grass?: string) {
      const nearby = show(at, range, grass)
      if (accents.isEnabled() !== nearby) accents.setEnabled(nearby)
    },
    dispose() {
      mesh.dispose()
      accents.dispose()
    },
  }
}

// Fill the nearest gaps first. Tile work is amortized across frames even
// after a checkpoint jump, with neither a global grass mesh nor an endless cache.
export function groundLayer(m: MeshFactory) {
  // The instanced spray and loose accents use different vertex programs.
  // Keep the material caches apart through tile replacement and tier changes.
  const grass = layerMaterial(m, 'Bent grass')
  const buds = layerMaterial(m, 'Buds and litter', g.accentReach)
  type Tile = { dispose(): void, show(at: Point, range: number, grass?: string): void }
  const active = new Map<string, { low: boolean, tile: Tile | undefined }>()
  const read = scarCache()
  let routes = browseRuns()
  let patches: Patch[] = []
  let pending: ReturnType<typeof carpet> | undefined
  let queue: { key: string, x: number, z: number, d: number }[] = []
  let previous = '', planted: number = g.seed
  function refresh(at: Point, radius: number, low: boolean) {
    pending = undefined
    queue = []
    const centreX = Math.floor(at.x / g.span), centreZ = Math.floor(at.z / g.span)
    const keep = new Set<string>()
    for (let x = centreX - radius; x <= centreX + radius; x++) {
      for (let z = centreZ - radius; z <= centreZ + radius; z++) {
        const key = x + '/' + z
        keep.add(key)
        if (active.get(key)?.low !== low) queue.push({ key, x, z, d: distance(at, { x: (x + half) * g.span, z: (z + half) * g.span }) })
      }
    }
    queue.sort((a, b) => a.d - b.d)
    for (const [key, { tile }] of active) {
      if (keep.has(key)) continue
      tile?.dispose()
      active.delete(key)
    }
  }
  // A dense tile can exceed a slow frame on its own. Suspend between
  // strips, keep the same RNG and only submit complete tiles.
  function grow(low: boolean) {
    const until = performance.now() + g.frameMs
    let built = 0
    do {
      const { key, x, z } = queue[0]
      pending ??= carpet(m, grass.shader, buds.shader, x, z, planted, patches, low)
      const part = pending.next()
      if (part.done) {
        // A quality change keeps the previous tile live through every
        // strip. Swap once, even when the new scatter is empty.
        active.get(key)?.tile?.dispose()
        active.set(key, { low, tile: part.value })
        pending = undefined
        queue.shift()
        built++
      }
    } while (queue.length && built < g.perFrame && performance.now() < until)
  }
  return ({ time, camera, threats, steps, weather, pasture, recovery, floorSeed = g.seed, floorQuality }: WildlifeFrame, light: number, detail: ShaderQuality, deer?: Point, patchesEaten?: Bite[]) => {
    const quality = floorQuality ?? detail
    const high = quality === 'full'
    const range = high ? g.range : g.low
    const radius = quality === 'off' || camera.y - groundHeight(camera) > g.altitude ? -1 : grassRadius(range)
    const focus = grassFocus(camera, m.scene.activeCamera?.getDirection(Vector3.Forward()))
    const current = radius < 0 ? 'off' : [Math.floor(focus.x / g.span), Math.floor(focus.z / g.span), radius, quality].join('/')
    const next = read(recovery?.events, recovery?.seconds)
    if (patches !== next) {
      // Only repaint tiles touched by the old or the new burn.
      const dirty = changedPatches(patches, next)
      for (const [key, { tile }] of active) {
        const [x, z] = key.split('/').map(Number)
        if (!scarsIn(dirty, x * g.span, z * g.span, g.span, g.pioneer.clearing).length) continue
        tile?.dispose()
        active.delete(key)
      }
      patches = next
      previous = ''
    }
    if (floorSeed !== planted || routes !== browseRuns()) {
      routes = browseRuns()
      refresh(camera, -1, !high)
      previous = ''
      planted = floorSeed
    }
    if (current !== previous) refresh(focus, radius, !high)
    previous = current
    if (radius < 0) return
    if (queue.length) grow(!high)
    for (const { tile } of active.values()) tile?.show(focus, range, pasture?.grass)
    grass.clip(camera, patchesEaten)
    grass.pose(time, high, weather, light, camera, focus, threats, steps, deer)
    buds.pose(time, high, weather, light, camera, focus, threats, steps, deer)
  }
}

function layerMaterial(m: MeshFactory, name: string, reach = 1) {
  const shader = new ShaderMaterial(name, m.scene, groundLayerShader, {
    attributes: ['position', 'color', 'uv'],
    samplers: ['leafShadow'],
    uniforms: ['lightSpace', 'lowSun', 'moonTint', 'door', 'viewProjection', 'rain', 'light', 'clock', 'rangeM', 'fieldCentre', 'observer', 'hoof', 'guestA', 'guestB', ...footprints, ...bites],
  })
  shader.backFaceCulling = false
  let sampling = false
  shader.onBindObservable.add((mesh) => {
    if (!sampling) return
    const effect = mesh?.subMeshes[0]?.effect
    effect?.setDepthStencilTexture('leafShadow', m.shadows.getShadowMapForRendering())
    effect?.setMatrix('lightSpace', m.shadows.getTransformMatrix())
  })
  function illuminate(time: number, high: boolean, weather: WildlifeFrame['weather'], light: number) {
    const shadows = high && m.shadows.getLight().shadowEnabled && m.shadows.usePercentageCloserFiltering && !m.scene.getEngine().isWebGPU
    if (shadows !== sampling) {
      shader.setDefine('MAP_SHADE', shadows)
      sampling = shadows
    }
    const sky = forestLight(m.scene)
    const moon = sky?.moon
    shader.setFloat('lowSun', sky?.gain ?? 0)
    shader.setVector3('moonTint', moon ? new Vector3(...moon.tint).scale(moon.light) : Vector3.Zero())
    shader.setVector3('door', new Vector3(millDoor.x, millDoor.z, nightLighting(weather.hour)))
    shader.setFloat('rain', weather.rain).setFloat('clock', time).setFloat('light', sky?.light ?? light).setFloat('rangeM', reach * (high ? g.range : g.low))
  }
  function pose(time: number, high: boolean, weather: WildlifeFrame['weather'], light: number, camera: WildlifeFrame['camera'], focus: Point, threats: WildlifeFrame['threats'], steps: WildlifeFrame['steps'], deer?: Point) {
    illuminate(time, high, weather, light)
    shader.setVector2('fieldCentre', new Vector2(focus.x, focus.z))
    shader.setVector3('observer', new Vector3(camera.x, camera.y, camera.z))
    let index = 0
    for (const trail of steps ?? []) for (const mark of trail) shader.setVector4(footprints[index++], compression(mark))
    while (index < footprints.length) shader.setVector4(footprints[index++], compression())
    for (const [name, at] of [['hoof', deer], ['guestA', threats[0]], ['guestB', threats[1]]] as const) shader.setVector2(name, new Vector2(at?.x ?? nowhere, at?.z ?? nowhere))
  }
  function clip(camera: Point, eaten?: Bite[]) {
    const nearest = eaten?.filter((p) => distance(camera, p) < g.range + browseRun.foraging.radius)
      .sort((a, b) => distance(camera, a) - distance(camera, b))
    for (const [i, name] of bites.entries()) {
      const p = nearest?.[i]
      shader.setVector4(name, p ? new Vector4(p.x, p.z, p.cut, browseRun.foraging.radius) : new Vector4(nowhere, nowhere, 0, 1))
    }
  }
  return { shader, pose, clip }
}
