import { blockedByOrgan, cartHandle, footboardStep, playingAt } from '../src/goldfinch.ts'
import { goldfinch as g } from '../src/assets/geometry/goldfinch.ts'
import { chargePower } from '../src/charged-actions.ts'
import { canSpray, inSkiff } from '../src/actions.ts'
import { extinguisherCharge } from '../src/wildfire.ts'
import { heldItem } from '../src/interactions/cargo.ts'
import { lookoutSprayReach } from '../src/jobs.ts'
import type { Item, Snapshot } from '../src/protocol.ts'
import type { TruckPose } from '../src/truck-pose.ts'
import { distance, jumpSpeed, lookout, type Point } from '../src/world.ts'
import { stopPrimary, stopped, type CrewMember } from './crew.ts'
import { looseCargoTop } from './items.ts'
import { yardSolids } from '../src/yard-space.ts'
import { gateBlockers, solidTop } from '../src/gate-repair.ts'
import { learnerSolids } from '../src/learner-vehicles.ts'
import { ferrySolids } from '../src/ferry-repair.ts'
import { barrowWalk } from '../src/barrow-gait.ts'
import { barrowTop } from '../src/barrow.ts'
import { canPushBarrow } from './barrow-motion.ts'
import { surfaceAlongside } from './skiff.ts'
import { allowedSwim, diveSpace } from '../src/diving.ts'
import { stepPlayer, type WalkLimit } from '../src/simulation/movement.ts'
import { streamsInFlood, wadesIntoFlood } from '../src/stream-flow.ts'
import { millisecondsPerSecond } from './host-time.ts'

const fireExtinguishSeconds = 5
// A crewmate turned back by a flooded stream hears why at most this often.
const floodNoticeMs = 5000
// A full extinguisher sprays for this long before it needs a refill at a fire station.
const extinguisherSpraySeconds = 16

interface SprayTargets {
  completeFire: () => void
  wildfire: (player: Snapshot['players'][number], tickSeconds: number) => boolean
}

export function prepareCrewMotion(member: CrewMember, active: boolean, now: number) {
  const { player } = member
  player.reaching = false
  player.rightHandRaised = active && !!player.seat && !inSkiff(player.seat) && member.input.raiseRightHand === true
  player.throwing = now < member.throwUntil
  if (!active) stopPrimary(member)
  if (player.charge && member.primary) {
    player.charge.power = chargePower(player.charge.kind, (now - member.primary.since) / millisecondsPerSecond)
  }
}

export function jump(member: CrewMember) {
  const { player } = member
  if (player.seat || !player.grounded || player.swimming) return
  player.sleeping = false
  if (member.primary?.kind === 'cast') stopPrimary(member)
  player.casting = null
  player.grounded = false
  player.onBed = false
  player.truckSurface = undefined
  member.verticalSpeed = jumpSpeed
}

// How a crewmate's steps are limited: a barrow's pace and reach, and, while a stream is in flood,
// no wading into it, though anyone caught in one may wade back to the nearer bank. `turnedBack` says whether the
// flood stopped a step.
function walkLimit(state: Snapshot, { player }: CrewMember, pushing: boolean) {
  const grip = state.handcart?.grips.indexOf(player.id) ?? -1
  const nearby = (distance(g.hollow, player) < g.whisper || distance(g.market, player) < g.whisper) && playingAt(state)
  const cord = grip >= 0 && cartHandle(state.greenLife!.song!, grip)
  const flood = streamsInFlood(state.islandTime)
  let stopped = false
  // Slide along the arc of a taut rope. Rejecting X and Z separately
  // used to jam the walker at an angle when steering around a root.
  function constrain(target: Point) {
    if (player.swimming) return diveSpace(player, state.players, target)
    if (!cord) return nearby === g.market ? footboardStep(player, target) : target
    const radius = distance(cord, target)
    if (radius <= g.tether) return target
    const scale = Math.min(1, Math.max(g.tether, distance(cord, player)) / radius)
    return { x: cord.x + (target.x - cord.x) * scale, z: cord.z + (target.z - cord.z) * scale }
  }
  const wading = (pose: Point) => {
    const deep = flood && wadesIntoFlood(player, pose, state.islandTime)
    stopped ||= deep
    if (nearby && blockedByOrgan(nearby, player, pose)) return false
    return !deep
  }
  const { progress } = state.farmWork
  const limit: WalkLimit | undefined = pushing
    ? { pace: progress.load ? barrowWalk.loadedSpeed : barrowWalk.emptySpeed, allows: (pose) => canPushBarrow(state, player, pose) && wading(pose) }
    : cord ? { pace: g.walking, constrain, allows: wading } : flood || nearby || player.swimming ? { constrain, allows: wading } : undefined
  return { limit, turnedBack: () => stopped }
}

export function walkCrew(
  state: Snapshot,
  member: CrewMember,
  before: TruckPose,
  connected: boolean,
  now: number,
  tickSeconds: number,
  spray: SprayTargets,
  explore: (player: Snapshot['players'][number]) => void,
) {
  const { player, input } = member
  const { truck } = state
  const item = heldItem(state, player)
  const solids = [...gateBlockers(state), ...ferrySolids(state), ...yardSolids(state), ...learnerSolids(state.vehicles)]
  const { barrow } = state.farmWork
  const pushing = barrow?.handler === player.id
  const walkingInput = pushing || state.handcart?.grips.includes(player.id) ? { ...input, sprint: false } : input
  const extraSurface = (point: Point, margin: number) =>
    Math.max(looseCargoTop(state.items, point, margin), solidTop(solids, point, margin), barrow && !pushing ? barrowTop(barrow, point, margin) : -Infinity)
  const { limit, turnedBack } = walkLimit(state, member, pushing)
  stepPlayer(member, before, truck, connected ? allowedSwim(state, walkingInput, Boolean(item)) : stopped, Boolean(item), tickSeconds, extraSurface, limit)
  surfaceAlongside(player, state.skiff, state.players)
  if (turnedBack() && now >= (member.floodNoticeAt ?? 0)) {
    member.floodNoticeAt = now + floodNoticeMs
    member.notify?.({ type: 'stream-flood' })
  }
  if (!connected) return
  explore(player)
  if (player.charge && input.aim !== undefined && !input.x && !input.z) player.heading = input.aim
  player.reaching = !item && (member.primary?.kind === 'reach' || now < member.reachUntil)
  player.rightHandRaised = !pushing && input.raiseRightHand === true && !player.swimming && !player.sleeping
    && item?.kind !== 'crate' && !player.throwing
  sprayExtinguisher(state, member, item, tickSeconds, spray)
}

function sprayExtinguisher(
  state: Snapshot,
  member: CrewMember,
  item: Item | undefined,
  tickSeconds: number,
  targets: SprayTargets,
) {
  const { player, input, primary } = member
  if (!item || !canSpray(player, item)) return
  if (!input.spray && !(primary?.kind === 'spray' && primary.itemId === item.id)) return
  item.spraying = true
  // Contents drain only while the spray reaches a fire, so a practice burst costs nothing.
  const drain = () => {
    item.charge = Math.max(0, extinguisherCharge(item) - tickSeconds / extinguisherSpraySeconds)
  }
  if (state.mission === 'fire' && distance(player, lookout) < lookoutSprayReach) {
    drain()
    player.heading = Math.atan2(lookout.x - player.x, lookout.z - player.z)
    state.fire = Math.max(0, state.fire - tickSeconds / fireExtinguishSeconds)
    if (state.fire === 0) targets.completeFire()
    return
  }
  if (targets.wildfire(player, tickSeconds)) drain()
}
