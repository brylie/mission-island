import { alongPath, teaRoute } from './garden-guest.ts'
import { teaDrive } from './worlds/starter/residents/wren-route.ts'
import { yard } from './assets/geometry/yard.ts'
import { homeware } from './assets/geometry/yard-ware.ts'
import { offset } from './world.ts'
import { coversSeat, cushionFor, cushionTop, leavesKneeRoom } from './sitting.ts'
import { plank } from './gate-repair.ts'
import type { Snapshot } from './protocol.ts'
import { isInsideTruck } from './simulation/movement.ts'
import type { Point } from './world.ts'
import { arrangements, belonging, catalogue, fits, flatWeave, layout, sits, type Decision, type Design } from './yard.ts'

const half = 0.5
const reach = 0.42
const loose = 0.55
const cart = 1.24
const ball = 0.18
const { columns, rows } = yard

// With a border open all the way around, every patch of open lawn must
// have a way out. Don't make either player jump a wall to get home.
export function openLawn(parts: readonly Design[]) {
  const tiles = new Uint8Array(columns * rows)
  const queue: number[] = []
  for (const piece of parts) {
    if (flatWeave(piece.id)) continue
    for (let z = piece.row; z < piece.row + piece.rows; z++) {
      const start = z * columns + piece.col
      tiles.fill(1, start, start + piece.cols)
    }
  }
  function visit(i: number) {
    if (tiles[i] !== 0) return
    tiles[i] = 1
    queue.push(i)
  }
  for (let i = 0; i < tiles.length; i++) {
    if (i < columns || i >= tiles.length - columns || i % columns === 0 || i % columns === columns - 1) visit(i)
  }
  for (const i of queue) {
    visit(i - columns)
    visit(i + columns)
    if (i % columns !== 0) visit(i - 1)
    if (i % columns !== columns - 1) visit(i + 1)
  }
  return !tiles.includes(0)
}

export function yardSolids(state: Pick<Snapshot, 'greenLife'>) {
  return arrangements(state.greenLife?.garden).flatMap((piece) => {
    if (flatWeave(piece.id)) return []
    const [width, , depth] = catalogue(piece.id)!.size
    const box = (z: number, d: number, h: number) =>
      plank(offset(piece, -width * half, z), offset(piece, width * half, z), d, h)
    if (!sits(piece.id)) return [box(0, depth, piece.h)]
    const { rest, leg } = homeware.seat
    return [box(0, depth, cushionTop), box(-rest, leg, piece.h)]
  })
}

function reason(state: Snapshot, d: Design) {
  const guest = teaRoute(state, teaDrive)
  if (guest && (coversSeat(d, guest.place) || alongPath(guest.path, d))) return 'Leave Wren a way home'
  for (const player of state.players) {
    const resting = cushionFor(state, player.sitting)
    if (resting && coversSeat(d, resting)) return 'Someone is sitting here'
  }
  const near = (p: Point, space: number) => Math.abs(p.x - d.x) < d.w * half + space && Math.abs(p.z - d.z) < d.d * half + space
  if (state.players.some((p) => near(p, reach))) return 'Leave room for both of you'
  if (state.items.some((p) => !p.delivered && p.holder === null && near(p, loose))
    || state.play?.pieces.some((p) => near(p, ball))) return 'Pick up the things here first'
  if (state.basket && 'parked' in state.basket && near(state.basket.parked, loose)) return 'Move the market basket first'
  const barrow = state.farmWork.barrow
  const buffer = Math.hypot(d.w, d.d) * half
  if ((barrow && near(barrow, cart)) || [state.truck, ...Object.values(state.vehicles)].some((truck) => isInsideTruck(truck, d, buffer))) return 'Move the wheels first'
}

export function changeProblem(state: Snapshot, change: Decision) {
  const garden = state.greenLife?.garden
  const item = catalogue(change.id)!
  const current = belonging(garden, item.id)
  if (change.version !== (current?.version ?? 0)) return 'Your friend changed this. Pick it again.'
  if (current?.at) {
    const busy = reason(state, layout(item, current.at))
    if (busy) return busy
  }
  if (!change.at) return current?.at ? undefined : 'Already put away'
  const next = layout(item, change.at)
  const others = arrangements(garden).filter((p) => p.id !== next.id)
  if (!fits(next, others)) return 'This spot is full'
  if (!leavesKneeRoom([...others, next])) return 'Leave a space in front of the seat'
  if (!openLawn([...others, next])) return 'Leave a path through'
  return reason(state, next)
}
