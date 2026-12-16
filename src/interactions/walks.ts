import { platforms, walks } from '../assets/geometry/curiosity.ts'
import { atWalk, inCamp, walkIds, type Walk } from '../curiosity-sites.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { bloomAt, tideWindow, type WalkJournal } from '../walks.ts'
import { calendarRate } from '../weather.ts'
import { distance } from '../world.ts'
import { memories, walksOf } from '../worlds/starter/walk-stories.ts'
import { starterResidents } from '../worlds/starter/residents.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './definition.ts'

export const walkActions = {
  'ask-walk': 'explicit',
  'visit-walk': 'default',
  'tie-wish': 'default',
} as const satisfies InteractionPolicies
export type WalkAction = keyof typeof walkActions

const heightTolerance = 0.61
const swingRest = 2.4
const fullBloom = 0.85
const gaze = 0.55
const rope = 0.68

export function revealAt(id: Walk, state: Snapshot) {
  if (id === 'arch') return tideWindow(state.islandTime).revealed
  if (id === 'garden') return bloomAt(state.weather.hour) >= fullBloom
  return false
}

function canRevisit(id: Walk, notes: WalkJournal, state: Snapshot) {
  if (id === 'house') return state.islandTime - (notes.swingAt ?? -Infinity) >= swingRest * calendarRate(state.dayMinutes)
  if (id === 'arch') return !notes.star && revealAt(id, state)
  if (id === 'garden') return !notes.bloom && revealAt(id, state)
  return id === 'survey'
}

function closeEnough(player: Player, id: Walk) {
  const spot = atWalk(id)
  if (distance(spot, player) > walks[id].reach) return false
  if (id === 'camp' && !inCamp(player)) return false
  if (id === 'survey' && distance(spot, player) > platforms.sight.tolerance) return false
  return Math.abs(player.y - aimedAt(spot, 0).y) <= heightTolerance
}

// Targets are checked again by the host. A visitor never needs a story,
// a particular tide or a second player to make the first entry.
export function walkInteractions(state: Snapshot, player: Player): InteractionOption<WalkAction>[] {
  if (!player.grounded || player.truckSurface || player.onBed || player.casting) return []
  const notes = state.journal.walks
  for (const [subject, id] of walkIds.entries()) {
    if (!closeEnough(player, id)) continue
    const site = walks[id]
    const target = { key: 'E', name: site.name, subject, at: aimedAt(atWalk(id), site.height), radius: gaze }
    if (!notes?.visited.includes(id)) return [{ ...target, action: 'visit-walk', label: memories[id].find }]
    if (id === 'tree' && !notes.ribbons.includes(player.id)) {
      return [{ ...target, action: 'tie-wish', label: 'Tie your ribbon', radius: rope }]
    }
    if (canRevisit(id, notes, state)) {
      const label = id === 'arch' ? 'Look in the shallows' : id === 'garden' ? 'Look at the open flowers' : memories[id].find
      return [{ ...target, action: 'visit-walk', label }]
    }
  }
  return []
}

// The conversation offers a separate question, even when the resident
// has a favour or a story already in progress. Never take the world reticle.
export function walkQuestions(talk: readonly InteractionOption<string>[], notes?: WalkJournal): InteractionOption<WalkAction>[] {
  const questions: InteractionOption<WalkAction>[] = []
  for (const { action, subject, name } of talk) {
    if (action !== 'talk' || subject === undefined) continue
    if (walksOf(starterResidents[subject].id).every((key) => notes?.heard.includes(key))) continue
    questions.push({ action: 'ask-walk', key: 'E', subject, label: 'Ask about a favourite walk', name })
  }
  return questions
}
