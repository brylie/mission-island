import type { MeshFactory } from '../island-meshes'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { fullTurnRadians } from '../math/angles'
import { groundHeight } from '../terrain'
import { seededRandom } from '../seeded-random'
import { appendScallop } from './strand'
import { tideGarden } from './geometry/cove-reef'
import { patches } from './contact-shade'
import { underShade } from './effects/kelp-ribbons'

const { rock, heads, fans, polyps, shadow } = tideGarden
const half = 0.5
const xyz = 3
const stripe = 2
type RGB = readonly [number, number, number]

export function tideBed(m: MeshFactory, shader: ShaderMaterial) {
  const pos: number[] = [], indices: number[] = [], colors: number[] = []
  const random = seededRandom(tideGarden.seed)
  const shade = patches()
  const { shale, bloom } = reefDetails(pos, indices, colors, random)
  for (const [x, z, size] of heads) {
    const angle = random() * fullTurnRadians
    const y = groundHeight({ x, z })
    shale(x, z, size, angle, y)
    shade.bed({ x, z, size }, shadow)
    for (let i = 0; i < rock.pile + rock.crumbs; i++) {
      const a = fullTurnRadians * random(), large = i < rock.pile
      const spread = size * (large ? rock.shift : rock.drift)
      const px = x + Math.sin(a) * spread, pz = z + Math.cos(a) * spread
      const radius = rock.fine + random() * (large ? size * rock.scale : rock.stone)
      const bottom = groundHeight({ x: px, z: pz })
      shale(px, pz, radius, angle + a * rock.turn, bottom)
      if (!large) continue
      shade.bed({ x: px, z: pz, size: radius }, shadow)
      if (random() < polyps.chance)bloom(px, pz, bottom + radius * rock.slope * half, half + random() * half)
    }
    for (let i = 0; i < fans.count; i++) {
      const a = fullTurnRadians * random()
      const at = { x: x + size * fans.radius * Math.sin(a), z: z + size * fans.radius * Math.cos(a) }
      appendScallop(pos, indices, colors, at, fans.size + random() * fans.extra, a, fans.ink[i % fans.ink.length], (p) => groundHeight(p) + fans.lift)
    }
  }
  const uv = Array.from({ length: pos.length / xyz }, () => [stripe, 1]).flat()
  const mesh = m.surface('Cove shells and shale', pos, indices, shader, undefined, uv)
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  mesh.freezeWorldMatrix()
  const dye = new ShaderMaterial('Reef occlusion', m.scene, underShade, { attributes: ['position', 'color', 'uv'], uniforms: ['worldViewProjection', 'eye'], needAlphaBlending: true })
  dye.backFaceCulling = false
  dye.disableDepthWrite = true
  function shadows() {
    const base = shade.draw(m, dye, 'Holdfast shade')
    base.freezeWorldMatrix()
    return (visible: boolean) => {
      mesh.setEnabled(visible)
      base.setEnabled(visible)
      if (visible && m.scene.activeCamera)dye.setVector3('eye', m.scene.activeCamera.globalPosition)
    }
  }
  return { shade, shadows, dye }
}

export function reefDetails(pos: number[], indices: number[], colors: number[], random: () => number) {
  function pin(x: number, y: number, z: number, tint: RGB, tone: number, row: number, k: number, stride: number) {
    const n = pos.length / xyz
    pos.push(x, y, z)
    colors.push(tint[0] * tone, tint[1] * tone, tint[2] * tone, 0)
    if (row && k)indices.push(n - stride - 1, n - stride, n, n - stride - 1, n, n - 1)
  }

  function shale(x: number, z: number, width: number, theta: number, base: number) {
    const ink = rock.tones[Math.floor(rock.tones.length * random())]
    const sin = Math.sin(theta), cos = Math.cos(theta)
    const height = width * rock.slope
    const radius = Array.from({ length: rock.sides }, () => 1 - random() * rock.rough)
    for (const [row, [up, r, light]] of rock.bands.entries()) {
      for (let j = 0; j <= rock.sides; j++) {
        const angle = fullTurnRadians * j / rock.sides
        const reach = r * width * radius[j % rock.sides]
        const across = Math.sin(angle) * reach * rock.back
        const along = Math.cos(angle) * reach - height * up * rock.taper
        const px = x + along * cos + across * sin, pz = z + across * cos - along * sin
        const local = groundHeight({ x: px, z: pz })
        const y = local + (base - local) * Math.max(0, up) * rock.slope + height * (up - rock.buried) + along * rock.gouge
        pin(px, y, pz, ink, light, row, j, rock.sides + 1)
      }
    }
  }

  function bloom(x: number, z: number, base: number, scale: number) {
    const ink = polyps.colors[Math.floor(random() * polyps.colors.length)]
    for (let i = 0; i < polyps.stems; i++) {
      const a = i * polyps.twist
      const length = (polyps.tall + polyps.spread * random()) * scale
      const lean = polyps.incline * random() * scale
      for (const [row, [level, radius, tone]] of polyps.rings.entries()) {
        for (let j = 0; j <= polyps.sides; j++) {
          const angle = fullTurnRadians * j / polyps.sides
          const s = level * lean + lean * half
          pin(x + s * Math.cos(a) + radius * scale * Math.sin(angle), base + level * length, z + s * Math.sin(a) + radius * scale * Math.cos(angle), ink, tone, row, j, polyps.sides + 1)
        }
      }
    }
  }

  return { shale, bloom }
}
