import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { strandPoint, strandsNear, type Strand } from '../simulation/strand'
import { groundHeight, waterLevel } from '../terrain'
import { distance, type Point } from '../world'
import { strandArt as g } from './geometry/shell-strand'
import { half, sceneryBatch, turn, type Props, type Vec3 } from './walk-kit'

const alternate = 2
function shell(ink: Props, base: Vec3, yaw: number, size: number, palette: readonly string[], hollow: boolean) {
  const [x, y, z] = base
  function ray(i: number, extent: number): Vec3 {
    const theta = yaw + (i / g.ribs - half) * (g.fan + g.fan)
    const r = size * extent
    const flute = i % alternate * g.flute
    const height = hollow ? extent * g.convex : Math.sin(extent * Math.PI) * g.convex
    return [x + Math.sin(theta) * r, y + size * (height + flute), z + Math.cos(theta) * r]
  }
  for (let i = 0; i < g.ribs; i++) {
    const a = ray(i, g.rim), b = ray(i + 1, g.rim)
    ink.face(base, b, a, a, palette[i % palette.length])
    ink.face(a, b, ray(i + 1, 1), ray(i, 1), palette[(i + 1) % palette.length])
  }
}

function wrack(ink: Props, random: () => number, base: Vec3, floor: (x: number, z: number) => number) {
  for (let i = 0; i < g.ribbons; i++) {
    const angle = random() * turn, length = (half + random()) * g.frond
    const tint = g.weed[i % g.weed.length]
    let a = base, b = base
    for (let j = 1; j <= g.segments; j++) {
      const t = j / g.segments, yaw = angle + Math.sin(t * g.curl) * half
      const x = base[0] + Math.sin(yaw) * t * length, z = base[2] + Math.cos(yaw) * t * length
      const width = g.width * (1 - g.taper * t)
      const y = floor(x, z) + g.strand + Math.abs(Math.sin(t * g.wave + i)) * g.undulate
      const c: Vec3 = [x - Math.cos(yaw) * width, y, z + Math.sin(yaw) * width]
      const d: Vec3 = [x + Math.cos(yaw) * width, y + g.lift, z - Math.sin(yaw) * width]
      if (j === 1) ink.face(a, d, c, c, tint)
      else ink.face(a, b, d, c, tint)
      if (j === g.segments && i % alternate) ink.pad(c, g.bubbles, tint, yaw)
      a = c
      b = d
    }
  }
}

function drift(m: MeshFactory, strip: Strand) {
  const root = new TransformNode('Shell strand', m.scene)
  root.position.set(strip.x, waterLevel, strip.z)
  const random = seededRandom(strip.key), ink = sceneryBatch(m, root, random)
  const floor = (x: number, z: number) => groundHeight({ x: x + strip.x, z: z + strip.z }) - waterLevel
  for (let i = 0; i < g.clusters; i++) {
    const along = (i + random() - g.clusters * half) * g.spacing
    const at = strandPoint(strip, along, random() * g.scatter - g.wet)
    const x = at.x - strip.x, z = at.z - strip.z
    const y = floor(x, z)
    if (y < g.lower || y > g.high) continue
    const hinge: Vec3 = [x, y + g.lift, z]
    const yaw = random() * turn, width = g.size + random() * g.variety
    shell(ink, hinge, yaw, width, i % alternate ? g.mussel : g.shell, false)
    if (random() < g.paired) shell(ink, hinge, yaw + g.hingeAngle, width, g.inner, true)
    const stone = strandPoint(strip, along + g.hinge, g.beach * random())
    ink.pad([stone.x - strip.x, groundHeight(stone) - waterLevel, stone.z - strip.z], g.stone, g.pebbles[i % g.pebbles.length], yaw)
    if (i % g.tangles === 0) wrack(ink, random, hinge, floor)
  }
  ink.build('Ribbed shells and wet wrack', false)
  return root
}

export function shellStrands(m: MeshFactory) {
  const visible = new Map<number, { site: Point, root: TransformNode }>()
  return (eye: Point & { y: number }) => {
    const low = Math.abs(eye.y - waterLevel) < g.ceiling
    for (const [key, { site, root }] of visible) {
      if (low && distance(eye, site) <= g.drop) continue
      root.dispose()
      visible.delete(key)
    }
    if (!low) return
    for (const site of strandsNear(eye, g.reach)) {
      if (!visible.has(site.key)) visible.set(site.key, { site, root: drift(m, site) })
    }
  }
}
