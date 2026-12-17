import { skull } from './geometry/crew-scalp.ts'

export { skull } from './geometry/crew-scalp.ts'

const centerColumn = 2, widthColumn = 3, depthColumn = 4
const previousOffset = 2

// Tangents shared between adjacent sections round the jaw without moving hat or hair anchors.
export function headSection(height: number) {
  const last = skull.length - 1
  const y = Math.max(skull[0][0], Math.min(height, skull[last][0]))
  const row = Math.max(1, skull.findIndex((section) => section[0] >= y))
  const lo = skull[row - 1], hi = skull[row]
  const before = skull[Math.max(0, row - previousOffset)], after = skull[Math.min(last, row + 1)]
  const span = hi[0] - lo[0], t = (y - lo[0]) / span
  function interpolate(column: number) {
    const delta = hi[column] - lo[column]
    const start = span * (hi[column] - before[column]) / (hi[0] - before[0])
    const end = span * (after[column] - lo[column]) / (after[0] - lo[0])
    return lo[column] + t * delta + t * (1 - t) * ((1 - t) * (start - delta) + t * (delta - end))
  }
  return { center: interpolate(centerColumn), width: interpolate(widthColumn), depth: interpolate(depthColumn) }
}
