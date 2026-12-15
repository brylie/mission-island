import { storyFavor } from '../../../residents/penny-favors.ts'
import type { FavorDefinition, ResidentDefinition } from '../../../residents/definition.ts'
import { teaRoom } from '../layout/places.ts'
import { starterHouseholdHours, starterResidentSites } from '../layout/sites.ts'

const { porch, east, west, hatch } = starterResidentSites.tove
const departure = 7
const returnHour = 18
const pace = 48
const notebookFee = 3
const surveyFee = 6
const home = 'Show Tove at the hall until 18:00 or outside the teal tea room until 20:00. She leaves home at 07:00.'

function fieldStudy(id: string, title: string, question: string, clues: Record<string, string>, coins: number): FavorDefinition {
  const notes = Object.keys(clues)
  const next = Object.values(clues)[0]
  return {
    id,
    title,
    coins,
    trust: 1,
    kind: { notes },
    offer: question,
    reminder: next,
    detail: question,
    next,
    guide({ journal }) {
      const missing = notes.find((key) => !journal.entries[key]?.first)
      return { title, detail: question, next: missing ? clues[missing] : home }
    },
  }
}

const flightPay = 5
export const taleOfFlight = storyFavor('tove-windfish', 'The fish that flew', flightPay, 'The school wind fish dances again.', 'Look for a new sail on the skiff.')

export const tove: ResidentDefinition = {
  id: 'tove',
  identity: { name: 'Tove', role: 'Village librarian' },
  appearance: { look: { uniform: 'default', skin: 'warm', shirt: 'bramble-cardigan', shoes: 'brown', hair: 'bun', hairColor: 'chestnut', hat: 'none', trousers: 'sand' } },
  schedule: {
    home: { ...porch, heading: Math.PI, name: 'teal tea room' },
    work: { ...hatch, heading: Math.PI, name: 'Seabrook Hall' },
    household: { building: teaRoom, ...starterHouseholdHours.tove },
    departs: departure,
    returns: returnHour,
    pace,
    route: () => [porch, east, west, hatch].map((point) => ({ point })),
  },
  remarks: [
    { text: 'Someone left a wet footprint on page nine. Was that you, {listener}?' },
    { text: 'I can hear water running off the market awning from here.', rain: true },
    { text: 'I keep a dry copy of your notes upstairs.', tier: ['familiar', 'trusted'] },
  ],
  conversation: {
    lines({ kept }) {
      if (kept.includes('tove-chorus')) return ['“Your frog page is the most borrowed book in Seabrook.”', '“Go back in rain. Does the valley sound different?”']
      if (kept.includes('tove-return')) return ['“The children drew a forest under the sea. They put your little silver fish between the fronds.”', '“Try these fins. In your mask, Space takes you down through the kelp and back up.”']
      if (kept.includes('tove-silver')) return ['“So that silver patch was a whole school! I’ve put your sketch in the library.”', '“Borrow our snorkel mask. Press V when swimming off the middle umbrella.”']
      return ['“I’m Tove. We lend books here. Some pages are still blank.”', '“Take the path opposite the hall past the farm to the beach. The middle umbrella is my favourite lookout.”']
    },
  },
  favors: [
    fieldStudy('tove-silver', 'The silver page', '“What keeps changing shape off Driftwood? Bring me a journal note and you can borrow our mask.”', {
      'sight:school': 'Look into the water from Driftwood’s middle umbrella. Aim at the silver fish and press E. V raises binoculars.',
    }, notebookFee),
    fieldStudy('tove-return', 'A forest underwater', '“What grows beneath the shoal? I promised the school a picture.”', {
      'sight:kelp': 'Swim off the middle umbrella. Press V for the mask and E near the waving kelp.',
    }, surveyFee),
    fieldStudy('tove-chorus', 'The missing sound', '“My grandfather wrote ‘the valley sings when I stand still’. What did he hear?”', {
      'sight:reed': 'Follow Highwood’s fire road to the west track. Near the ford, look downstream for brown spires. Walk close and press E.',
      'sight:frog': 'Pause by the reeds and look low for movement. Try V and E from the bank. Turn back uphill to find the track.',
    }, surveyFee),
    taleOfFlight,
  ],
}
