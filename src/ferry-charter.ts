import { secondIslandGoal } from './jobs.ts'
import type { Snapshot } from './protocol.ts'

// A signature is for work that was done. Personal trust can still change
// afterwards. A broken promise never takes the landing out from under a crew.
type Charter = Pick<Snapshot, 'jobs'> & Partial<Pick<Snapshot, 'residents' | 'greenLife' | 'aviation'>>
const neighbours = { mara: 'Mara', kit: 'Kit', tove: 'Tove', wren: 'Wren', ines: 'Ines', bram: 'Bram' }

export function ferrySignatures({ residents, greenLife, aviation }: Charter) {
  const signs: string[] = []
  for (const [id, name] of Object.entries(neighbours)) {
    if (residents?.[id]?.kept.length) signs.push(name)
  }
  if (greenLife?.post?.count) signs.push('Post office')
  if (aviation?.qualified) signs.push('Windstone gliders')
  const cat = greenLife?.lantern?.passenger
  if (cat === 'landed' || cat === 'home') signs.push('Button’s paw print')
  return signs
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
