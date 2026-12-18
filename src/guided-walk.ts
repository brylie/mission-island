import { distance, type Point } from './world.ts'

export const earshotM = 12
const followGapM = 2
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
    const turn = legs[i + 1]
    const following = turn?.end
    const next = following && left < arrivalM ? following : end
    function lead(leader: Point) {
      const x = leader.x - here.x, z = leader.z - here.z
      if (distance(leader, here) > earshotM) return 0
      const forward = x * dx + z * dz
      const side = Math.abs(x * dz - z * dx)
      // Prefer the nearer leg where the corridors overlap. A switchback
      // must not turn a player behind us into a leader.
      if (turn && forward > 0 && left < earshotM) {
        const tx = (turn.end.x - end.x) / turn.metres
        const tz = (turn.end.z - end.z) / turn.metres
        const a = leader.x - end.x, b = leader.z - end.z
        const past = a * tx + b * tz
        const offset = Math.abs(a * tz - b * tx)
        if (past > 0 && past <= turn.metres && offset < side) {
          return offset <= trailWidthM && left + past <= earshotM ? left + past : 0
        }
      }
      if (side > trailWidthM) return 0
      // Walk all the way in when the leader waits at the destination.
      if (!following && distance(leader, end) <= arrivalM) return earshotM
      return Math.max(0, forward)
    }
    function gap(leader: Point) {
      const metres = lead(leader)
      return metres > followGapM ? metres : 0
    }
    const ahead = (leader: Point) => gap(leader) > 0
    return { ...here, heading: Math.atan2(dx, dz), next, ahead, gap }
  }
  return { length, legs, at }
}
