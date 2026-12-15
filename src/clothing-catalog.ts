import { daySeconds } from './weather.ts'
import { anglerCost, appearanceParts, uniforms } from './crew-appearance.ts'
import { stockedPieces, type PieceSlot, type StockId } from './wardrobe-stock.ts'

const lagoonSwimsuitPrice = 2

function slotItems<Slot extends PieceSlot>(slot: Slot) {
  const group: Readonly<Record<string, { name: string, price: number }>> = stockedPieces[slot]
  return Object.fromEntries(Object.entries(group).map(([id, piece]) =>
    [id, { name: piece.name, price: piece.price, slot, choice: id }])) as Record<StockId<Slot>, {
    name: string
    price: number
    slot: Slot
    choice: StockId<Slot>
  }>
}

const smallStitch = 2
const handFinished = 3
const workingDays = [['oilskin', 'apron'], ['fieldcoat', 'signal'], ['oilskin', 'signal'], ['apron', 'fieldcoat']] as const
const names = appearanceParts.shirt.choices
export const clothingCatalog = {
  'oilskin': { name: names.oilskin, price: smallStitch, slot: 'shirt', choice: 'oilskin' },
  'apron': { name: names.apron, price: 1, slot: 'shirt', choice: 'apron' },
  'fieldcoat': { name: names.fieldcoat, price: smallStitch, slot: 'shirt', choice: 'fieldcoat' },
  'signal': { name: names.signal, price: handFinished, slot: 'shirt', choice: 'signal' },
  'angler': { name: uniforms.angler.name, price: anglerCost, slot: 'uniform', choice: 'angler' },
  'coral-shirt': { name: appearanceParts.shirt.choices.coral, price: 1, slot: 'shirt', choice: 'coral' },
  'lagoon-swimsuit': { name: appearanceParts.shirt.choices.lagoon, price: lagoonSwimsuitPrice, slot: 'shirt', choice: 'lagoon' },
  ...slotItems('hat'),
  ...slotItems('shirt'),
  ...slotItems('trousers'),
  ...slotItems('shoes'),
} as const

export type ClothingId = keyof typeof clothingCatalog
export const clothingIds = Object.keys(clothingCatalog) as ClothingId[]

export function isClothingId(value: unknown): value is ClothingId {
  return typeof value === 'string' && Object.hasOwn(clothingCatalog, value)
}

interface ClothingOwner {
  ownsAngler: boolean
  ownedClothes?: ClothingId[]
}

export function ownsClothing(owner: ClothingOwner, id: ClothingId) {
  return (id === 'angler' && owner.ownsAngler) || Boolean(owner.ownedClothes?.includes(id))
}

export function shopItemFor(slot: 'uniform' | PieceSlot, choice?: string): ClothingId | undefined {
  if (isClothingId(choice) && clothingCatalog[choice].slot === slot) return choice
  if (slot !== 'shirt') return
  if (choice === 'coral') return 'coral-shirt'
  if (choice === 'lagoon') return 'lagoon-swimsuit'
}

export function onRail(id: ClothingId, islandTime: number) {
  const day = Math.floor(islandTime / daySeconds) % workingDays.length
  return !workingDays.some((pair) => pair.some((entry) => entry === id)) || workingDays[day].some((entry) => entry === id)
}

export function fitting(look: import('./crew-appearance.ts').CrewAppearance, id: ClothingId) {
  const { slot, choice } = clothingCatalog[id]
  if (slot === 'uniform') return { ...look, uniform: choice }
  const draft = { ...look, uniform: 'default' as const, [slot]: choice }
  if (slot === 'trousers' && draft.shirt === 'lagoon') delete draft.shirt
  return draft
}
