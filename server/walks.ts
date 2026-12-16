import { walkIds } from '../src/curiosity-sites.ts'
import { revealAt, type WalkAction } from '../src/interactions/walks.ts'
import type { Snapshot } from '../src/protocol.ts'
import { bothTurning } from '../src/wind-runners.ts'
import type { WalkJournal } from '../src/walks.ts'
import { starterResidents } from '../src/worlds/starter/residents.ts'
import { schoolBoat, walksOf } from '../src/worlds/starter/walk-stories.ts'
import type { InteractionHandlers } from './interactions.ts'

// createInteractions has matched the action and subject to the live options.
// Use stable names, never the transient option index, in the shared book.
export function walkHandlers(state: Snapshot, checkpoint?: () => void): InteractionHandlers<WalkAction> {
  const page = (): WalkJournal => state.journal.walks ??= { heard: [], visited: [], ribbons: [] }
  return {
    'ask-walk': (_, subject) => {
      const book = page()
      const keys = walksOf(starterResidents[subject].id, book)
      for (const id of keys) {
        if (!book.heard.includes(id)) book.heard.push(id)
        if (book.visited.includes(id) && !book.replies?.includes(id)) (book.replies ??= []).push(id)
      }
      if (keys.includes('landing') && schoolBoat(book)) book.schoolBoat = true
      if (keys.includes('birds') && bothTurning(book)) book.windStory = true
      checkpoint?.()
    },
    'visit-walk': (member, subject) => {
      const id = walkIds[subject], book = page()
      const first = !book.visited.includes(id)
      if (first) book.visited.push(id)
      if (id === 'house') book.swingAt = state.islandTime
      if (id === 'survey') member.notify?.({ type: 'survey-sight' })
      if (id === 'arch' && revealAt(id, state)) book.star = true
      if (id === 'garden' && revealAt(id, state)) book.bloom = true
      if (first || id === 'arch' || id === 'garden') {
        member.notify?.({ type: 'walk-found', id })
        checkpoint?.()
      }
    },
    'turn-wheel': ({ player }, subject) => {
      const pair = page().wheels ??= [null, null]
      const now = state.islandTime
      const prior = pair[subject]
      if (prior) prior.spinAt = now
      else {
        pair[subject] = { by: player.id, freeAt: now, spinAt: now }
        checkpoint?.()
      }
    },
    'tie-wish': ({ player }) => {
      page().ribbons.push(player.id)
      checkpoint?.()
    },
  }
}
