import {
  bottlingSeconds,
  carePay,
  carriagePay,
  carryingBasket,
  counterPrice,
  deadline,
  foodNames,
  ingredients,
  knowsDish,
  mendPay,
  paintPay,
  pens,
  mealPay,
  platePay,
  portions,
  prepSeconds,
  recipes,
  restedPen,
  salePrice,
  startSettling,
  tidyPay,
  turnCompost,
  type FarmBasket,
  type FarmEvent,
  type Farmstead,
  type Stock,
} from '../src/farmstead.ts'
import { recordCare, roundYield } from '../src/farm-week.ts'
import type { JobAction } from '../src/interactions/farm-jobs.ts'
import { dryPens, type YardAction } from '../src/interactions/farmstead.ts'
import { farmPageAt, type StallAction } from '../src/interactions/farm-stalls.ts'
import type { PlotAction } from '../src/interactions/work.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { barrowContains } from '../src/barrow.ts'
import { gateBlockers, solidTop } from '../src/gate-repair.ts'
import { canOccupyGround, isInsideTruck } from '../src/simulation/movement.ts'
import { walkingHeight, waterLevel } from '../src/terrain.ts'
import { distance, offset, type Point } from '../src/world.ts'
import { yardSolids } from '../src/yard-space.ts'
import { looseCargoTop } from './items.ts'
import { turnDay, weekHandlers } from './farm-week.ts'
import { plotInteractions } from './plot-interactions.ts'
import { stopPrimary, stowTool, type CrewBroadcast, type CrewMember } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

const gestureMs = 540

export type Receipt = (member: CrewMember, text: string, coins?: number, event?: FarmEvent, at?: Point, crew?: true) => void

function livestock(state: Snapshot, receipt: Receipt): InteractionHandlers<'fill-troughs' | 'call-pen' | 'tend-pen' | 'feed-pen' | 'collect-pen' | 'pack-milk'> {
  const farm = state.farmstead
  const { herd } = farm
  function nextRound(i: number) {
    if (herd[i].step === 'rest') herd[i] = { step: 'prepare', watered: false }
    return herd[i]
  }
  return {
    'call-pen'(member, i) {
      const pen = nextRound(i)
      pen.called = true
      receipt(member, pens[i].name + ' · Coming to the rail · ' + (pen.watered ? 'Check the next bay' : 'Top up the troughs at the farm pump'))
    },
    'fill-troughs'(member) {
      for (const ready of dryPens(state)) {
        const i = herd.indexOf(ready)
        const pen = nextRound(i)
        pen.watered = true
        if (pen.step === 'water') startSettling(farm, i, state)
      }
      receipt(member, 'Fresh water at the pens · Check the hay racks and nest', 0, 'pump')
    },
    'tend-pen'(member, i) {
      const pen = herd[i]
      pen.step = 'feed'
      delete pen.until
      receipt(member, pens[i].name + ' · ' + pens[i].feed)
    },
    'feed-pen'(member, i) {
      const pen = herd[i]
      startSettling(farm, i, state)
      receipt(member, pens[i].name + (pen.watered ? ' settling in · Try another pen' : ' · Use the blue pump across the lane'), 0, pens[i].id)
    },
    'collect-pen'(member, i) {
      const id = pens[i].product
      const count = roundYield(farm, i, id === 'eggs', state.dayMinutes)
      recordCare(farm, i, state.dayMinutes)
      if (id === 'eggs') {
        farm.rack.eggs += count
        herd[i] = restedPen(state)
        receipt(member, 'Eggs × ' + count + ' on the packing bench · The hens are resting', carePay)
      }
      else {
        herd[i] = { step: 'dairy', watered: true, until: deadline(state, bottlingSeconds), ...(count > 1 && { yield: count }) }
        receipt(member, 'The dairy will pasteurise and chill the milk · Collect at the packing bench', carePay)
      }
    },
    'pack-milk'(member, i) {
      const id = pens[i].product
      const count = herd[i].yield ?? 1
      farm.rack[id] += count
      herd[i] = restedPen(state)
      receipt(member, foodNames[id] + ' × ' + count + ' ready to pack · Chilled and pasteurised', 0, 'bottle')
    },
  }
}

function takeBasket(state: Snapshot, member: CrewMember, load: { goods: Stock } | { peelings: number }) {
  stopPrimary(member)
  stowTool(member)
  member.player.casting = null
  state.basket = { carrier: member.player.id, ...load }
}

const basketClearance = 0.49
const armReach = 0.87
const levelGround = 0.26
function setDown(state: Snapshot, player: Player) {
  const furniture = [...yardSolids(state), ...gateBlockers(state)]
  const vehicles = [state.truck, ...Object.values(state.vehicles)]
  const cart = state.farmWork.barrow
  const options = [offset(player, 0, armReach), offset(player, armReach, 0), offset(player, -armReach, 0), offset(player, 0, -armReach)]
  return options.find((p) => canOccupyGround(p, basketClearance, waterLevel)
    && Math.abs(walkingHeight(p) - player.y) < levelGround
    && solidTop(furniture, p, basketClearance) === -Infinity
    && looseCargoTop(state.items, p, basketClearance) === -Infinity
    && !vehicles.some((vehicle) => isInsideTruck(vehicle, p, basketClearance))
    && (!cart || !barrowContains(cart, p, basketClearance))
    && state.players.every((other) => !other.connected || distance(p, other) > basketClearance))
}

function basketHandlers(state: Snapshot, receipt: Receipt, returnBasket: (id: number) => void): InteractionHandlers<'take-basket' | 'take-peelings' | 'lift-basket' | 'park-basket' | 'fetch-basket' | 'deliver-basket' | 'turn-peelings'> {
  const farm = state.farmstead
  const contents = (basket: FarmBasket) => 'goods' in basket ? { goods: basket.goods } : { peelings: basket.peelings }
  return {
    'take-basket'(member) {
      takeBasket(state, member, { goods: { ...farm.rack } })
      receipt(member, 'Follow the gold lights to the Farmers Market behind the Seabrook shop')
    },
    'take-peelings'(member) {
      takeBasket(state, member, { peelings: farm.scraps })
      receipt(member, 'Take the peelings to the compost bin just south of the farm pump')
    },
    'park-basket'(member) {
      const parked = setDown(state, member.player)
      if (!parked) return receipt(member, 'Step onto open ground to set down the basket')
      state.basket = { parked, ...contents(state.basket!) }
      receipt(member, 'Basket down · Either of you can pick it up')
    },
    'lift-basket'(member) {
      takeBasket(state, member, contents(state.basket!))
    },
    'fetch-basket'(member) {
      returnBasket(member.player.id)
    },
    'deliver-basket'(member) {
      const basket = state.basket!
      if (!('goods' in basket)) return
      for (const id of ingredients) {
        farm.rack[id] -= basket.goods[id]
        farm.pantry[id] += basket.goods[id]
      }
      delete state.basket
      receipt(member, 'Pantry stocked · Cook next door or sell surplus here', portions(basket.goods) * carriagePay, 'deliver')
    },
    'turn-peelings'(member) {
      const basket = state.basket!
      if (!('peelings' in basket)) return
      turnCompost(farm, state, basket.peelings)
      farm.scraps -= basket.peelings
      delete state.basket
      receipt(member, 'Peelings turned · Spread finished compost on a tilled bed')
    },
  }
}

function kitchenHandlers(state: Snapshot, receipt: Receipt): InteractionHandlers<'start-dish' | 'finish-dish' | 'serve-dish' | 'clear-table' | 'sell-portion'> {
  const farm = state.farmstead
  return {
    'sell-portion'(member, i) {
      const id = ingredients[i]
      const { wanted } = farm.week
      const price = salePrice(farm, id)
      farm.pantry[id]--
      if (wanted && price > counterPrice(id)) wanted.left--
      receipt(member, foodNames[id] + ' sold at Seabrook', price)
    },
    'start-dish'(member, dish) {
      for (const id of recipes[dish].needs) farm.pantry[id]--
      farm.meal = { dish, stage: 'preparing', until: deadline(state, prepSeconds), pay: platePay(farm, dish) }
      receipt(member, recipes[dish].start + ' · Stay by the stove to finish', 0, 'chop')
    },
    'finish-dish'(member, dish) {
      farm.meal!.stage = 'plated'
      receipt(member, recipes[dish].taste + ' Share it at the long table.', 0, 'stir')
    },
    'serve-dish'(member, dish) {
      const pay = mealPay(farm, farm.meal!)
      farm.meal!.stage = 'served'
      farm.served[dish]++
      if (!farm.week.eaten.includes(dish)) farm.week.eaten.push(dish)
      receipt(member, recipes[dish].guest, pay)
    },
    'clear-table'(member) {
      delete farm.meal
      farm.scraps++
      receipt(member, 'Table clear · Take the prep scraps back to the farm', tidyPay, 'clear')
    },
  }
}

const cookbook = (farm: Farmstead) => new Set(recipes.filter((_, dish) => knowsDish(farm, dish)).map(({ name }) => name))

// All prices, subjects and available actions were checked against this
// member's current options by createInteractions, including hidden menu rows.
export function createFarmstead(state: Snapshot, growth: number[], notify: CrewBroadcast, clock: () => number, random = Math.random) {
  const farm = state.farmstead
  let serial = 0
  let known = cookbook(farm)
  const receipt: Receipt = (member, text, coins = 0, event, at, crew) => {
    member.reachUntil = clock() + gestureMs
    state.crewCoins += coins
    const cause = event && { event, serial: ++serial, ...(at && { at: { x: at.x, z: at.z } }) }
    // The deed that earned a recipe also announces it to the whole crew.
    const before = known
    known = cookbook(farm)
    const learned = [...known].filter((name) => !before.has(name))
    notify({ type: 'farm-news', actor: member.player.id, text, coins, cause, ...(crew && { crew }), ...(learned.length && { learned }) })
  }

  function returnBasket(id: number) {
    delete state.basket
    notify({ type: 'farm-news', actor: id, returned: true, text: 'Basket returned · Pack the load again at its starting point', coins: 0 })
  }
  function recover(id: number) {
    if (carryingBasket(state.basket, id)) returnBasket(id)
  }

  const interactions = {
    ...plotInteractions(state, growth, receipt),
    ...livestock(state, receipt),
    ...basketHandlers(state, receipt, returnBasket),
    ...kitchenHandlers(state, receipt),
    ...weekHandlers(state, receipt),
    'farm-book'(member) {
      const page = farmPageAt(state, member.player)
      if (page) member.notify?.({ type: 'farm-book', page })
    },
    'mend-bench'(member) {
      farm.finish = 'repaired'
      receipt(member, 'Packing bench mended · Pick a colour or pack the basket', mendPay, 'repair')
    },
    'paint-bench'(member, colour) {
      farm.finish = colour ? 'marigold' : 'lagoon'
      receipt(member, 'Packing bench painted · ' + (colour ? 'Marigold yellow' : 'Lagoon blue'), paintPay)
    },
    'pack-carrot'(member) {
      member.player.goods.carrots--
      farm.rack.carrot++
      receipt(member, 'One carrot on the shared rack')
    },
    'sweep-leaves'(member) {
      farm.swept = true
      turnCompost(farm, state, 1)
      receipt(member, 'Leaves in the compost bin · Watch for dark, crumbly compost', tidyPay, 'sweep')
    },
  } satisfies InteractionHandlers<YardAction | JobAction | StallAction | PlotAction>

  function tick(player: Player) {
    if (player.swimming || player.truckSurface || player.onBed) recover(player.id)
  }
  return { interactions, recover, tick, turnDay: () => void turnDay(state, random) }
}
