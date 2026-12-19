import { windfish } from './assets/geometry/windfish.ts'
import type { Input, Player, Snapshot } from './protocol.ts'
import { waterAt } from './lantern-water.ts'
import { walkingHeight } from './terrain.ts'

const descent = 1.15
const ascent = 1.85
const seabedRoom = 1.14
const maxDive = 3.22
const glideSpeed = 1.68
const raised = 0

export const maskFavor = 'tove-silver'
export const finsFavor = 'tove-return'

export function hasMask(state: Pick<Snapshot, 'residents'>) {
  return state.residents?.tove?.kept.includes(maskFavor) ?? false
}

export function finsReady(state: Pick<Snapshot, 'residents'>) {
  return state.residents.tove?.kept.includes(finsFavor) ?? false
}

// Only the shared host grants the two swimming modes. A lost input
// releases both, even if a diver closes the page while in the kelp.
export function maskAvailable(state: Pick<Snapshot, 'residents'>, carrying: boolean) {
  return !carrying && hasMask(state)
}

export function allowedSwim(state: Pick<Snapshot, 'residents'>, input: Input, carrying: boolean) {
  if (!input.mask) return input
  if (!maskAvailable(state, carrying)) return { ...input, mask: undefined }
  if (input.mask !== 'glide' && !finsReady(state)) return { ...input, mask: 'glide' as const }
  return input
}

export function divingSpeed(mask: Input['mask'], ordinary: number) {
  return mask ? glideSpeed : ordinary
}

type Swimmer = Pick<Player, 'x' | 'z' | 'swimming' | 'under'>
export function diveDepth(player: Swimmer, command: Input['mask'], dt: number) {
  if (!player.swimming || !command) return undefined
  const depth = waterAt(player) - walkingHeight(player)
  const limit = Math.max(raised, Math.min(maxDive, depth - seabedRoom))
  const previous = player.under ?? raised
  if (command === 'hold') return Math.min(limit, previous)
  return Math.min(limit, command === 'dive' ? previous + dt * descent : Math.max(raised, previous - dt * ascent))
}

export function swimmingStroke(keys: Set<string>, heading: number, mask: NonNullable<Input['mask']>): Input {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'))
  const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
  const length = Math.max(1, Math.hypot(forward, side))
  const sin = Math.sin(heading), cos = Math.cos(heading)
  return {
    x: (forward * sin + side * cos) / length,
    z: (forward * cos - side * sin) / length,
    spray: false,
    sprint: false,
    careful: false,
    aim: heading,
    mask,
  }
}

// Short sideways slips keep the two masks from looking through a head.
// Closing the lens never blocks a return to the surface or the beach.
// Keep a free way out of overlapping old positions and playtest jumps.
const shoulderRoom = 1.38
const hullGap = 1.12
const release = 1.1
const slideAlong = 0.84
const backOff = 0.21
type Spot = Pick<Player, 'x' | 'z'>
export function diveSpace(player: Player, others: readonly Player[], goal: Spot) {
  if (!player.swimming) return goal
  const { clearance, lower, swimPast } = windfish.mooring
  const safe = slipPast(player, goal, windfish.site, (player.under ?? 0) > swimPast ? lower : clearance)
  const partner = others.find((p) => p.id !== player.id && p.connected && !p.seat && p.swimming)
  if (!partner || (partner.under === undefined && player.under === undefined)) return safe
  const dy = Math.abs((partner.under ?? 0) - (player.under ?? 0))
  const gapY = dy / release
  const radius = (partner.under !== undefined && player.under !== undefined ? shoulderRoom : hullGap) * Math.sqrt(Math.max(0, 1 - gapY * gapY))
  return slipPast(player, safe, partner, radius)
}

function slipPast(player: Spot, goal: Spot, partner: Spot, radius: number) {
  const dx = player.x - partner.x, dz = player.z - partner.z
  const gap = Math.hypot(dx, dz)
  if (!gap || Math.hypot(goal.x - partner.x, goal.z - partner.z) >= Math.min(radius, gap)) return goal
  const advance = goal.x - player.x, step = goal.z - player.z
  const amount = Math.hypot(advance, step) / gap
  const side = Math.sign(dx * step - dz * advance) || 1
  const slip = side * slideAlong
  return { x: player.x + (dx * backOff - dz * slip) * amount, z: player.z + (dz * backOff + dx * slip) * amount }
}
