import type { MeshFactory } from '../island-meshes'
import { groundHeight } from '../terrain'
import { shorebirds } from '../simulation/oystercatchers'
import type { WildlifeFrame } from '../wildlife'
import type { Point } from '../world'
import { firstStep, stepAlongSand } from './strand-steps'
import { strandArt as g } from './geometry/shell-strand'
import { createOystercatcher } from './oystercatcher'
import { shellStrands } from './shell-strand'

function visitor(meshes: MeshFactory) {
  const prop = createOystercatcher(meshes)
  prop.root.scaling.setAll(g.scale)
  return { ...prop, step: firstStep() }
}

export function strandVisitors(meshes: MeshFactory) {
  const pool: ReturnType<typeof visitor>[] = []
  const strands = shellStrands(meshes)
  return ({ time, camera, weather, seek, survey }: WildlifeFrame, walkers: readonly Point[]) => {
    strands(camera)
    const birds = camera.y > g.ceiling ? [] : survey?.shore ?? shorebirds(camera, time, weather.hour, walkers)
    for (const bird of pool) {
      if (bird.step.id && !birds.some((b) => b.id === bird.step.id)) {
        bird.step.id = ''
        bird.root.setEnabled(false)
      }
    }
    for (const target of birds) {
      let bird = pool.find((b) => b.step.id === target.id) ?? pool.find((b) => !b.step.id)
      if (!bird) {
        bird = visitor(meshes)
        pool.push(bird)
      }
      const { root } = bird
      const pose = stepAlongSand(bird.step, target, time, seek)
      root.setEnabled(true)
      root.position.set(pose.x, groundHeight(pose), pose.z)
      root.rotation.y = pose.heading
      bird.pose(time + target.phase, true, pose.stride, pose.probe, pose.feet)
    }
  }
}
