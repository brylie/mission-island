import { walkIds, type Walk } from '../../curiosity-sites.ts'
import type { WalkJournal } from '../../walks.ts'

// A resident remembers a particular object. A player can find it first,
// then learn the other half. Keep the two voices distinct in the journal.
export const memories = {
  tree: {
    owner: 'wren',
    title: 'The stopped watch',
    clue: 'My watch fell in the creek. I hung it in the big alder just east of Birch Flats. See if you can tell the time.',
    find: 'Inspect the scratched watch',
    found: 'A crack runs through the glass. The hands still say ten past ten. There’s room for two more wishes.',
    reply: 'Ten past ten! Kit and I missed the boat that morning. We had the whole day to ourselves.',
  },
  house: {
    owner: 'kit',
    title: 'Two initials',
    clue: 'Stay on the west bank at the upper footbridge. A little way north there’s a plank with two letters I cut in it. Wren still says mine’s backwards.',
    find: 'Give the rope swing a push',
    found: 'W + K, cut deep in a green plank. Someone has put fresh rope on the swing.',
    reply: 'Wren put that sail up in the rain. We were the only two dry people on the creek.',
  },
  landing: {
    owner: 'bram',
    title: 'A missing number',
    clue: 'We used to count the berths from the harbor. Walk west along the sand from Mara’s dock. The last number is still there.',
    find: 'Read the brass plate',
    found: 'A little brass seven above the iron ring. The posts keep going long after the planks run out.',
    reply: 'Seven was the school boat. On Fridays the skipper would wait for two kids coming down from the creek. Usually.',
  },
  stones: {
    owner: 'kit',
    title: 'A tune without a boat',
    clue: 'I tied scraps of sail in the holes in four rocks west of Cairn lookout. Watch the strips. You can see the wind take a breath.',
    find: 'Listen between the stones',
    found: 'Four strips take turns lifting in the wind. The tallest stone has the lowest voice.',
    reply: 'I tried the tune on a boat whistle. Half the harbor came out in their slippers.',
  },
  garden: {
    owner: 'ines',
    title: 'The last blue cup',
    clue: 'I broke the whole set except one. Look just north of Juniper Hollow for a little crescent. I used the pieces there too.',
    find: 'Look for the blue china',
    found: 'A cup on the edge of a basin. The broken pieces make a blue border.',
    reply: 'For years I took my tea there at noon. Then one evening I forgot the cup and went back for it.',
  },
  survey: {
    owner: 'tove',
    title: 'A bird in two pieces',
    clue: 'An old map says “Stand in my shoes.” Just east of Fallow Ridge I found two brass footprints. Look north from there.',
    find: 'Look through the brass sights',
    found: 'The wings on the far post fit the bird in the near ring. A swallow flying north.',
    reply: 'The mapmaker signed every chart with that little swallow. I used to think it was a smudge.',
  },
  arch: {
    owner: 'mara',
    title: 'A star below the cliffs',
    clue: 'Head southwest from West Spur until you see the sea through a hole in the rock. Look in the little pool at low water.',
    find: 'Peer into the rock pool',
    found: 'There’s a second pool tucked inside the arch, with a ledge of little shells.',
    reply: 'My brother said the stars fell in there. I used to count them before breakfast.',
  },
  camp: {
    owner: 'bram',
    title: 'The first page',
    clue: 'Climb west and a little north from the old Westfell shelter. Look for a painted sunrise. I left a book by the door.',
    find: 'Read the camp book',
    found: '“Two cups, two blankets. We got up early just to watch the light reach home.” There’s a drawing of two birds on the wall.',
    reply: 'My daughter drew the little bird. We went back to paint the big one the next year.',
  },
} as const satisfies Record<Walk, { owner: string, title: string, clue: string, find: string, found: string, reply: string }>

export function walksOf(resident: string) {
  return walkIds.filter((id) => memories[id].owner === resident)
}

export function returnHint(key: Walk, notes: WalkJournal) {
  if (key === 'garden') return notes.bloom ? 'After dusk the buds unfolded into pale stars.' : 'Try the basin again after sunset.'
  if (key === 'arch') return notes.star ? 'Low water revealed a tiny orange sea star.' : 'Come back when the water falls.'
  if (key === 'tree') {
    if (!notes.ribbons.length) return 'We can each tie a ribbon here.'
    if (notes.ribbons.length === 1) return 'One of our ribbons moves in the breeze.'
    return 'Our two ribbons hang side by side.'
  }
  return ''
}
