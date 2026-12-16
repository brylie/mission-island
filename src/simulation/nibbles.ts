import { highwoodGroundAt } from '../worlds/starter/highwood-habitat.ts'
import { groundHeight } from '../terrain.ts'
import { canOccupyGround } from './movement.ts'
import { daySeconds, hoursPerDay } from '../weather.ts'
import { offset, distance, type Point, type Pose } from '../world.ts'
import { browseRun, woodland } from '../worlds/starter/layout/wildlife.ts'
import { restHeight } from './turf.ts'

const f = browseRun.foraging
const recovery = f.regrowHours * daySeconds / hoursPerDay
export type Bite = Point & { cut: number }

// Like pasture turf, mouths work in real seconds and green shoots follow
// island time. A sleeping route catches up only when someone comes back.
export function browsePatches() {
  const patches: Bite[] = []
  let previous = 0
  function grow(now: number) {
    const elapsed = Math.max(0, now - previous)
    previous = now
    for (let i = patches.length - 1; i >= 0; i--) {
      patches[i].cut -= elapsed / recovery
      if (patches[i].cut <= 0) patches.splice(i, 1)
    }
  }
  function bite(pose: Pose, dt: number) {
    const mouth = offset(pose, 0, f.mouth)
    let patch = patches.find((p) => distance(p, mouth) < f.radius)
    if (!patch) {
      patch = { ...mouth, cut: 0 }
      if (patches.length === f.limit) patches.shift()
      patches.push(patch)
    }
    patch.cut = Math.min(1, patch.cut + dt / f.biteSeconds)
    return patch.cut === 1
  }
  function spent(at: Point) {
    return patches.some((p) => p.cut >= f.spent && distance(p, at) < f.radius + f.mouth)
  }
  // Check only on arrival, when there is time to turn off the worn strip.
  function verge(pose: Pose) {
    const y = groundHeight(pose)
    let best = -Infinity, towards: number | undefined
    for (const angle of f.angles) {
      const heading = pose.heading + angle
      const mouth = offset({ ...pose, heading }, 0, f.mouth)
      if (spent(mouth) || !canOccupyGround(mouth, woodland.roe.radius, woodland.roe.shore)) continue
      const ground = highwoodGroundAt(mouth)
      const grade = Math.abs(y - groundHeight(mouth)) / f.mouth
      if (ground.rock > f.maxRock || grade > browseRun.grade || ground.slope > browseRun.grade) continue
      const appeal = ground.gapPatch + ground.wetness - ground.rock - grade
      if (appeal > best) {
        best = appeal
        towards = heading
      }
    }
    return towards
  }
  const frame = () => patches.map(({ x, z, cut }) => ({ x, z, cut: cut * (1 - restHeight) }))
  return { grow, bite, spent, verge, frame }
}
