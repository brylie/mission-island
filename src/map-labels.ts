// A crew name can fit above, below or beside an island landmark. Find
// the closest free rectangle while keeping the dot on the player.
type Bounds = { top: number, bottom: number, left: number, right: number }
const gap = 4

function roomInColumn(at: Bounds, screen: Bounds, column: Bounds[]) {
  const shifts = [0, screen.top + gap - at.top, screen.bottom - gap - at.bottom]
  for (const p of column) shifts.push(p.top - gap - at.bottom, p.bottom + gap - at.top)
  shifts.sort((a, b) => Math.abs(a) - Math.abs(b))
  return shifts.find((dy) => at.top + dy >= screen.top + gap && at.bottom + dy <= screen.bottom - gap
    && column.every((p) => at.top + dy >= p.bottom + gap || at.bottom + dy <= p.top - gap))
}

export function nameOffset(at: Bounds, screen: Bounds, taken: Bounds[]) {
  const shifts = [0, screen.left + gap - at.left, screen.right - gap - at.right]
  for (const p of taken) shifts.push(p.left - gap - at.right, p.right + gap - at.left)
  let dx = 0, dy = 0, best = Infinity
  for (const x of shifts) {
    if (x * x >= best || at.left + x < screen.left + gap || at.right + x > screen.right - gap) continue
    const column = taken.filter((p) => p.left < at.right + x + gap && at.left + x < p.right + gap)
    const y = roomInColumn(at, screen, column)
    if (y === undefined) continue
    const score = x * x + y * y
    if (score >= best) continue
    best = score
    dx = x
    dy = y
  }
  return { dx, dy }
}
