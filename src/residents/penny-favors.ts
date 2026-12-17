import { hasReply } from '../penny-post.ts'
import type { FavorCondition, FavorDefinition } from './definition.ts'

const letterPay = 5
const makerPay = 4
export function storyFavor(id: string, title: string, coins: number, detail: string, next: string, conditions?: FavorCondition[]): FavorDefinition {
  return { id, title, coins, trust: 1, kind: { custom: true }, eventOnly: true, conditions, offer: detail, reminder: next, detail, next }
}

// These are kept in conversation. There is no contract to accept and no
// displaced supper or sailcloth order if either was already in progress.
export const voyageReady: FavorCondition = {
  milestone: 'penny:launch',
  label: 'First voyage',
  test: ({ greenLife }) => Boolean(greenLife?.penny?.first),
}
export const firstPassage = storyFavor('mara-penny', 'Across the water', letterPay, 'Mara’s lost post boat carried a letter again.', 'Look in on Kit after dawn.', [voyageReady])
export const printReady: FavorCondition = {
  after: firstPassage.id,
  label: 'Wait until the dawn after Mara receives the reply.',
  test({ greenLife, islandTime }) {
    return Boolean(greenLife?.penny && hasReply(greenLife.penny, islandTime))
  },
}
export const firstPrint = storyFavor('kit-penny', 'The little shipyard', makerPay, 'Kit made a print of the crew’s voyage.', 'Try a different launch from the other bank.', [printReady])
