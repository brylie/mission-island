import { windfish as w } from '../src/assets/geometry/windfish.ts'
import { cleanCrewName } from '../src/crew-appearance.ts'
import { firstGreen } from '../src/green-life.ts'
import { distance } from '../src/world.ts'
import { bareFish, bridles, fairlead, layOut, towPoint, windlass, type Windfish, type Bridle, type Grip, type FishAction, type WindDrum } from '../src/windfish.ts'
import { finsReady } from '../src/diving.ts'
import { tove, taleOfFlight } from '../src/worlds/starter/residents/tove.ts'
import type { Snapshot } from '../src/protocol.ts'
import type { CrewMember } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'
import type { createResidents } from './residents.ts'

function validDrum(part: WindDrum) {
  if (!part || typeof part.paid !== 'number' || !(part.paid >= 0 && part.paid <= 1)) return false
  if (part.paid === 0) return part.by === undefined && part.name === undefined && part.boat === undefined
  return (part.by === 0 || part.by === 1) && (part.boat === undefined || typeof part.boat === 'boolean')
    && (part.name === undefined || (typeof part.name === 'string' && part.name !== '' && part.name === cleanCrewName(part.name)))
}

export function validWindfish(raw: unknown, now: number) {
  if (raw === undefined) return true
  if (!raw || typeof raw !== 'object') return false
  const { ends, shared, up, told } = raw as Windfish
  if (!Array.isArray(ends) || ends.length !== bridles.length || !ends.every(validDrum) || ends[0].boat) return false
  if (shared !== undefined && (shared !== true || ends.some((p) => p.paid === 0))) return false
  if (up === undefined) return told === undefined && ends.some((p) => p.paid < 1)
  if (typeof up !== 'number' || !(up >= 0 && up <= now) || ends.some((p) => p.paid !== 1)) return false
  return told === undefined || (typeof told === 'number' && told >= up && told <= now)
}

export function toldTove(records: Snapshot['residents'], tale?: Windfish) {
  const kept = records.tove?.kept ?? []
  return (tale?.told !== undefined) === kept.includes(taleOfFlight.id) && (!tale || finsReady({ residents: records }))
}

function pull(state: Snapshot, grip: Grip, side: Bridle, dt: number) {
  const player = state.players.find((p) => p.id === grip.by)
  if (!player || windlass(player) !== grip.from) return
  const step = layOut(grip, fairlead(side), towPoint(state, player), dt)
  return { player, step }
}

export function createWindfish(state: Snapshot, keep: ReturnType<typeof createResidents>['keep'], checkpoint?: () => void) {
  const life = state.greenLife ??= firstGreen()
  const interactions: InteractionHandlers<FishAction> = {
    'take-fish-line'({ player }, index) {
      const mode = windlass(player)
      if (!mode) return
      const side = index as Bridle
      const lines = state.sheets ??= [null, null]
      lines[side] = { by: player.id, from: mode, start: distance(towPoint(state, player), fairlead(side)), travel: 0 }
      life.windfish ??= bareFish()
    },
    'slip-fish-line'({ player }, index) {
      if (state.sheets?.[index]?.by === player.id) state.sheets[index] = null
    },
  }

  function tick(dt: number) {
    const lines = state.sheets
    const story = life.windfish
    if (!lines || !story || story.up !== undefined) return
    const work = bridles.map((i) => lines[i] && pull(state, lines[i], i, dt))
    const both = work.every((haul, i) => haul && (lines[i]?.travel ?? 0) > w.haul.grip)
    if (both) story.shared = true
    let changed = false
    for (const side of bridles) {
      const hand = work[side]
      if (!hand) {
        lines[side] = null
        continue
      }
      if (!hand.step) continue
      const spool = story.ends[side]
      const effort = hand.step * (both ? w.haul.help : 1)
      spool.paid = Math.min(1, spool.paid + effort / (side === 0 ? w.haul.blue : w.haul.gold))
      spool.by = hand.player.id
      spool.name = hand.player.name || undefined
      spool.boat = Boolean(hand.player.seat)
      if (spool.paid === 1) {
        changed = true
        lines[side] = null
      }
    }
    if (!lines.some(Boolean)) delete state.sheets
    if (story.ends.every((p) => p.paid === 1)) story.up = state.islandTime
    if (changed) checkpoint?.()
  }

  function librarian(member: CrewMember) {
    const tale = life.windfish
    if (tale?.up === undefined || tale.told !== undefined) return
    tale.told = state.islandTime
    keep(tove, taleOfFlight, member.player.id)
  }
  return { tick, interactions, librarian }
}
