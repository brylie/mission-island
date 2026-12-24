import { urgentCallout } from './odd-jobs.ts'
import { earshotM, guidedWalk } from './guided-walk.ts'
import { canCarry, carriedPiece } from './recreation.ts'
import { headwaters } from './assets/geometry/headwaters.ts'
import type { Player, Snapshot } from './protocol.ts'
import { westTrackStep, type WestTrackFacts } from './storylines/west-track.ts'
import { dawnsBetween, daySeconds } from './weather.ts'
import { westBends } from './assets/geometry/west-bends.ts'
import { westFooting } from './west-track.ts'
import { crewWalkSpeed, distance, type Point } from './world.ts'

// Final climb, from the split pine to the rock shelf. Reuse the worn line
// between bends so the night walk stays in the existing forest clearing.
export const westKit = westFooting[9]
export const westShelter = westFooting[14]
export const westPine = westFooting[10]
export const midTrail = westFooting[12]
export { westBends, earshotM }
export const westReachM = 2.5

export const pairedPrint = 2

export interface WestWalk {
  clearedAt: number
  kit?: true
  revision: number
  arrivedRevision?: number
  print?: 1 | typeof pairedPrint
  strips: (number | null)[]
  markedAt?: number
  outcome?: 'crew' | 'patrol'
  outing?: { practice: boolean, along: number, guiding: boolean }
}

// The approach only leads to an uncollected bundle. At a bend show
// exactly the choices still available, or the sail that guides this walk.
export function bundleWaiting(west?: WestWalk) {
  return Boolean(west && !west.kit)
}

export function bendMarker(west: WestWalk | undefined, bend: number, spot: number) {
  if (!west?.kit || (west.outcome && !west.outing)) return
  if (west.strips[bend] === spot) return 'sail'
  if (bend <= west.strips.indexOf(null)) return 'loop'
}

function phase(west?: WestWalk): WestTrackFacts['phase'] {
  if (west?.outing) return west.outing.guiding ? 'guiding' : west.outing.practice ? 'practice' : 'help'
  if (west?.outcome) return west.outcome === 'crew' ? 'done' : 'patrol'
  return 'idle'
}

export function westStep(state: Snapshot) {
  const west = state.greenLife?.west
  const both = 2
  return westTrackStep({
    roadClear: Boolean(west),
    invited: Boolean(west?.kit),
    markers: west?.markedAt !== undefined ? both : west?.strips.some((spot) => spot !== null) ? 1 : 0,
    dawns: dawnsBetween(west?.markedAt ?? state.islandTime, state.islandTime),
    hour: state.weather.hour,
    busy: state.mission !== 'complete' || Boolean(state.events.fire) || urgentCallout(state),
    phase: phase(west),
    signaling: westVisitor(state)?.relay !== undefined,
  })
}

type Reply = 'west-help' | 'west-patrol' | 'west-practice' | 'west-handover' | 'west-stop'
export function westChoices(state: Snapshot, player: Player): { action: Reply, subject: number, label: string }[] {
  const west = state.greenLife?.west
  if (west?.markedAt === undefined || !westHandsFree(state, player)) return []
  // Both dawn and a new choice invalidate replies from an old Guide.
  const subject = Math.floor(state.islandTime / daySeconds) + west.revision
  if (west.outing) return west.outing.practice
    ? [{ action: 'west-stop', subject, label: 'End the practice walk' }]
    : [{ action: 'west-handover', subject, label: 'Ask patrol to take over' }]
  const { step } = westStep(state)
  if (step === 'practice') return [{ action: 'west-practice', subject, label: 'Walk with Jo in daylight' }]
  if (step === 'call') return [
    { action: 'west-help', subject, label: 'We’ll guide Jo' },
    { action: 'west-patrol', subject, label: 'Ask patrol to go' },
  ]
  return []
}

// A strip marks a turn. Save distance walked, deriving Jo’s pose from the
// same two choices on every client, including after a reconnect.
function westRoute(strips: (number | null)[]) {
  const [first, second] = westBends.map(({ spots, passing }, index) => {
    const choice = strips[index] ?? 0
    const point = spots[choice]
    return { x: point.x, z: point.z + passing[choice] }
  })
  const path = guidedWalk([westPine, first, midTrail, second, westShelter])
  return { ...path, turns: path.legs.filter(({ end }) => end === first || end === second) }
}

export function westLength(strips: (number | null)[]) {
  return westRoute(strips).length
}

function onFoot(player: Player) {
  return player.connected && player.grounded && !player.sleeping && !player.swimming && !player.seat
    && player.sitting === undefined && !player.truckSurface && !player.onBed
}

export function westHandsFree(state: Snapshot, player: Player) {
  return onFoot(player) && canCarry(state, player) && !carriedPiece(state, player) && !state.handcart?.grips.includes(player.id)
}

export function besideWalker(player: Player, here: Point) {
  return onFoot(player) && distance(player, here) <= earshotM
}

// Take short steps near the guide and lengthen them as a gap opens up.
const walkingGapM = 3.5
const catchUpPace = 10

export function westVisitor(state: Snapshot) {
  const west = state.greenLife?.west
  if (!west?.outing) return
  const { along, guiding } = west.outing
  const path = westRoute(west.strips)
  const pose = path.at(along)
  if (!pose) return
  const { ahead, gap, ...here } = pose
  const nearby = state.players.filter((p) => besideWalker(p, here))
  const turn = path.turns.findIndex(({ until }) => along < until)
  const bend = guiding && turn >= 0 ? turn : undefined
  const strip = bend !== undefined ? westBends[bend].spots[west.strips[bend]!] : undefined
  const signal = state.westSignal
  const relay = signal && signal.bend === bend && strip
    && state.players.some((p) => p.id === signal.player && distance(p, strip) <= westReachM && westHandsFree(state, p))
    ? bend
    : undefined
  // The scout can wait at the sail while a companion catches up to Jo.
  const accompanied = nearby.some((p) => relay === undefined || p.id !== signal?.player)
  const scout = accompanied || relay !== undefined ? strip : undefined
  const companion = state.westCompanion !== undefined && nearby.find((p) => p.id === state.westCompanion)
  const waiting = Boolean(companion && !ahead(companion) && state.players.some((p) => p.id !== companion.id && p.connected))
  const lead = Math.max(0, ...nearby.map(gap))
  const pace = relay !== undefined ? crewWalkSpeed : Math.min(catchUpPace, crewWalkSpeed * lead / walkingGapM)
  const moving = guiding && !waiting && accompanied && pace > 0
  return { ...here, moving, pace, bend, scout, relay, accompanied, waiting, stopAt: path.turns[turn]?.until }
}

// Face the approach even when Jo passes right beside the scout. Resume
// the player's heading as soon as the rendered feet have ground to cover.
const settledM = 0.01
export function westSignalPose(signal: Snapshot['westSignal'], player: Player, feet: Point) {
  if (signal?.player !== player.id || distance(player, feet) > settledM) return player
  const approach = signal.bend === 0 ? westPine : midTrail
  return { x: player.x, z: player.z, heading: Math.atan2(approach.x - player.x, approach.z - player.z) }
}

export function westWait(state: Snapshot, player: Player, jo = westVisitor(state)) {
  if (!jo || jo.bend === undefined || jo.moving || jo.relay !== undefined || distance(player, jo) > westReachM) return
  const release = state.westCompanion !== undefined
  if (release ? state.westCompanion !== player.id : !state.players.some((p) => p.id !== player.id && besideWalker(p, jo))) return
  if (westHandsFree(state, player)) return release ? 'west-release' : 'west-hold'
}

// Every leg climbs west. Hold each intermediate pin close enough to
// round the trees, then drop it as soon as the player passes its x.
const pinReachM = 0.5
function approach(west: WestWalk, goal: Point, player?: Player) {
  if (!player) return goal
  const [first, second] = westBends.map(({ spots }, i) => spots[west.strips[i] ?? 0])
  const pins = [westPine, first, midTrail, second]
  const uphill = player.x > goal.x
  if (!uphill) pins.reverse()
  return pins.find((pin) => (uphill ? player.x > pin.x && pin.x > goal.x : player.x < pin.x && pin.x < goal.x)
    && distance(player, pin) > pinReachM) ?? goal
}

function markingTarget(west: WestWalk, bend: number, player?: Player) {
  const { spots } = westBends[bend]
  const near = player && spots.find((spot) => distance(spot, player) <= westReachM)
  return near ?? approach(west, spots[0], player)
}

export function westTarget(state: Snapshot, player?: Player): Point | undefined {
  const west = state.greenLife?.west
  if (!west) return state.greenLife?.verge?.branch === undefined ? headwaters.branch : headwaters.grate
  if (!west.kit) return westKit
  const missing = west.strips.indexOf(null)
  if (missing >= 0) return markingTarget(west, missing, player)
  const jo = westVisitor(state)
  if (jo && west.outing?.guiding) {
    if (player && jo.scout && jo.bend !== undefined) {
      if (jo.waiting) return state.westCompanion === player.id ? jo : approach(west, jo.scout, player)
      if (state.westSignal?.player === player.id) return jo.scout
      if (jo.relay === undefined && distance(player, jo) > earshotM) return approach(west, jo.scout, player)
    }
    const beside = player ? besideWalker(player, jo) : jo.accompanied
    return beside ? jo.next : approach(west, jo, player)
  }
  return approach(west, jo ?? (west.outcome ? westShelter : westPine), player)
}
