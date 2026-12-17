import { distance, type Point } from './world.ts'

export const earshotM = 12
const followGapM = 1.4
const arrivalM = 3
const trailWidthM = 6

// Distance along the path survives a save. A leader can aim for the next
// leg before the walker reaches a turn, without cutting the corner.
export function guidedWalk(points: readonly Point[]) {
  let length = 0
  const legs = points.slice(1).map((end, i) => {
    const start = points[i]
    const metres = distance(start, end)
    length += metres
    return { start, end, until: length, metres }
  }).filter((leg) => leg.metres > 0)

  function at(along: number) {
    const i = legs.findIndex((leg) => along < leg.until)
    if (i < 0 || along < 0) return
    const { start, end, until, metres } = legs[i]
    const dx = (end.x - start.x) / metres
    const dz = (end.z - start.z) / metres
    const left = until - along
    const here = { x: end.x - left * dx, z: end.z - left * dz }
    const following = legs[i + 1]?.end
    const next = following && left < arrivalM ? following : end
    function ahead(leader: Point) {
      const x = leader.x - here.x, z = leader.z - here.z
      return distance(leader, here) <= earshotM && Math.abs(x * dz - z * dx) <= trailWidthM
        && (x * dx + z * dz > followGapM || (!following && distance(leader, end) <= arrivalM))
    }
    return { ...here, heading: Math.atan2(dx, dz), next, ahead }
  }
  return { length, legs, at }
}
