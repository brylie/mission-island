import { inSkiff } from '../src/actions.ts'
import { heldItem } from '../src/interactions/cargo.ts'
import type { ChargeKind } from '../src/charged-actions.ts'
import { cleanCrewName, readAppearance } from '../src/crew-appearance.ts'
import type { Input, Player, ServerMessage, Snapshot } from '../src/protocol.ts'
import { groundHeight, withinSkiffBoundary } from '../src/terrain.ts'
import { spawns } from '../src/world.ts'
import type { createCargoPhysics } from '../src/simulation/cargo.ts'
import { recoverSceneryOverlap } from '../src/simulation/movement.ts'
import { yardSolids } from '../src/yard-space.ts'
import { gateBlockers, solidTop } from '../src/gate-repair.ts'
import { learnerSolids } from '../src/learner-vehicles.ts'
import { ferrySolids } from '../src/ferry-repair.ts'
import type { IslandSave } from './save.ts'
import { restingHeight, settleTool } from './items.ts'

const disconnectedSkiffReservationMs = 120_000
const disconnectedCrewReservationMs = 12_000

export const stopped: Input = { x: 0, z: 0, spray: false, careful: false, sprint: false }

export type CrewNotice = Exclude<ServerMessage, Snapshot | { type: 'welcome' } | { type: 'full' | 'duplicate' }>
export type CrewBroadcast = (notice: CrewNotice, slot?: number) => void

export interface CrewMember {
  player: Player
  notify: ((message: CrewNotice) => void) | null
  input: Input
  lastInput: number
  nextHorn?: number
  nextSwitch?: number
  reachUntil: number
  throwUntil: number
  // When a crewmate turned back by a flooded stream may be told why again.
  floodNoticeAt?: number
  primary: { kind: ChargeKind | 'reach' | 'spray' | 'reel', since: number, itemId?: number, piece?: number } | null
  disconnectedAt: number
  verticalSpeed: number
}

export function stopPrimary(member: CrewMember) {
  member.primary = null
  member.player.charge = null
}

// Stands a crewmate at a spot as if they had just arrived on foot: out of any
// seat, off the truck bed and the water, awake, hands empty of actions, still.
export function standCrewmate(member: CrewMember, spot: { x: number, y: number, z: number, heading: number }) {
  delete member.player.beacon
  delete member.player.horn
  Object.assign(member.player, { ...spot, seat: null, sitting: undefined, tea: undefined, vehicle: undefined, grounded: true, onBed: false, truckSurface: undefined, swimming: false, under: undefined, sleeping: false, casting: null, reaching: false, rightHandRaised: false, throwing: false, rowing: false })
  stopPrimary(member)
  member.input = stopped
  member.verticalSpeed = 0
  member.reachUntil = 0
  member.throwUntil = 0
}

export function stowTool(member: CrewMember) {
  member.player.equipped = null
  member.player.casting = null
}

function restingPlayer(player: Player) {
  return {
    ...player,
    name: cleanCrewName(player.name),
    discoveries: player.discoveries ?? [],
    connected: false,
    beacon: undefined,
    horn: undefined,
    casting: null,
    charge: null,
    reaching: false,
    rightHandRaised: false,
    throwing: false,
    sleeping: false,
    sitting: undefined,
    tea: undefined,
    swimming: player.swimming ?? false,
    under: undefined,
    rowing: false,
  }
}

export function createCrewRoster(
  state: Pick<Snapshot, 'items' | 'players' | 'gate' | 'gateRepair' | 'ferryRepair' | 'greenLife' | 'vehicles'>,
  savedCrew: IslandSave['crew'],
  clock: () => number,
  physics: Pick<ReturnType<typeof createCargoPhysics>, 'release'>,
  checkpoint?: () => void,
  capacity = spawns.length,
) {
  const crew = new Map<string, CrewMember>()
  const profiles = new Map<string, Player>()

  function crewMember(player: Player): CrewMember {
    return {
      player,
      notify: null,
      input: stopped,
      lastInput: 0,
      reachUntil: 0,
      throwUntil: 0,
      primary: null,
      disconnectedAt: clock(),
      verticalSpeed: 0,
    }
  }

  function clearArrival(player: Player) {
    const solids = [...gateBlockers(state), ...ferrySolids(state), ...yardSolids(state), ...learnerSolids(state.vehicles)]
    recoverSceneryOverlap(player, (point, padding) => solidTop(solids, point, padding))
  }

  for (const { token, player, reserved } of savedCrew) {
    const restored = restingPlayer(structuredClone(player))
    if (restored.appearance !== undefined) restored.appearance = readAppearance(restored.appearance)
    // Inside the boundary the normal movement step handles changed depth,
    // including resuming as a swimmer.
    if (!restored.seat && !restored.onBed && !restored.truckSurface && !withinSkiffBoundary(restored)) {
      const spawn = spawns[restored.id]
      Object.assign(restored, spawn, { y: groundHeight(spawn), grounded: true, swimming: false })
    }
    clearArrival(restored)
    profiles.set(token, restored)
    if (reserved) {
      crew.set(token, crewMember(restored))
      state.players.push(restored)
    }
  }

  function join(token: string, notify: (message: CrewNotice) => void) {
    const existing = crew.get(token)
    if (existing?.player.connected) return 'duplicate'
    if (!existing && crew.size >= capacity) return 'full'
    const profile = profiles.get(token)
    const open = spawns.flatMap((_, index) => state.players.some((player) => player.id === index) ? [] : [index])
    const id = profile && open.includes(profile.id) ? profile.id : open[0]
    const member = existing ?? crewMember(profile
      ? { ...profile, id, appearanceBase: profile.appearanceBase ?? profile.id }
      : {
          ...spawns[id],
          id,
          heading: 0,
          y: groundHeight(spawns[id]),
          grounded: true,
          name: '',
          discoveries: [],
          onBed: false,
          reaching: false,
          rightHandRaised: false,
          connected: true,
          sleeping: false,
          swimming: false,
          seat: null,
          rowing: false,
          inventory: [],
          equipped: null,
          goods: { fish: 0, carrots: 0 },
          seeds: 0,
          charge: null,
          casting: null,
          throwing: false,
          ownsAngler: false,
        })
    // After the reservation expires the lawn can change under a saved profile.
    if (!existing && profile) clearArrival(member.player)
    if (!existing) state.players.push(member.player)
    crew.set(token, member)
    profiles.set(token, member.player)
    member.notify = notify
    member.player.connected = true
    if (!existing) checkpoint?.()
    return member
  }

  function expireCrew(now: number) {
    for (const [token, member] of crew) {
      const reserveFor = inSkiff(member.player.seat) ? disconnectedSkiffReservationMs : disconnectedCrewReservationMs
      if (member.player.connected || now - member.disconnectedAt < reserveFor) continue
      const item = heldItem(state, member.player)
      if (item) {
        item.holder = null
        if (item.kind === 'crate') physics.release(item, item)
        else {
          item.y = restingHeight(item)
          settleTool(state, item, member.player)
        }
      }
      member.player.seat = null
      member.player.vehicle = undefined
      member.player.onBed = false
      member.player.truckSurface = undefined
      state.players = state.players.filter((player) => player !== member.player)
      crew.delete(token)
    }
  }

  function savedProfiles(): IslandSave['crew'] {
    return Array.from(profiles, ([token, player]) => ({
      token,
      player: structuredClone(restingPlayer(player)),
      reserved: crew.has(token),
    }))
  }

  function notifyAll(message: CrewNotice) {
    for (const member of crew.values()) member.notify?.(message)
  }

  return { join, expireCrew, savedProfiles, notifyAll, profile: (token: string) => profiles.get(token), profiles: () => profiles.values(), members: () => [...crew.values()] }
}

export function disconnect(member: CrewMember, now: number) {
  member.notify = null
  member.input = stopped
  stopPrimary(member)
  member.player.casting = null
  member.reachUntil = 0
  delete member.player.beacon
  delete member.player.horn
  member.player.connected = false
  member.player.sitting = undefined
  member.player.sleeping = false
  member.disconnectedAt = now
}
