import { rounds } from './worlds/starter/residents/rounds.ts'
import { secondIslandGoal } from './jobs.ts'
import type { Snapshot } from './protocol.ts'

// A signature is for work that was done. Personal trust can still change
// afterwards. A broken promise never takes the landing out from under a crew.
type Charter = Pick<Snapshot, 'jobs'> & Partial<Pick<Snapshot, 'residents' | 'greenLife' | 'aviation'>>
const neighbours = { mara: 'Mara', kit: 'Kit', tove: 'Tove', wren: 'Wren', ines: 'Ines', bram: 'Bram' }

// Keys group a signer's contributions in the story tools. The public
// names and order are the ones shown on the ferry tally board.
interface Signer {
  key: string
  name: string
  sources?: string[]
  signed(state: Charter): boolean
}

export const charterSigners: readonly Signer[] = [
  ...Object.entries(neighbours).map(([key, name]) => ({
    key,
    name,
    signed: ({ residents }: Charter) => Boolean(residents?.[key]?.kept.length),
  })),
  {
    key: 'Post office',
    name: 'Post office',
    sources: Object.keys(rounds).map((id) => 'post:' + id),
    signed: ({ greenLife }) => Boolean(greenLife?.post?.count),
  },
  {
    key: 'Windstone',
    name: 'Windstone gliders',
    sources: ['aviation:checkout'],
    signed: ({ aviation }) => Boolean(aviation?.qualified),
  },
  {
    key: 'Button',
    name: 'Button’s paw print',
    sources: ['loft:button'],
    signed({ greenLife }) {
      const cat = greenLife?.lantern?.passenger
      return cat === 'landed' || cat === 'home'
    },
  },
]

export function ferrySignatures(state: Charter) {
  return charterSigners.filter((signer) => signer.signed(state)).map(({ name }) => name)
}

export function charterCount(state: Charter) {
  return Math.min(secondIslandGoal, state.jobs.completed + ferrySignatures(state).length)
}

export function charterText(state: Charter) {
  const names = ferrySignatures(state)
  const mark = charterCount(state) + ' / ' + secondIslandGoal
  if (!names.length) return 'Ferry charter · ' + mark + '. Each order or new neighbour helped adds a signature.'
  const orders = state.jobs.completed
  const receipts = orders ? ' and ' + orders + (orders === 1 ? ' harbor order' : ' harbor orders') : ''
  return 'Ferry charter · ' + mark + '. Signed by ' + names.join(', ') + receipts + '.'
}
