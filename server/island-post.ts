import { firstGreen } from '../src/green-life.ts'
import { nextRound, printRound, postDay, postGuide, postPay, type PostAction, type Postbook } from '../src/island-post.ts'
import type { Snapshot } from '../src/protocol.ts'
import { rounds } from '../src/worlds/starter/residents/rounds.ts'
import type { CrewBroadcast } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

export function createPost(state: Snapshot, notify: CrewBroadcast, sponsor: (slot: number, coins: number) => number, checkpoint?: () => void): InteractionHandlers<PostAction> {
  const life = state.greenLife ??= firstGreen()
  const news = (text: string) => notify({ type: 'green-news', text })
  return {
    'start-round'() {
      const id = nextRound(state)
      if (!id) return
      const book: Postbook = life.post ??= { count: 0 }
      book.active = { id, collected: [] }
      news(postGuide(state)!.next)
      checkpoint?.()
    },
    'carry-letter'({ player }) {
      const book = life.post
      const active = book?.active
      if (!book || !active) return
      if (active.collected.length < rounds[active.id].stops.length) {
        active.collected.push(player.id)
        news(postGuide(state)!.next)
      }
      else {
        book.count++
        book.last = active.id
        if (active.id === printRound.id) book.stamped = true
        book.completedDay = postDay(state)
        delete book.active
        const contribution = sponsor(player.id, postPay)
        const profit = postPay - contribution
        state.crewCoins += profit
        news(`Village post · ${contribution} for the ferry, ${profit} for the crew. Another round at dawn.`)
      }
      checkpoint?.()
    },
  }
}
