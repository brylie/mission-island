import { oddWorkLook } from './assets/geometry/odd-jobs'
import { oddJob, oddSite, oddTasks, oddWhere, searchArea, type OddTask } from './odd-jobs'
import type { Snapshot } from './protocol'
import { bearingDegrees, compassName } from './spotting'
import { distance, type Point } from './world'

const { map: look } = oddWorkLook
const edgeWidth = 1.2
const half = 0.5

// Waiting spots are small gold dots and the hand-in place is teal. A search shows only the area worth
// walking, at true size, and it closes in as the crew reads each sign.
export function drawOddJobs(state: Snapshot, viewer: number, paint: (x: number, z: number, color: string, radius: number) => void, ring: (at: Point, metres: number) => void) {
  const dot = ({ x, z }: Point, color: string, radius: number) => {
    paint(x, z, look.edge, radius + edgeWidth)
    paint(x, z, color, radius)
  }
  for (const task of oddTasks(state)) {
    const { kind } = oddJob(task.id)
    const site = oddSite(task)
    if (kind === 'search' && !task.figure!.met) {
      const area = searchArea(task)
      ring(area, area.radius)
      continue
    }
    for (const { at, by } of task.spots) if (by === null && kind !== 'search') dot(site.spots[at], look.spotColor, look.spot)
    if (kind === 'fire') dot(site.at!, look.urgent, look.callout)
    if (task.figure) dot(task.figure, look.urgent, look.callout)
    const homeward = task.figure ? task.figure.lead !== null : task.spots.some(({ by }) => by === viewer)
    if (site.home && homeward) dot(site.home, look.homeColor, look.home)
  }
}

interface MapFrame { key: string, name: string, centre: Point, width: number, height: number }

const { frame: closeUp } = look
const frames = new Map<number, MapFrame>()

function ringEdges(task: OddTask) {
  const { x, z, radius } = searchArea({ ...task, spots: task.spots.map(({ at }) => ({ at, by: null })) })
  return [{ x: x - radius, z: z - radius }, { x: x + radius, z: z + radius }]
}

// The ground a job covers. It is fixed for the whole job, so the land under it is painted only once.
function frameOf(task: OddTask): MapFrame {
  const known = frames.get(task.run)
  if (known) return known
  const { spots, home, at, name } = oddSite(task)
  // A search is framed by its first, widest ring. The walker's own spot must not shape the map.
  const points = oddJob(task.id).kind === 'search' ? [...spots, home, ...ringEdges(task)] : [...spots, home, at, task.figure]
  const span = (axis: 'x' | 'z') => {
    const values = points.flatMap((point) => point ? [point[axis]] : [])
    const low = Math.min(...values) - closeUp.marginM, high = Math.max(...values) + closeUp.marginM
    return { middle: (low + high) * half, size: Math.max(closeUp.leastM, high - low) }
  }
  const x = span('x'), z = span('z')
  const frame = { key: `${task.id}-${task.site}-${task.run}`, name, centre: { x: x.middle, z: z.middle }, width: x.size, height: z.size }
  frames.clear()
  frames.set(task.run, frame)
  return frame
}

let shown: string | undefined

// The close-up to use, or nothing for the whole island. It holds on a little past the edge, so the map
// does not flicker when someone walks along it.
export function oddJobFrame(state: Snapshot, viewer: number, wholeScale: number, map: { width: number, height: number }) {
  const player = state.players.find(({ id }) => id === viewer)
  const task = state.jobs.active || state.events.fire || player?.seat ? undefined : oddTasks(state).at(0)
  const frame = task && frameOf(task)
  const slack = frame?.key === shown ? closeUp.leaveM : 0
  const inside = player && frame && Math.abs(player.x - frame.centre.x) < frame.width * half + slack && Math.abs(player.z - frame.centre.z) < frame.height * half + slack
  const closer = frame && Math.min(map.width / frame.width, map.height / frame.height) > wholeScale * closeUp.worthwhile
  shown = inside && closer ? frame.key : undefined
  return shown ? frame : undefined
}

// What the map shows of the work, for anyone who cannot see it.
export function oddJobMapLabel(state: Snapshot, viewer: number) {
  const player = state.players.find(({ id }) => id === viewer)
  return oddTasks(state).map((task) => {
    const { title } = oddJob(task.id)
    return player ? `${title}, ${wayTo(player, oddWhere(task))}` : title
  }).join('. ')
}

const roundM = 5
export function wayTo(from: Point, to: Point) {
  const metres = Math.max(roundM, Math.round(distance(from, to) / roundM) * roundM)
  return `about ${metres} m ${compassName(bearingDegrees(from, to))}`
}
