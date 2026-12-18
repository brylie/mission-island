import { finsFavor, finsReady, maskFavor } from '../../../diving.ts'
import { toveRemarks } from './remarks.ts'
import { authoredOffer } from '../../../storylines/source.ts'
import { storyFavor } from '../../../residents/penny-favors.ts'
import type { FavorDefinition, ResidentDefinition } from '../../../residents/definition.ts'
import { teaRoom } from '../layout/places.ts'
import { starterHouseholdHours, starterResidentSites } from '../layout/sites.ts'

const { porch, east, west, hatch } = starterResidentSites.tove
const departure = 7
const returnHour = 18
const pace = 48
const home = 'Show Tove at the hall until 18:00 or outside the teal tea room until 20:00. She leaves home at 07:00.'

function fieldStudy(id: string, first: string, more: Record<string, string> = {}): FavorDefinition {
  const notes = [first, ...Object.keys(more)]
  return {
    ...authoredOffer(id),
    kind: { notes },
    guide({ journal }) {
      const missing = notes.find((key) => !journal.entries[key]?.first)
      return { title: this.title, detail: this.detail, next: missing ? more[missing] ?? this.next : home }
    },
  }
}

const chorus = 'tove-chorus'
const flightPay = 5
export const taleOfFlight = storyFavor('tove-windfish', 'The fish that flew', flightPay, 'The school wind fish dances again.', 'Look for a new sail on the skiff.', [
  { label: 'Borrow the fins from Tove.', after: finsFavor, test: finsReady },
])

export const tove: ResidentDefinition = {
  id: 'tove',
  identity: { name: 'Tove', role: 'Village librarian' },
  appearance: { look: { face: 'oval', nose: 'high', eyes: 'almond', brows: 'straight', mouth: 'quiet', glasses: 'round', enamel: 'cocoa', gauge: 'classic', lens: 'clear', iris: 'sea', uniform: 'default', skin: 'warm', shirt: 'bramble-cardigan', shoes: 'brown', hair: 'bun', hairColor: 'chestnut', hat: 'none', trousers: 'sand' } },
  schedule: {
    home: { ...porch, heading: Math.PI, name: 'teal tea room' },
    work: { ...hatch, heading: Math.PI, name: 'Seabrook Hall' },
    household: { building: teaRoom, ...starterHouseholdHours.tove },
    departs: departure,
    returns: returnHour,
    pace,
    route: () => [porch, east, west, hatch].map((point) => ({ point })),
  },
  remarks: toveRemarks,
  conversation: {
    lines({ kept }) {
      const latest = kept.findLast((id) => id === chorus || id === maskFavor || id === finsFavor)
      if (latest === chorus) return ['“Your frog page is the most borrowed book in Seabrook.”', '“Go back in rain. Does the valley sound different?”']
      if (latest === finsFavor) return ['“The children drew a forest under the sea. They put your little silver fish between the fronds.”', '“You both get fins! In your mask, hold Shift to dive or Space to rise. Let go to hover.”']
      if (latest === maskFavor) return ['“So that silver patch was a whole school! I’ve put your sketch in the library.”', '“Borrow our snorkel mask. Swim out from Driftwood’s middle umbrella and press V. Can you see the kelp from the surface?”']
      return ['“I’m Tove. We lend books here. Some pages are still blank.”', '“Take the path opposite the hall past the farm to the beach. The middle umbrella is my favourite lookout.”']
    },
  },
  favors: [
    { ...fieldStudy(maskFavor, 'sight:school'), loan: 'Shared snorkel mask · glide at the surface' },
    // A time gate can defer the first study. The mask still comes before the dive.
    { ...fieldStudy(finsFavor, 'sight:kelp'), requires: [maskFavor], loan: 'Shared fins · in your mask, hold Shift to dive or Space to rise' },
    fieldStudy(chorus, 'sight:reed', {
      'sight:frog': 'Pause by the reeds and look low for movement. Try V and E from the bank. Turn back uphill to find the track.',
    }),
    taleOfFlight,
  ],
}
