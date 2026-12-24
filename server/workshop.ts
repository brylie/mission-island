import { coins, stockDay, workshopOffers, type Offer } from '../src/workshop.ts'
import type { GreenLife, Room } from '../src/green-life.ts'
import type { Snapshot } from '../src/protocol.ts'
import type { CrewBroadcast } from './crew.ts'

function install(room: Room, offer: Extract<Offer, { action: 'choose-finish' }>) {
  if (offer.price) room.owned.push(offer.id)
  if (offer.category === 'wall' || offer.category === 'floor') room[offer.category] = offer.id
}

// This runs synchronously inside 'interact'. Its single checkpoint includes
// both the inventory and the bank, even when two people confirm together.
export function checkout(state: Snapshot, life: GreenLife, home: number, action: Offer['action'], subject: number, notify: CrewBroadcast) {
  const offers = workshopOffers(life, home, state.islandTime, state.crewCoins)
  const offer = offers.find((o) => o.action === action && o.subject === subject)
  if (!offer?.allowed) return
  const room = life.rooms[home]
  if (offer.action === 'choose-finish') install(room, offer)
  else {
    const piece = { id: offer.id, by: home, version: 1, at: null }
    if (offer.action === 'buy-piece') (life.garden ??= { pieces: [] }).pieces.push(piece)
    else {
      const patio = room.patio ??= { pieces: [] }
      patio.pieces.push(piece)
      if (offer.id === 'glow') patio.lampDay = stockDay(state.islandTime)
    }
  }
  state.crewCoins -= offer.price
  const cost = offer.price ? coins(offer.price) : 'Free switch'
  const placed = offer.action === 'choose-finish' ? 'Installed' : 'In storage by the ' + offer.shelf
  const text = ['Receipt', offer.name, offer.destination, placed, cost, 'Bank ' + coins(state.crewCoins)].join(' · ')
  notify({ type: 'green-news', text, receipt: true })
}
