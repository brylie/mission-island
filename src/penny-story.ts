import { postDay } from './island-post.ts'
import { hasReply, type PennyPost } from './penny-post.ts'
import type { Snapshot } from './protocol.ts'
import type { FavorGuide } from './residents/definition.ts'
import { carriedMaterial } from './materials-work.ts'

// A logbook signature belongs to that outing. A crew seat can change hands.
const actor = (slot: number, signature?: string) => signature || 'Crew ' + (slot + 1)
const method = (story: PennyPost) => story.repair?.kind === 'sail' ? 'patched the torn sail' : 'cut a keel from fallen wood'
const creek = 'Head east from the depot. Slow for a sharp left onto Fire Road. Pass the Cairn fork. Turn left on West Track and follow the creek uphill at Alder Ford.'
const yard = 'Take Harbor Road east. Kit’s at Ferry Green from midmorning to 17:00. Try the blue loft on Cottage Row around 07:30.'
const harbour = 'The little fishing dock is south of your cottages, past the depot. Mara goes home at 18:00.'

function report(story: PennyPost) {
  const first = story.first
  if (!first || !story.repair) return ''
  const maker = actor(story.repair.by, story.repair.maker)
  const skipper = actor(first.launched, first.launcher)
  const catcher = actor(first.met, first.receiver)
  const same = first.launched === story.repair.by && maker === skipper
  const opening = maker + ' ' + method(story) + (same ? ' and ' : '. ' + skipper + ' ')
  const who = first.launched === first.met && skipper === catcher ? ' and ' : '. ' + catcher + ' '
  const passage = 'sent Penny off' + who + (first.afloat ? 'caught her under way.' : 'found her by the dock.')
  if (first.helper !== undefined && first.helper !== first.met) return opening + passage + ' ' + actor(first.helper, first.swimmer) + ' made waves!'
  return opening + passage
}

export function pennyGuide(state: Snapshot): FavorGuide | undefined {
  const story = state.greenLife?.penny
  const book = state.greenLife?.post
  if (!story || book?.stamped) return
  const title = 'Penny Post'
  if (story.print !== undefined) {
    if (book?.active) return
    const tomorrow = book?.completedDay === postDay(state)
    return {
      title,
      detail: 'Find Kit’s print above each cottage chest. There’s another drawing on a ferry ticket.',
      next: tomorrow ? 'After dawn try the brass pocket on the clock hall.' : 'Try the brass pocket on the right of the clock hall door.',
    }
  }
  if (story.reply !== undefined) return {
    title,
    detail: hasReply(story, state.islandTime) ? 'Kit has had a night to work on a surprise.' : 'Mara sent a reply. Give Kit a night at the workbench.',
    next: hasReply(story, state.islandTime) ? yard : 'See Kit after dawn. ' + yard,
  }
  if (story.first) return { title, detail: report(story), next: 'Show Mara what was inside. ' + harbour }
  if (state.mailboat) return {
    title,
    detail: 'Who can catch the blue hull? Swim close and press E. Your wake can push it sideways.',
    next: 'Take your time. Penny will wait just east of the swimming dock.',
  }
  if (story.repair) return {
    title,
    detail: actor(story.repair.by, story.repair.maker) + ' ' + method(story) + '.',
    next: 'Launch beside the little flags below the high footbridge. Try opposite banks for a different drift.',
  }
  if (story.found !== undefined) return {
    title,
    detail: 'Two boat stands below the high footbridge, at the head of Lantern Water. Choose your repair.',
    next: 'West bank for timber from the fallen bough west of the ford. East bank for the spare sailcloth from Kit. ' + (story.loan === undefined ? yard : 'You already have the cloth.'),
  }
  return {
    title,
    detail: story.loan === undefined ? 'Mara’s blue toy boat is missing. A fallen bough near the ford could mend it. Or ask Kit for a sail. ' + yard : 'Kit lent you a spare sail. Check the metal grate beside the swimming dock for a blue hull.',
    next: creek,
  }
}

export function dockLetter(state: Snapshot): string[] {
  const story = state.greenLife?.penny
  if (!story) return []
  if (story.first) {
    const memory = report(story)
    return [memory, story.print !== undefined
      ? '“Kit wanted to build a real ferry with me. Imagine it! That little letter made it all the way home.”'
      : '“Kit was going to ask me! We were going to build a ferry. Tell Kit I’m still coming. There’ll be a surprise after dawn.”']
  }
  if (story.repair) return [actor(story.repair.by, story.repair.maker) + ' ' + method(story) + '.', '“Oh, do let her carry one last letter. The inlet by the bridge will send her right down to the dock.”']
  if (story.found !== undefined) return ['“You found Penny! Take her to the two stands at the head of the pool.”', '“Let her carry one more letter.”']
  return ['“Kit and I used to post letters across Lantern Water by toy boat. A storm took our little blue Penny.”', '“Look by the swimming dock, upstream from Alder ford. Kit has spare sailcloth on Ferry Green. Fallen wood could work too.”']
}

export function yardLetter(state: Snapshot): string[] {
  const story = state.greenLife?.penny
  if (story?.loan === undefined) return []
  if (story.print !== undefined) return [report(story), '“I carved your voyage into a printing block. Look over your tool chests! Try the brass stamp on a letter at the clock hall.”']
  if (story.reply !== undefined) return ['“She remembered! Give me a night. I’ve got just the wood for a printing block.”']
  if (story.first) return ['“Mara’s never seen that letter. Would you take it to the fishing dock?”']
  if (story.repair) return ['“So ' + actor(story.repair.by, story.repair.maker) + ' ' + method(story) + '! Which bank will you try first?”']
  return ['“Take this scrap of sail. For that blue boat. I wrote Mara a letter once and never sent it.”', '“Try the grate by the swimming dock. My stand is on the east bank below the footbridge. The other one takes wood.”']
}

export function pennyHint(state: Snapshot) {
  const story = state.greenLife?.penny
  if (story?.found === undefined) return 'Try Kit on Ferry Green for cloth, or bring a fallen bough. Two stands below the footbridge.'
  if (story.repair) return 'Try launching from either bank below the bridge.'
  if (story.loan !== undefined) return 'Kit’s cloth is ready on the east bank. Timber works on the west.'
  if (state.players.some((player) => player.connected && carriedMaterial(player, 'timber'))) return 'You have wood for the west bank. Or ask Kit for cloth.'
  return 'Ask Kit for cloth or look for fallen wood west of the ford.'
}
