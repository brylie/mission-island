import { finsReady } from './diving.ts'
import type { Exchange } from './letter-exchange.ts'
import type { Snapshot } from './protocol.ts'
import type { WindDrum, Windfish } from './windfish.ts'

function sailor(end: WindDrum) {
  return end.name || 'Crew ' + ((end.by ?? 0) + 1)
}

function remembered(tale: Windfish) {
  const [blue, gold] = tale.ends
  const tug = gold.boat ? 'from the skiff' : 'on the surface'
  if (tale.shared && blue.by === gold.by) return `“You both pulled together! And then ${sailor(blue)} took the last turn on each drum. Did you hear that bell?”`
  if (blue.by === gold.by) return `“${sailor(blue)} got both lines! ${gold.boat ? 'You used the skiff, just like us.' : 'I never managed it without the skiff.'}”`
  if (tale.shared) return `“${sailor(blue)} in the kelp and ${sailor(gold)} ${gold.boat ? 'in the skiff' : 'up in the waves'}! Did you hear it ring?”`
  return `“${sailor(blue)} found the blue loop. ${sailor(gold)} hauled the gold one ${tug}. You took turns, just like we used to.”`
}

export function windfishStory(state: Snapshot): Exchange[] {
  if (!finsReady(state)) return []
  const tale = state.greenLife?.windfish
  if (tale?.up !== undefined) return [
    { line: remembered(tale), question: 'Did you make the fish?' },
    { line: '“I painted all those scales, one by one. You can see where I sneezed.”', question: 'And the fins?' },
    { line: '“Bits of our old sail. The school’s lent your skiff a new one. Paddle with Shift. Follow the tail for a good wind!”' },
  ]
  if (tale?.ends[0].paid === 1) return [{ line: '“The blue one’s out? Take the little gold float for a swim. Or pull it with the skiff.”' }]
  if (tale?.ends[1].paid === 1) return [{ line: '“That’ll be the blue loop still caught. In your mask, hold Shift to follow the post down.”' }]
  return [
    { line: '“In your mask, hold Shift to dive or Space to rise. There’s a fish out past the kelp I used to see from my window.”', question: 'All the way from here?' },
    { line: '“From the school roof! It flew. Now there’s just a strip of red cloth on a float, a little left of the middle umbrella.”', question: 'Where did it go?' },
    { line: '“Follow the post down. There was a blue loop below and a gold one up top. We pulled them apart, swimming backwards. Once we used the skiff.”' },
  ]
}
