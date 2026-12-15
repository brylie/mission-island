import { dawnsBetween } from '../../../weather.ts'
import { afterNight } from '../../../sky-fold.ts'
import { firstPrint } from '../../../residents/penny-favors.ts'
import { joinerRoute } from '../../../assets/geometry/green-life.ts'
import type { ResidentDefinition } from '../../../residents/definition.ts'
import { greenHomes } from '../layout/places.ts'

const departure = 8
const returns = 17
const pace = 54
const cash = 6
const radius = 1.85
const { house, row, crossing, corner, workshop, drop, hours } = joinerRoute
const boatwright = greenHomes.find((home) => home.frontage === 'boatwright')!

const returnInterval = 3

export const kit: ResidentDefinition = {
  id: 'kit',
  identity: { name: 'Kit', role: 'Boatbuilder' },
  appearance: { look: { uniform: 'default', skin: 'medium', iris: 'moss', ears: 'large', nose: 'small', mouth: 'wide', hair: 'short', hairColor: 'black', hat: 'dock-flatcap', shirt: 'dock-jacket', shoes: 'kelp-boots', trousers: 'slate' } },
  schedule: {
    home: { ...house, heading: Math.PI, name: 'blue loft on Cottage Row' },
    work: { ...workshop, heading: Math.PI, name: 'Ferry Green workshop' },
    household: { building: boatwright, ...hours },
    departs: departure,
    returns,
    pace,
    route: () => [house, row, crossing, corner, workshop].map((point) => ({ point })),
  },
  remarks: [
    { text: 'I can hear a piano all the way from the depot on a still night.' },
    { text: 'That old bell was hanging on the ferry when I was little.' },
    { text: 'Seen the high water at the ford? Wait it out with me.', rain: true },
  ],
  conversation: {
    fieldNotes({ greenLife }) {
      const flow = greenLife?.rill
      if (flow?.lined !== undefined) return ['“I thought those old gutters were just for us. Look in the pale trunk above the spring. See the green in there?”']
      if (flow && flow.source === flow.cradle) return ['“Try looking from across the bank on a dry morning. Some folk like a little room.”']
      return ['“My brother and I used to turn the wheels on the bank behind the old mill. I wonder if that spring still runs.”']
    },
    lines({ state, kept }) {
      const print = state.greenLife?.fold
      if (print?.joined !== undefined && dawnsBetween(print.joined, state.islandTime) % returnInterval <= 1) {
        const [hull, sail] = print.artist
        const part = hull === sail ? 'You made both shadows walk!' : 'Two of you! Mum drew the hull. I cut out the sail.'
        return ['“' + part + ' I never thought anyone would find our old beds.”', afterNight(print, state.islandTime)
          ? '“Did you see the two birds in the morning? That’s us. I’m the smaller one.”'
          : '“Sleep up there some night. We left something for the morning.”']
      }
      if (state.greenLife?.lantern?.passenger === 'landed') return ['“Oh, you found Button! My father sewed that blue collar from the old ferry bunting.”', '“I wondered why she kept coming home with amber threads on her paws.”']
      if (state.greenLife?.answered !== undefined) return ['“I knew the tune the moment you played it.”', '“My mother used to hum that same tune while she mended her nets.”']
      if (kept.includes('kit-sail')) return ['“There’s your sailcloth over the workshop! I saved the old brass rings.”', '“I used to sit under the bell. Look beyond the ford for a bough, or try Meadow Slope Path after testing Wren’s gate.”']
      return ['“I make small things between boats. Try a piano in the garden room behind your cottage.”', '“From the end of West Track, follow the little sails northwest. Mum left her mark up there.”']
    },
  },
  favors: [{
    id: 'kit-sail',
    title: 'A sail for Ferry Green',
    coins: cash,
    trust: 1,
    kind: { cargo: 'crate', drop, radius, place: 'the brass square beside the workshop' },
    available: (state) => state.mission === 'complete' && !state.ferryRepair.haul,
    offer: '“Could you bring one crate up from the depot? There’s an old sail in there that’ll keep the rain off our work.”',
    reminder: '“Put the crate down on the brass square east of my stall on Ferry Green.”',
    detail: 'Kit needs sailcloth from the depot to shelter the workshop.',
    next: 'Finish any timber haul or delivery. Take a depot crate along Harbor Road, turn north and set it down on the brass square by the workshop.',
  }, firstPrint],
}
