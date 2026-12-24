import {
  availableCompost,
  carePay,
  careTask,
  carriagePay,
  carryingBasket,
  mendPay,
  penStep,
  pens,
  mealPay,
  portions,
  recipes,
  secondsLeft,
  tidyPay,
  type FarmBasket,
} from '../farmstead.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { atRail } from '../simulation/farm-range.ts'
import { distance, type Point } from '../world.ts'
import { farmyard as yard } from '../worlds/starter/layout/sites.ts'
import { penFronts } from '../farm-solids.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './definition.ts'
import { farmPageAt, standReach } from './farm-stalls.ts'

export const yardActions = {
  'mend-bench': 'explicit',
  'sweep-leaves': 'explicit',
  'fill-troughs': 'explicit',
  'call-pen': 'explicit',
  'tend-pen': 'explicit',
  'feed-pen': 'explicit',
  'collect-pen': 'explicit',
  'pack-milk': 'explicit',
  'park-basket': 'explicit',
  'lift-basket': 'explicit',
  'deliver-basket': 'explicit',
  'fetch-basket': 'explicit',
  'finish-dish': 'explicit',
  'serve-dish': 'explicit',
  'clear-table': 'explicit',
  'take-peelings': 'explicit',
  'turn-peelings': 'explicit',
} as const satisfies InteractionPolicies
export type YardAction = keyof typeof yardActions
type Option = InteractionOption<YardAction>
export const penReach = 1.53
const sideLimit = 0.18
export const binReach = 1.83
export const tapReach = 1.6
const tableReach = 2.15
const basketReach = 1.75
const aimRadius = 0.78
const basketLift = 0.32
const wallReach = 1.35

export function onFarmFoot(player: Player) {
  return player.grounded && !player.truckSurface && !player.onBed && !player.casting && !player.charge
    && !player.swimming && !player.sleeping && !player.seat && player.sitting === undefined
}

function option(action: YardAction, at: Point, name: string, label: string, subject?: number, height = 1): Option {
  return { action, name, key: 'E', label, subject, at: aimedAt(at, height), radius: aimRadius }
}

function nearbyPen(player: Point) {
  return penFronts.findIndex((point) => player.x - point.x < sideLimit && distance(point, player) < penReach)
}

function penOption(state: Snapshot, index: number) {
  const pen = pens[index]
  const next = penStep(state.farmstead.herd[index], state.islandTime)
  const prompt = (action: YardAction, label: string) => option(action, penFronts[index], pen.name, label, index)
  if (next === 'rest' || next === 'dairy' || next === 'bottled') return
  if (!state.farmstead.herd[index].called) return prompt('call-pen', 'Call ' + pen.name + ' to the rail')
  if (!atRail(state.farmstead, index)) return
  if (next === 'prepare') return prompt('tend-pen', careTask(state.farmstead, index))
  if (next === 'feed') return prompt('feed-pen', pen.feed)
  if (next === 'collect') return prompt('collect-pen', pen.collect + ' · +' + carePay)
}

function atTable(state: Snapshot) {
  const { meal, scraps } = state.farmstead
  const prompt = (action: YardAction, label: string) => option(action, yard.table, 'Long table', label, meal?.dish)
  if (meal?.stage === 'plated') return prompt('serve-dish', 'Share ' + recipes[meal.dish].name.toLowerCase() + ' · +' + mealPay(state.farmstead, meal))
  if (meal?.stage === 'served') return prompt('clear-table', 'Clear the bowls and sort veg peelings · +' + tidyPay)
  if (scraps && !state.basket) return prompt('take-peelings', 'Take prep scraps back to the farm compost bin')
}

function basketOptions(basket: FarmBasket, state: Snapshot, player: Player): Option[] {
  const food = 'goods' in basket
  const destination = food ? 'For the Farmers Market behind the shop' : 'For the compost bin by the pump'
  if (carryingBasket(basket, player.id)) {
    if (food && farmPageAt(state, player) === 'stall')
      return [option('deliver-basket', yard.stall, 'Farmers market', 'Stock the pantry · +' + portions(basket.goods) * carriagePay)]
    if (!food && distance(player, yard.compost) < binReach)
      return [option('turn-peelings', yard.compost, 'Compost bin', 'Turn the peelings into the heap')]
    return [{ action: 'park-basket', name: 'Market basket', key: 'E', label: 'Set basket down · ' + destination }]
  }
  if ('parked' in basket) {
    if (distance(player, basket.parked) < basketReach)
      return [option('lift-basket', basket.parked, 'Market basket', 'Pick up basket · ' + destination, undefined, basketLift)]
    const home = food ? yard.bench : yard.table
    if (distance(player, home) < standReach)
      return [option('fetch-basket', home, 'Market basket', 'Recall the parked basket')]
  }
  return []
}

export function farmYardOptions(state: Snapshot, player: Player): Option[] {
  const farm = state.farmstead
  const options = state.basket ? basketOptions(state.basket, state, player) : []
  if (options.length) return options
  const index = nearbyPen(player)
  if (index >= 0) {
    const next = penOption(state, index)
    if (next) options.push(next)
  }
  if (distance(player, yard.bench) < standReach) {
    if (farm.finish === 'broken') options.push(option('mend-bench', yard.bench, 'Packing bench', 'Fit the loose slat · +' + mendPay))
    else {
      const bottle = farm.herd.findIndex((pen) => penStep(pen, state.islandTime) === 'bottled')
      if (bottle >= 0) options.push(option('pack-milk', yard.bench, 'Dairy cooler', 'Collect ' + pens[bottle].name + '’s chilled milk', bottle))
    }
  }
  if (distance(player, yard.compost) < binReach && !farm.swept)
    options.push(option('sweep-leaves', yard.compost, 'Compost bin', 'Sweep fallen leaves into the bin · +' + tidyPay))
  if (distance(player, yard.pump) < tapReach && dryPens(state).length)
    options.push(option('fill-troughs', yard.pump, 'Farm pump', 'Pump fresh water to the troughs'))
  if (distance(player, yard.table) < tableReach) {
    const next = atTable(state)
    if (next) options.push(next)
  }
  const meal = farm.meal
  if (meal?.stage === 'preparing' && state.islandTime >= meal.until && farmPageAt(state, player) === 'kitchen')
    options.push(option('finish-dish', yard.kitchen, 'Market kitchen', recipes[meal.dish].finish, meal.dish))
  return options
}

export function dryPens(state: Snapshot) {
  return state.farmstead.herd.filter((pen) => !pen.watered && penStep(pen, state.islandTime) !== 'rest')
}

const waterHint = 'Get water at the blue pump across the lane'

// Hints for a quiet station. No action key is shown while the crew waits.
export function farmHint(state: Snapshot, player: Player) {
  const farm = state.farmstead
  if (!farm || !onFarmFoot(player)) return
  const now = state.islandTime
  const i = nearbyPen(player)
  if (i >= 0) {
    const pen = farm.herd[i]
    const { name } = pens[i]
    const step = penStep(pen, now)
    if (pen.called && !atRail(farm, i)) return name + ' coming in · ' + (pen.watered ? 'Try another rail while you wait' : waterHint)
    if (step === 'water') return name + ' · ' + waterHint
    if (step === 'settle') return name + ' · Quiet time · Collect in ' + secondsLeft(state, pen.until!) + 's'
    if (step === 'dairy') return 'Milk with the dairy · Packing bench in ' + secondsLeft(state, pen.until!) + 's'
    if (step === 'bottled') return 'Milk ready · Collect at the packing bench north of the beds'
    if (step === 'rest') return name + ' resting · Next round in ' + secondsLeft(state, pen.until!) + 's'
  }
  if (distance(player, yard.pump) < tapReach) return 'Troughs topped up · Check the pens across the lane'
  if (distance(player, yard.compost) < binReach) {
    const curing = farm.heap.find((until) => now < until)
    if (curing) return 'Compost maturing · Next scoop in ' + secondsLeft(state, curing) + 's'
    return availableCompost(farm, now) ? 'Compost ready · Spread at a tilled bed' : 'Bring prep scraps from the long table'
  }
  if (player.z > yard.stall.z && distance(player, yard.sign) < wallReach) return 'Farmers market · Round the west corner for the kitchen'
  const { meal } = farm
  if (meal && farmPageAt(state, player) === 'kitchen') {
    if (meal.stage === 'preparing') return recipes[meal.dish].name + ' · Finish in ' + secondsLeft(state, meal.until) + 's'
    return meal.stage === 'plated' ? 'Share the dish at the long table' : 'Clear the long table for the next dish'
  }
  if (distance(player, yard.table) < tableReach) return 'Choose a dish at the market kitchen'
}
