import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { createCrew } from './assets/crew'
import type { MeshFactory } from './island-meshes'
import { createOddJobsView, type RoadsideFrame } from './odd-jobs-view'
import type { Snapshot } from './protocol'
import { createWestView } from './west-track-view'
import type { Point } from './world'

type Locate = (tag: HTMLElement, at: Point, y: number) => void

// People and things that come and go along the island's paths: Jo's walk and the day's odd jobs.
export function createRoadsideViews(m: MeshFactory, contact: ShaderMaterial, markers: HTMLElement, crew: readonly ReturnType<typeof createCrew>[]) {
  const west = createWestView(m, contact, markers)
  const odd = createOddJobsView(m, contact, markers, crew)
  return {
    update(state: Snapshot | undefined, viewer: number, frame: RoadsideFrame) {
      const { camera, factor, delta, time } = frame
      west.update(state, camera, factor, delta, time)
      odd.update(state, viewer, frame)
    },
    caption(locate: Locate) {
      west.caption(locate)
      odd.caption(locate)
    },
  }
}
