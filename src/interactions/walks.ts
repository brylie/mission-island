import { windBirds as wind } from '../assets/geometry/wind-birds.ts'
import { readyToTurn } from '../wind-runners.ts'
import { campArt } from '../assets/geometry/bivouac.ts'
import { wishing } from '../assets/geometry/bough-house.ts'
import { wharf, sill } from '../assets/geometry/strand-walk.ts'
import { platforms, walks } from '../assets/geometry/curiosity.ts'
import { atWalk, inCamp, walkIds, type Walk } from '../curiosity-sites.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { bloomAt, tideWindow, type WalkJournal } from '../walks.ts'
import { calendarRate } from '../weather.ts'
import { groundHeight } from '../terrain.ts'
import { distance } from '../world.ts'
import { memories, walksOf, wantsWalkReply } from '../worlds/starter/walk-stories.ts'
import { starterResidents } from '../worlds/starter/residents.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './definition.ts'

export const walkActions = {
  'ask-walk': 'explicit',
  'visit-walk': 'default',
  'tie-wish': 'default',
  'turn-wheel': 'default',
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

// A broad spot lets two people gather around the find. Aim at the object
// itself so looking at the book beside a bed never selects a rest vote.
const [x, y, z, drop] = wishing.strings.find((line) => line[4] === 'watch')!
const watch = [x, y - drop - wishing.hoop, z] as const
const [sx, sy, sz] = platforms.house.swing
const seat = [sx, sy - platforms.house.swingLength, sz] as const
const aimPoints = { tree: watch, camp: campArt.book, house: seat, landing: wharf.tag }

function aim(id: Walk) {
  if (id === 'arch') return { ...atWalk(id, platforms.tide.pool), y: sill.starHeight }
  if (id === 'tree' || id === 'camp' || id === 'house' || id === 'landing') {
    const [u, h, v] = aimPoints[id]
    const ground = id === 'tree' ? groundHeight(walks.tree) : platforms[id].level
    return { ...atWalk(id, [u, v]), y: ground + h }
  }
  return aimedAt(atWalk(id), walks[id].height)
}

function wheels(player: Player, state: Snapshot, notes: WalkJournal): InteractionOption<WalkAction>[] {
  const options: InteractionOption<WalkAction>[] = []
  const height = groundHeight(walks.birds)
  for (const [subject, hand] of wind.hands.entries()) {
    const at = { ...atWalk('birds', [hand.x, 0]), y: height + hand.y }
    const wheel = notes.wheels?.[subject]
    if (distance(player, at) > wind.reach || !readyToTurn(wheel, state.islandTime, calendarRate(state.dayMinutes))) continue
    const label = (wheel ? 'Spin the ' : 'Untangle the ') + hand.name.toLowerCase()
    options.push({ action: 'turn-wheel', key: 'E', subject, name: hand.name, at, radius: wind.choose, label })
  }
  return options.sort((a, b) => distance(a.at!, player) - distance(b.at!, player))
}

// Targets are checked again by the host. A visitor never needs a story,
// a particular tide or a second player to make the first entry.
export function walkInteractions(state: Snapshot, player: Player): InteractionOption<WalkAction>[] {
  if (!player.grounded || player.truckSurface || player.onBed || player.casting) return []
  const notes = state.journal.walks
  for (const [subject, id] of walkIds.entries()) {
    if (!closeEnough(player, id)) continue
    const site = walks[id]
    const target = { key: 'E', name: site.name, subject, at: aim(id), radius: gaze }
    if (!notes?.visited.includes(id)) return [{ ...target, action: 'visit-walk', label: memories[id].find }]
    if (id === 'birds') return wheels(player, state, notes)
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
    if (!wantsWalkReply(walksOf(starterResidents[subject].id, notes), notes)) continue
    questions.push({ action: 'ask-walk', key: 'E', subject, label: 'Ask about a favourite walk', name })
  }
  return questions
}
