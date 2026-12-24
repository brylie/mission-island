import { houseStock } from './assets/geometry/green-life.ts'
import { yardStock } from './assets/geometry/yard.ts'
import { patios } from './garden-sites.ts'
import type { GreenLife, Room } from './green-life.ts'
import type { ServerMessage } from './protocol.ts'
import { daySeconds } from './weather.ts'
import { crewHomes } from './world.ts'
import { available, belonging, patioShelf, storage, type Furnishing } from './yard.ts'

const displays = [
  { wall: 'spruce', floor: 'skipper' },
  { wall: 'rose', floor: 'chess' },
] as const

export const stockDay = (islandTime: number) => Math.floor(islandTime / daySeconds)
export const workshopDisplay = (islandTime: number) => displays[stockDay(islandTime) % displays.length]
export const coins = (amount: number) => amount + (amount === 1 ? ' coin' : ' coins')
export const lampSold = (life: GreenLife | undefined, day: number) => life?.rooms.some((r) => r.patio?.lampDay === day) ?? false

// An offer lives for one island day, even for the ever-present basics.
// Keep the original day-zero indices and the action's own stock order.
// The dispatcher matches the complete subject against today's live list.
const slotsPerShelf = 100
export const listing = (index: number, time: number) => stockDay(time) * slotsPerShelf + index

function roomChoice(room: Room, item: typeof houseStock[number], time: number) {
  const { category, id, cost, label } = item
  const finish = category === 'wall' || category === 'floor'
  const owned = !cost || room.owned.includes(id)
  const installed = finish ? room[category] === id : owned
  const stocked = owned || !finish || workshopDisplay(time)[category] === id
  const hint = finish
    ? 'Fits your garden room. Switch back to any finish you own for free.'
    : category === 'music' ? 'Replaces the cupboard. Both of you can play.' : 'Adds cushions to your wooden settle.'
  return { id, category, name: label, hint, cost, owned, installed, stocked, sample: finish ? item.colour : undefined }
}

function loosePiece(life: GreenLife, item: Furnishing, day: number, home?: number) {
  const { id, name, price } = item
  const shelf = home === undefined ? 'paint box' : patios[home].motif
  const behind = home === undefined ? ' behind Blue' : ' behind your cottage'
  const hint = item.hint + '. Open storage by the ' + shelf + behind + '. Press E with empty hands.'
  const owned = available(life, item, home)
  const placed = !!belonging(storage(life, home), id)?.at
  const stocked = owned || home === undefined || id !== 'glow' || !lampSold(life, day)
  return { id, name, hint, shelf, cost: price, owned, installed: owned, placed, stocked }
}

export function workshopOffers(life: GreenLife, home: number, time: number, balance: number) {
  const day = stockDay(time)
  const cottage = crewHomes[home].name
  const patio = patioShelf.map((item, index) => ({
    ...loosePiece(life, item, day, home),
    action: 'buy-patio' as const,
    subject: listing(index, time),
    destination: cottage + ' · Outdoor patio',
  }))
  const room = houseStock.map((item, index) => ({
    ...roomChoice(life.rooms[home], item, time),
    action: 'choose-finish' as const,
    subject: listing(index, time),
    destination: cottage + ' · Garden room indoors',
  }))
  const shared = yardStock.flatMap((item, index) => {
    if (!item.price) return []
    return [{
      ...loosePiece(life, item, day),
      action: 'buy-piece' as const,
      subject: listing(index, time),
      destination: 'Shared lawn · Outdoors behind Blue',
    }]
  })
  return [...patio, ...room, ...shared].map((item) => {
    const price = item.owned ? 0 : item.cost
    return { ...item, price, allowed: item.stocked && !item.installed && price <= balance }
  })
}

export type Offer = ReturnType<typeof workshopOffers>[number]

// Two shoppers can both succeed before the next screen refresh. Keep both
// sales in the guide for this connection, even if a driver misses the banner.
const togetherMs = 4000
export function workshopReceipts(history: (lines: string[]) => void, ...panels: ((text: string) => void)[]) {
  let prior: { text: string, time: number } | undefined
  return (message: ServerMessage, receivedAt?: number) => {
    if (message.type === 'welcome') {
      prior = undefined
      history([])
    }
    if (message.type !== 'green-news' || !message.receipt) return
    const time = receivedAt ?? performance.now()
    const { text } = message
    const recent = prior ? [prior.text, text] : [text]
    const notice = prior && time - prior.time < togetherMs ? recent.join('\n') : text
    prior = { text, time }
    history(recent)
    for (const show of panels) show(notice)
  }
}
