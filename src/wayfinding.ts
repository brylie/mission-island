import { distance, type Point } from './world.ts'

export function routeUntil(path: readonly Point[], end: Point) {
  let nearest = Infinity
  let segment = 0
  let point = path[0]
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i]
    const dx = b.x - a.x, dz = b.z - a.z
    if (!dx && !dz) continue
    const t = Math.max(0, Math.min(1, ((end.x - a.x) * dx + (end.z - a.z) * dz) / (dx * dx + dz * dz)))
    const projected = { x: a.x + dx * t, z: a.z + dz * t }
    const gap = distance(projected, end)
    if (gap >= nearest) continue
    nearest = gap
    segment = i
    point = projected
  }
  return [...path.slice(0, segment), point]
}

export type Waypoint = Point & { y: number }

export function waypointsAlongPath(path: readonly Waypoint[], spacing: number) {
  const points: Waypoint[] = []
  if (!Number.isFinite(spacing) || spacing <= 0) return points
  let next = spacing
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i]
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
    const length = Math.hypot(dx, dy, dz)
    for (; next < length; next += spacing) {
      const t = next / length
      points.push({ x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t })
    }
    next -= length
  }
  return points
}
