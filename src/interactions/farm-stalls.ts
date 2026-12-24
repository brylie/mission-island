import { farmPlots, nearbyPlot } from '../farm.ts'
import {
  availableCompost,
  bedSeedCost,
  carriagePay,
  counterPrice,
  foodNames,
  ingredients,
  knowsDish,
  lunchSpecial,
  paintPay,
  platePay,
  onRack,
  portions,
  recipes,
  rotates,
  salePrice,
  stockList,
  type Ingredient,
} from '../farmstead.ts'
import { hamperFor, hamperPay, type FarmWork } from '../farm-week.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { distance, type Point } from '../world.ts'
import { farmyard } from '../worlds/starter/layout/sites.ts'
import { slateCards, type JobAction } from './farm-jobs.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './definition.ts'

export const stallActions = {
  'farm-book': 'explicit',
  'spread-compost': 'explicit',
  'sow-peas': 'explicit',
  'sow-squash': 'explicit',
  'paint-bench': 'explicit',
  'pack-carrot': 'explicit',
  'take-basket': 'explicit',
  'sell-portion': 'explicit',
  'start-dish': 'explicit',
} as const satisfies InteractionPolicies
export type StallAction = keyof typeof stallActions
export type FarmPage = 'bed' | 'bench' | 'stall' | 'kitchen' | 'slate'
export interface FarmCard {
  action: Exclude<StallAction, 'farm-book'> | Exclude<JobAction, 'odd-job'> | 'plant'
  subject?: number
  name: string
  detail: string
  button: string
  blocked?: string
  icon: Ingredient | 'basket' | 'soil' | 'lagoon' | 'marigold' | 'plate' | 'hamper' | FarmWork
  special?: boolean
}

export const standReach = 2.15
const counterReach = 2.25
const slateReach = 1.7
const aimRadius = 0.9
const soilHeight = 0.15
const half = 0.5
const kitchenEdge = (farmyard.kitchen.x + farmyard.stall.x) * half

// The two stalls stand side by side. Approach the half you need from the courtyard.
export function marketCounterAt(player: Point) {
  if (player.z >= farmyard.stall.z) return
  const side = player.x < kitchenEdge ? 'stall' : 'kitchen'
  if (distance(player, farmyard[side]) < counterReach) return side
}

export function farmPageAt(state: Snapshot, player: Player): FarmPage | undefined {
  if (state.farm[nearbyPlot(player)] === 'tilled') return 'bed'
  if (state.farmstead.finish !== 'broken' && distance(player, farmyard.bench) < standReach) return 'bench'
  if (player.z < farmyard.slate.z && distance(player, farmyard.slate) < slateReach) return 'slate'
  return marketCounterAt(player)
}

function seedCards(state: Snapshot, player: Player): FarmCard[] {
  const subject = nearbyPlot(player)
  const farm = state.farmstead
  const bed = farm.beds[subject]
  const compost = availableCompost(farm, state.islandTime)
  const price = bedSeedCost + ' crew coin'
  const blocked = state.crewCoins < bedSeedCost ? 'Earn ' + price + ' in the yard' : undefined
  const field = (crop: 'carrot' | 'peas' | 'squash') => rotates(bed, crop) ? ' · Faster after ' + foodNames[bed.last!].toLowerCase() : ''
  return [
    { action: 'sow-peas', subject, icon: 'peas', name: 'Climbing peas', detail: 'Green pea soup or frittata' + field('peas'), button: 'Sow · ' + price, blocked },
    { action: 'sow-squash', subject, icon: 'squash', name: 'Winter squash', detail: 'Golden mash or garden stew' + field('squash'), button: 'Sow · ' + price, blocked },
    { action: 'plant', subject, icon: 'carrot', name: 'Carrots', detail: 'Pick into your own pocket' + field('carrot'), button: 'Sow · 1 pocket seed', blocked: player.seeds ? undefined : 'Get a seed at home or market' },
    { action: 'spread-compost', subject, icon: 'soil', name: 'Finished compost', detail: 'One extra portion from this bed', button: 'Spread · 1 scoop', blocked: bed.dressed ? 'Already spread' : compost ? undefined : 'Turn leaves or peelings at bin' },
  ]
}

function benchCards(state: Snapshot, player: Player): FarmCard[] {
  const { finish } = state.farmstead
  const rack = onRack(state)
  const load = portions(rack)
  const cards: FarmCard[] = []
  if (finish === 'repaired') {
    const colours = ['lagoon', 'marigold'] as const
    colours.forEach((icon, subject) => void cards.push({
      action: 'paint-bench',
      subject,
      icon,
      name: icon === 'lagoon' ? 'Lagoon blue' : 'Marigold yellow',
      detail: 'Choose a lasting colour for the crew',
      button: 'Paint · +' + paintPay,
    }))
  }
  cards.push(
    { action: 'take-basket', icon: 'basket', name: 'To Seabrook', detail: stockList(rack) || 'Pick peas, squash or collect at the pens', button: 'Take basket · +' + load * carriagePay + ' on arrival', blocked: state.basket ? 'Basket out' : load ? undefined : 'Waiting for produce' },
    { action: 'pack-carrot', icon: 'carrot', name: 'Add a carrot', detail: 'From your pocket to the shared rack', button: 'Pack one · ' + player.goods.carrots + ' in pocket', blocked: player.goods.carrots ? undefined : 'No pocket carrots' },
  )
  return cards
}

function hamperCard({ farmstead: { pantry, week } }: Snapshot): FarmCard[] {
  const { hamper } = week
  if (!hamper) return []
  const short = ingredients.filter((id) => hamper.given[id] < hamper.needs[id])
  return [{
    action: 'fill-hamper',
    icon: 'hamper',
    name: 'Hamper for ' + hamperFor(week),
    detail: ingredients.filter((id) => hamper.needs[id]).map((id) => foodNames[id] + '\u00a0' + hamper.given[id] + '/' + hamper.needs[id]).join(' · '),
    button: 'Pack from the shelf · +' + hamperPay(hamper) + ' when full',
    blocked: short.some((id) => pantry[id]) ? undefined : 'Bring ' + short.map((id) => foodNames[id].toLowerCase()).join(' + '),
  }]
}

function marketCards(state: Snapshot): FarmCard[] {
  const { farmstead: farm } = state
  const { pantry } = farm
  return [...hamperCard(state), ...ingredients.map((id, subject): FarmCard => ({
    action: 'sell-portion',
    subject,
    icon: id,
    name: foodNames[id],
    special: salePrice(farm, id) > counterPrice(id),
    button: 'Sell one · +' + salePrice(farm, id),
    detail: pantry[id] + ' on the shelf' + (pantry[id] ? '' : ' · Worth ' + salePrice(farm, id)),
    blocked: pantry[id] ? undefined : 'Sold out',
  }))]
}

function recipeCards({ farmstead: farm }: Snapshot): FarmCard[] {
  const known = recipes.flatMap((recipe, subject) => knowsDish(farm, subject) ? [{ ...recipe, subject }] : [])
  return known.map(({ name, needs, start, subject }) => {
    const missing = needs.filter((id) => !farm.pantry[id]).map((id) => foodNames[id].toLowerCase())
    return {
      action: 'start-dish',
      subject,
      icon: 'plate',
      name,
      special: subject === lunchSpecial(farm),
      detail: needs.map((id) => foodNames[id] + '\u00a0×\u00a0' + farm.pantry[id]).join(' · ') + (missing.length ? ' · +' + platePay(farm, subject) + ' at table' : ''),
      button: start + ' · +' + platePay(farm, subject) + ' at table',
      blocked: farm.meal ? 'Finish the current dish' : missing.length ? 'Bring ' + missing.join(' + ') : undefined,
    }
  })
}

export function farmCards(page: FarmPage, state: Snapshot, player: Player) {
  switch (page) {
    case 'bed': return seedCards(state, player)
    case 'bench': return benchCards(state, player)
    case 'stall': return marketCards(state)
    case 'kitchen': return recipeCards(state)
    case 'slate': return slateCards(state)
  }
}

export const menuTitles = {
  bed: ['Seed box', 'Choose seeds or spread compost'],
  bench: ['Packing bench', 'Pack for market or paint the bench'],
  stall: ['Farmers market', 'See the pantry or sell surplus'],
  kitchen: ['Market kitchen', 'Choose a dish for the long table'],
  slate: ['Yard slate', 'Read today’s jobs and farm plans'],
} as const

export function stallOptions(state: Snapshot, player: Player): InteractionOption<StallAction | JobAction>[] {
  const page = farmPageAt(state, player)
  if (!page || (page === 'kitchen' && state.farmstead.meal)) return []
  const [name, title] = menuTitles[page]
  const at = page === 'bed' ? aimedAt(farmPlots[nearbyPlot(player)], soilHeight) : aimedAt(farmyard[page], 1)
  const label = page === 'bench' && state.farmstead.finish !== 'repaired' ? 'Pack the market basket' : title
  const hidden = page === 'bed' && player.seeds > 0
  const menu: InteractionOption<StallAction> = { action: 'farm-book', key: hidden ? '' : 'E', name, label, ...(hidden ? {} : { at, radius: aimRadius }) }
  const options: InteractionOption<StallAction | JobAction>[] = [menu]
  for (const { action, subject, name, button, blocked } of farmCards(page, state, player)) {
    if (blocked || action === 'plant') continue
    options.push({ action, subject, key: '', name, label: button })
  }
  return options
}
