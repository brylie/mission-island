import type { MeshFactory } from '../island-meshes'
import { blend, clamp } from '../math/noise'
import { shorebirds } from '../simulation/oystercatchers'
import type { WildlifeFrame } from '../wildlife'
import { distance, type Point } from '../world'
import { strandArt as g } from './geometry/shell-strand'
import { createOystercatcher } from './oystercatcher'
import { shellStrands } from './shell-strand'

function visitor(meshes: MeshFactory) {
  const prop = createOystercatcher(meshes)
  prop.root.scaling.setAll(g.scale)
  return { ...prop, id: '', time: -Infinity, probe: 0, stride: 0 }
}

export function strandVisitors(meshes: MeshFactory) {
  const pool: ReturnType<typeof visitor>[] = []
  const strands = shellStrands(meshes)
  return ({ time, camera, weather, seek }: WildlifeFrame, walkers: readonly Point[]) => {
    strands(camera)
    const birds = camera.y > g.ceiling ? [] : shorebirds(camera, time, weather.hour, walkers)
    for (const bird of pool) {
      if (bird.id && !birds.some((b) => b.id === bird.id)) {
        bird.id = ''
        bird.root.setEnabled(false)
      }
    }
    for (const target of birds) {
      let bird = pool.find((b) => b.id === target.id) ?? pool.find((b) => !b.id)
      if (!bird) {
        bird = visitor(meshes)
        pool.push(bird)
      }
      const { root } = bird
      const elapsed = time - bird.time
      const moving = !seek && bird.id === target.id && elapsed > 0 && elapsed <= g.travel
      const stride = moving ? clamp(distance(root.position, target) / elapsed / g.step) : target.stride
      const mix = moving ? 1 - Math.exp(-g.response * elapsed) : 1
      bird.id = target.id
      bird.time = time
      bird.stride = blend(bird.stride, stride, mix)
      bird.probe = blend(bird.probe, target.activity === 'probing' && stride < g.relax ? 1 : 0, mix)
      root.setEnabled(true)
      root.position.set(target.x, target.y, target.z)
      const yaw = target.heading - root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * mix
      bird.pose(time + target.phase, true, bird.stride, bird.probe)
    }
  }
}
