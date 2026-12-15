import { visitingSeat } from './garden-guest.ts'
import type { Snapshot } from './protocol.ts'
import { yard } from './assets/geometry/yard.ts'
import { sails } from './sailbloom.ts'
import type { Exchange } from './letter-exchange.ts'

export function gardenTalk(state: Snapshot): Exchange[] {
  const garden = state.greenLife?.garden
  const gift = garden?.patch
  if (!gift) return []
  const flower = sails[gift.bloom].name.toLowerCase()
  const named = (/^[aeiou]/i.test(flower) ? 'an ' : 'a ') + flower
  const colour = yard.colours[gift.colour].label.toLowerCase()
  if (garden.visit?.bloom !== undefined && visitingSeat(state)) return [
    { line: '“' + named[0].toUpperCase() + named.slice(1) + '! Look at that little fold. Sit with me a minute.”', question: 'What’s in your pocket?' },
    { line: '“Odds and ends of thread. Hold still. Let’s put that flower somewhere you can sit on it.”' },
  ]
  return [
    { line: '“I borrowed your ' + colour + ' seat one evening. Have you spotted what I left there?”', question: 'Where should we look?' },
    { line: '“Right in the middle of the cushion. I stitched ' + named + '. It’s the first thing I’ve sewn in ages that wasn’t a patch.”' },
  ]
}
