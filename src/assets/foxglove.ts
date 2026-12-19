import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { siblingInstance } from './sibling-instance'
import { coastalProfile } from './coastal-profiles'
import { foxgloveRosette, foxgloveSpike } from './geometry/foxglove'

const seedMultiplier = 2654435761
const piRadiansPerTurn = 2
const half = 0.5
const stemSwayAmplitude = 0.026
const stemSwayFrequency = 1.6

function repeatProfile(meshes: MeshFactory, parent: TransformNode, name: string, profile: typeof foxgloveRosette.leaf | typeof foxgloveSpike.bells) {
  const sources: ReturnType<typeof coastalProfile>[] = []
  return (index: number) => {
    const slot = index % profile.colors.length
    const source = sources[slot]
    if (!source) {
      const first = coastalProfile(meshes, parent, name, profile.colors[slot], profile.shape, profile.segments)
      sources[slot] = first
      return first
    }
    const next = siblingInstance(source)
    meshes.shadows.addShadowCaster(next, false)
    return next
  }
}

export function createFoxglove(meshes: MeshFactory, seed: number) {
  const random = seededRandom(Math.imul(seed, seedMultiplier))
  const root = new TransformNode('Foxglove rosette', meshes.scene)
  const { leaf: leaves } = foxgloveRosette
  const { stem: spike, bells } = foxgloveSpike
  const tall = spike.height + random() * spike.heightVariation
  const turn = random() * Math.PI * piRadiansPerTurn
  const nextLeaf = repeatProfile(meshes, root, 'Creased basal leaf', leaves)
  for (let i = 0; i < leaves.count; i++) {
    const leaf = nextLeaf(i)
    leaf.rotation.y = turn + i * leaves.spread
    leaf.scaling.setAll(leaves.minimumScale + leaves.scaleRange * random())
    leaf.rotation.x = leaves.tiltStep * (i % leaves.tiltLevels)
  }
  const stem = new TransformNode('Flower spike', meshes.scene)
  stem.parent = root
  meshes.cylinder(0, tall * half, 0, spike.top, spike.bottom, tall, spike.segments, spike.color, stem)
  const nextBell = repeatProfile(meshes, stem, 'Foxglove bell', bells)
  for (let i = 0; i < bells.count; i++) {
    const t = i / (bells.count - 1)
    const bell = nextBell(i)
    bell.position.y = tall * (bells.height.start + bells.height.span * t)
    bell.rotation.y = turn + Math.sin(i * bells.yaw.frequency) * bells.yaw.amplitude
    bell.rotation.x = bells.pitch.base - bells.pitch.variation * t
    bell.scaling.setAll(bells.scale.base - bells.scale.taper * t)
  }
  return { root, sway(time: number) {
    stem.rotation.z = stemSwayAmplitude * Math.sin(time * stemSwayFrequency + turn)
  } }
}
