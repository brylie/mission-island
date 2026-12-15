import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { MeshFactory } from '../island-meshes'
import { fullTurnRadians } from '../math/angles'
import { seededRandom } from '../seeded-random'
import { groundHeight, waterDepth } from '../terrain'
import type { WildlifeFrame } from '../wildlife'
import { distance } from '../world'
import { windfish, vane } from './geometry/windfish'
import { kelpCove } from '../worlds/starter/layout/wildlife'
import { tideBed } from './tide-bed'
import type { Snapshot } from '../protocol'
import { coveReef as reef, tideGarden } from './geometry/cove-reef'
import { sunInWater } from '../water-sky'
import { movingLight, refractLight } from './effects/sea-window'
import { ribbonShader } from './effects/kelp-ribbons'

const { blades, floor, habit, tones, sway } = reef
const xyz = 3
const stride = blades.edges.length
const half = 0.5

// The blades share a small foot. Their axes fan apart before the first
// wide fold. Advance along each individual leaf, not in world height.
export function kelpRibbons(m: MeshFactory) {
  const pos: number[] = [], colors: number[] = [], faces: number[] = [], uv: number[] = []
  const roots: { x: number, z: number, size: number }[] = []
  const random = seededRandom(reef.seed)
  function leaf(x: number, y: number, z: number, height: number, angle: number, ink: number) {
    const dx = Math.cos(angle), dz = Math.sin(angle)
    const lean = habit.stand + random() * habit.lean
    const width = habit.blade + random() * habit.wide
    const twist = (random() - half) * blades.twist
    const [r, g, b] = tones[ink]
    const tint = 1 - random() * habit.wave
    const age = random()
    const stem = habit.stem + age * habit.strand
    const sprawl = age * age * blades.crook
    const flick = random() * blades.frill
    const frequency = blades.lobe + random() * blades.breaker
    for (let i = 0; i <= blades.segments; i++) {
      const t = i / blades.segments
      const lift = height * t
      const flex = Math.max(0, (t - stem) / (1 - stem))
      const gather = Math.sin(Math.PI * flex)
      const w = width * (blades.stipe + gather ** blades.belly) * (1 + habit.wave * Math.sin(t * habit.waver + angle))
      const hook = flex ** blades.bend * sprawl
      const arc = lift * (lean * (1 - blades.gathered * t) + hook)
      const reachHeight = lift * (1 - lean * lean * half - hook * flex * blades.tip)
      const fringe = 1 + flick * Math.sin(t * frequency + angle) * flex
      const theta = angle + twist * t + blades.winding * Math.sin(t * habit.waver + angle)
      const curl = width * Math.sin(t * habit.waver + angle) * flex
      for (const edge of blades.edges) {
        const k = pos.length / xyz
        const reach = edge * w * fringe, keel = w * (1 - Math.abs(edge)) * habit.fold
        const left = Math.cos(theta), front = Math.sin(theta)
        pos.push(x + arc * dx - reach * front + keel * left - curl * dz, y + reachHeight + reach * (blades.curl * Math.sin(t * habit.waver + theta) + flick * flex * Math.sin(t * frequency + theta + edge)), z + arc * dz + reach * left + keel * front + curl * dx)
        colors.push(r * tint, g * tint, b * tint, reachHeight)
        uv.push(edge, t)
        if (i && edge > blades.edges[0]) faces.push(k - stride - 1, k - stride, k, k - stride - 1, k, k - 1)
      }
    }
  }
  for (const [ox, oz, w, d, count] of reef.beds) {
    for (let i = 0; i < count; i++) {
      const angle = random() * fullTurnRadians, r = Math.sqrt(random())
      const x = kelpCove.x + ox + Math.cos(angle) * r * w
      const z = kelpCove.z + oz + Math.sin(angle) * r * d
      const depth = waterDepth({ x, z })
      if (depth < floor.min || depth > floor.reach || Math.hypot(x - kelpCove.x, z - kelpCove.z) < floor.aisle) continue
      const y = groundHeight({ x, z }) - floor.sink
      // Keep the winding path clear without changing subsequent bed seeds.
      const { grassEdge, grassSlope, sprout } = vane.trolley
      const space = (Math.hypot(x - windfish.site.x, z - windfish.site.z - vane.trolley.offset) - grassEdge) / grassSlope
      const height = Math.min(floor.maxHeight, depth) * (floor.short + random() * floor.spread) * Math.max(sprout, Math.min(1, space))
      roots.push({ x, z, size: Math.min(height, habit.extent) * habit.foot })
      const stems = habit.stems + Math.floor(habit.extra * random())
      const region = Math.sin(x * habit.patch + Math.cos(z * habit.bay)) + Math.sin(z * habit.shade)
      const ink = Math.floor((half + region * habit.bias + random() * habit.grain) * tones.length) % tones.length
      for (let j = 0; j < stems; j++) {
        const length = height * (habit.low + (1 - habit.low) * random())
        leaf(x, y, z, length, angle + j * habit.turn, ink)
      }
    }
  }
  const name = 'Driftwood ribbons'
  const shader = new ShaderMaterial(name, m.scene, { ...ribbonShader, fragmentSource: ribbonShader.fragmentSource.replace('/* lace */', movingLight + refractLight) }, {
    attributes: ['position', 'color', 'uv'],
    uniforms: ['worldViewProjection', 'clock', 'motion', 'light', 'eye', 'haze', 'fogEnd', 'swell', 'surfSun', 'amber', 'blue'],
  })
  shader.backFaceCulling = false
  const mesh = m.surface(name, pos, faces, shader, undefined, uv)
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  mesh.freezeWorldMatrix()
  const bed = tideBed(m, shader)
  for (const root of roots)bed.shade.bed(root, tideGarden.shadow)
  const show = bed.shadows()
  function wake(key: string) {
    const at = new Vector3(0, tideGarden.offscreen, 0)
    shader.setVector3(key, at)
    return (player: Snapshot['players'][number] | undefined, dt: number) => {
      if (player?.connected && player.swimming) {
        const q = at.y === tideGarden.offscreen ? 1 : 1 - Math.exp(-sway.response * dt)
        at.x += (player.x - at.x) * q
        at.z += (player.z - at.z) * q
        at.y += (player.y - (player.under ?? 0) - at.y) * q
      }
      else at.y = tideGarden.offscreen
    }
  }
  const amber = wake('amber'), blue = wake('blue')
  return ({ time, camera, weather, delta }: WildlifeFrame, light: number, state?: Snapshot) => {
    const visible = distance(camera, kelpCove) < sway.range
    show(visible && camera.y < sway.top)
    mesh.setEnabled(visible)
    amber(state?.players.find((p) => p.id === 0), delta)
    blue(state?.players.find((p) => p.id === 1), delta)
    if (!visible) return
    const { scene } = m
    shader.setVector3('surfSun', sunInWater(scene))
    shader.setFloat('clock', time).setFloat('motion', sway.stroke + sway.swell * weather.rain)
    shader.setFloat('light', light).setFloat('swell', light * (1 - weather.rain))
    shader.setColor3('haze', scene.fogColor).setFloat('fogEnd', scene.fogEnd)
    if (scene.activeCamera) shader.setVector3('eye', scene.activeCamera.globalPosition)
  }
}
