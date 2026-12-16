import { walkIds, type Walk } from '../../curiosity-sites.ts'
import { bothTurning, freeWheels } from '../../wind-runners.ts'
import type { WalkJournal } from '../../walks.ts'

// A resident remembers a particular object. A player can find it first,
// then learn the other half. Keep the two voices distinct in the journal.
export const memories = {
  tree: {
    owner: 'wren',
    title: 'The stopped watch',
    clue: 'My watch fell in Alder Creek. Go upstream from the ford to the upper footbridge. Northeast of there, look for gold hanging from an alder. Can you tell the time?',
    find: 'Inspect the scratched watch',
    found: 'A crack runs through the glass. The hands still say ten past ten.',
    reply: 'Ten past ten! Kit and I missed the boat that morning. We had the whole day to ourselves.',
  },
  house: {
    owner: 'kit',
    title: 'Two initials',
    clue: 'Above the swimming hole at Lantern Water, stay on the west bank. Just north of the bridge I cut two letters into a plank. Wren still says mine’s backwards.',
    find: 'Give the rope swing a push',
    found: 'W + K in a green plank. The K faces the wrong way. Someone’s put fresh rope on the swing.',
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
    clue: 'Go northwest from the old rock shelter on Westfell. Look for a painted sunrise. I left a book by the door.',
    find: 'Read the camp book',
    found: '“Two cups, two blankets. We got up early just to watch the light reach home.” There’s a drawing of two birds on the wall.',
    reply: 'My daughter drew the little bird. We went back to paint the big one the next year.',
  },
  birds: {
    owner: 'bram',
    title: 'The race on the headland',
    clue: 'From Lantern Water, walk north and a little west until you reach the sea. On a grassy point between two little bays, my daughter and I set two wooden birds racing.',
    find: 'Read the words between the wheels',
    found: '“First one home wins.” A big bird and a little bird, each with a wheel for a wing.',
    reply: 'Try the string on each wing. My girl put something behind those doors. I promised I wouldn’t peek.',
  },
} as const satisfies Record<Walk, { owner: string, title: string, clue: string, find: string, found: string, reply: string }>

export function walksOf(resident: string, notes?: WalkJournal) {
  // A second chapter for the camp, also open to anyone who finds it first.
  return walkIds.filter((id) => memories[id].owner === resident
    && (id !== 'birds' || notes?.visited.includes('birds') || notes?.visited.includes('camp')))
}

// Once the crew have heard both children’s accounts and seen all three
// objects, Bram remembers his part in that morning. No new quest state.
export function schoolBoat(notes: Pick<WalkJournal, 'heard' | 'visited'>) {
  const traces: Walk[] = ['tree', 'house', 'landing']
  return traces.every((id) => notes.heard.includes(id) && notes.visited.includes(id))
}

export function wantsWalkReply(keys: Walk[], notes?: WalkJournal) {
  return keys.some((key) => !notes?.heard.includes(key)
    || (notes.visited.includes(key) && !notes.replies?.includes(key))
    || (key === 'landing' && schoolBoat(notes) && !notes.schoolBoat)
    || (key === 'birds' && bothTurning(notes) && !notes.windStory))
}

// A partner can uncover a new question while we’re reading. Keep every
// answer already heard until the reader chooses to ask again.
export function heardLines(keys: Walk[], notes?: WalkJournal) {
  return notes
    ? keys.filter((key) => notes.heard.includes(key))
        .map((key) => '“' + (sharedReply(key, notes) ?? memories[key].clue) + '”')
    : []
}

// Preserve the words the neighbours have actually said. The name of
// the pair at berth seven stays with Bram until someone asks him again.
export function sharedReply(key: Walk, notes: WalkJournal) {
  if (!notes.replies?.includes(key)) return
  if (key === 'birds' && notes.windStory) return walkAnswer(key, notes)
  return key === 'landing' && notes.schoolBoat ? walkAnswer(key, notes) : memories[key].reply
}

export function walkAnswer(key: Walk, notes: WalkJournal) {
  if (!notes.visited.includes(key)) return memories[key].clue
  if (key === 'birds' && bothTurning(notes)) return 'My daughter put us both in the same boat! I spent a whole summer making my wheel go faster. She knew how the race would end.'
  if (key === 'landing' && schoolBoat(notes)) return 'Seven was the school boat. I used to take ages tying my shoes on that dock. It gave Wren and Kit another minute. Once, even that wasn’t long enough.'
  return memories[key].reply
}

export function returnHint(key: Walk, notes: WalkJournal) {
  if (key === 'birds') {
    if (!freeWheels(notes)) return 'A tangle of green cord holds each wheel still.'
    if (!bothTurning(notes)) return 'One bird is running. Try the cord at the other end.'
    return notes.windStory ? 'Two passengers, side by side.' : 'Look in from either end. Two people in one little boat. Let’s tell Bram.'
  }
  if (key === 'camp' && !notes.heard.includes('birds') && !notes.visited.includes('birds')) return 'I wonder if Bram made anything else with his daughter.'
  if (key === 'landing' && schoolBoat(notes) && !notes.schoolBoat) return 'Ten past ten. W + K. I wonder if Bram knew those two.'
  if (key === 'garden') return notes.bloom ? 'After dusk the buds unfolded into pale stars.' : 'Try the basin again after sunset.'
  if (key === 'arch') return notes.star ? 'Low water revealed a tiny orange sea star.' : 'Come back when the water falls.'
  if (key === 'tree') {
    if (!notes.ribbons.length) return 'We can each tie a ribbon here.'
    if (notes.ribbons.length === 1) return 'One of our ribbons moves in the breeze.'
    return 'Our two ribbons hang side by side.'
  }
  return ''
}
