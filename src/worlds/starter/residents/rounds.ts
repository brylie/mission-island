import type { brassPockets } from '../../../assets/geometry/seabrook-post.ts'

export interface PostRound {
  title: string
  letter: string
  stops: readonly [keyof typeof brassPockets, keyof typeof brassPockets]
  replies: readonly [string, string]
}

// Text and destinations are authored independently of the interaction, save and
// rendering systems. Keep IDs stable for a round left open over several dawns.
export const rounds = {
  shipyard: {
    title: 'The other side of Penny',
    letter: 'Kit printed the little boat on fifty tickets for a ferry that hasn’t sailed yet. The keeper saved the very first one.',
    stops: ['keeper', 'weaver'],
    replies: ['A second drawing on the back! A brass star among the trees.', '“West of the last road, beyond a deer meadow. Mother marked the stone there.”'],
  },
  weather: {
    title: 'The weather book',
    letter: 'A rain diary went back to school with the last page missing. The keeper has the readings.',
    stops: ['keeper', 'school'],
    replies: ['A folded page flutters out, speckled with rain.', 'The children added a drawing of the ford.'],
  },
  tea: {
    title: 'Four cups and a tin',
    letter: 'The tea room promised a surprise for the late shift at the clinic.',
    stops: ['tea', 'clinic'],
    replies: ['A tin of ginger biscuits, still warm.', 'Someone left a thank-you drawing of the harbour.'],
  },
  garden: {
    title: 'Seeds for the school',
    letter: 'The school lost its seed labels in a shower. A gardener on Cottage Row kept a second set.',
    stops: ['gardener', 'school'],
    replies: ['Little wooden labels tied up in string.', 'The school sent a seed packet back with a drawing of a frog.'],
  },
  sail: {
    title: 'A stubborn tear',
    letter: 'The bakery wrapping from the morning rolls would make a good pattern for a sail repair.',
    stops: ['baker', 'weaver'],
    replies: ['A paper triangle and a long scrap of string.', 'A patched sail is flying from the window.'],
  },
  reunion: {
    title: 'A place at the table',
    letter: 'The old ferry crew are meeting at the tea room. A folded chart is waiting above the green.',
    stops: ['weaver', 'tea'],
    replies: ['A sea route stitched on blue linen.', 'Five cups for five voices. The oldest sailor is singing again.'],
  },
} as const satisfies Record<string, PostRound>
