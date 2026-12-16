import { stepS } from '../habitat/habitat-state.ts'
import { createForestLife, type ForestFrame } from '../simulation/forest-life.ts'
import type { WildlifeFrame } from '../wildlife.ts'

const maxPreviewSteps = 3

// Only an ordinary landscape study follows the orbit camera.
export function forestPreview() {
  let run: ReturnType<typeof createForestLife> | undefined, previous = -Infinity
  let frame: ForestFrame | undefined
  return ({ time, camera, weather, seek, farmTime, survey }: WildlifeFrame, supplied?: ForestFrame) => {
    // An empty survey is still an observation. Moving the camera must
    // never wake a second population away from the visitor.
    if (survey || supplied) {
      run = undefined
      frame = undefined
      return supplied
    }
    if (!run || seek || time < previous) {
      run = createForestLife()
      previous = time - stepS
    }
    const observer = { x: camera.x, z: camera.z, connected: true, sleeping: false, id: 0, seat: null }
    previous = Math.max(previous, time - maxPreviewSteps * stepS)
    while (previous + stepS <= time) {
      frame = run({ players: [observer], weather, islandTime: farmTime ?? time }, stepS, true)
      previous += stepS
    }
    return frame
  }
}
