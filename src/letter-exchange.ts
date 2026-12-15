import type { Snapshot } from './protocol.ts'
import { dockLetter, yardLetter } from './penny-story.ts'

export interface Exchange {
  line: string
  question?: string
}

// Short exchanges can be heard again, even if a friend already had
// the conversation. Only the things the crew do change the shared story.
export function letterExchange(id: string, state: Snapshot): Exchange[] {
  const post = state.greenLife?.penny
  if (!post) return []
  if (id === 'mara') {
    const [opening, lead] = dockLetter(state)
    if (post.first) return [
      { line: '“' + (post.repair?.kind === 'wood' ? 'My Penny! I thought that old branch was only good for sitting on. ' : 'I know that patch! Kit cut it from my old scarf. ') + opening + '”', question: 'What did the letter say?' },
      { line: lead, question: 'What about your ferry?' },
      { line: state.ferryRepair.restoredAt !== undefined
        ? '“You can walk out on the deck now. Kit and I used to measure a ship in footsteps.”'
        : '“The old landing still needs hands. Look for the striped gate down the road from the depot.”' },
    ]
    if (post.found !== undefined) return [
      { line: opening, question: post.repair ? 'Will she sail?' : 'What did you send?' },
      { line: post.repair ? lead : '“My drawings of sea monsters. Kit sent back songs. The sillier the better.”', question: post.repair ? undefined : 'Where can we mend her?' },
      ...post.repair ? [] : [{ line: '“Try the little stands by the high footbridge. One is for wood, the other for sailcloth.”' }],
    ]
    return [
      { line: opening, question: 'Why send letters by boat?' },
      { line: '“I’d send Kit a drawing of a sea monster. Back came a song about it. One had seventeen knees.”', question: 'Where should we look?' },
      { line: lead, question: 'How do we get there?' },
      { line: '“Turn sharply left onto the fire road. Pass the Cairn fork, then take West track on your left. When the road meets the creek, follow the water uphill.”' },
    ]
  }
  if (id !== 'kit' || post.loan === undefined) return []
  const [line, reply] = yardLetter(state)
  if (state.greenLife?.post?.stamped) return ticket(state.greenLife.verse === undefined)
  if (post.print !== undefined) return [
    { line: post.repair?.kind === 'wood'
      ? '“I drew that tiny wooden keel six times. The first five looked like bananas.”'
      : '“I could draw that little patch with my eyes shut. It used to be the corner of Mara’s scarf.”', question: 'What did you make?' },
    { line: reply },
  ]
  if (post.first || post.repair || post.reply !== undefined) return [{ line }]
  return [
    { line, question: 'Why didn’t you send it?' },
    { line: '“A gust tore the sail. Then we grew up. I still wonder what she’d have said.”', question: 'Where can we try this sail?' },
    { line: reply },
  ]
}

function ticket(missing: boolean): Exchange[] {
  return [
    { line: '“Mum drew her favourite place on the back of a ticket. It’s a long way from any road.”', question: 'Where did she go?' },
    { line: missing
      ? '“West from the last ford. She’d cross the deer meadow when the grass was still wet.”'
      : '“You found her stone! She’d sing those notes when our boat came back.”' },
  ]
}
