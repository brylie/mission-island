import { farmVia, jobVia } from './farm-route.ts'
import { farmPlots, market, nearbyPlot } from './farm.ts'
import {
  availableCompost,
  bedSeedCost,
  careTask,
  foodNames,
  lunchSpecial,
  pens,
  penStep,
  onRack,
  platePay,
  portions,
  recipes,
  secondsLeft,
  stockList,
  suggestedDish,
  type Ingredient,
} from './farmstead.ts'
import { defaultInteraction, type Interaction, type InteractionAction } from './interaction-options.ts'
import { jobFor, waitsForSun } from './farm-week.ts'
import { nearestSpot, openSpots } from './interactions/farm-jobs.ts'
import type { Player, Snapshot } from './protocol.ts'
import { atRail } from './simulation/farm-range.ts'
import { bearingDegrees, compassName } from './spotting.ts'
import { daylight } from './weather.ts'
import { distance, spawns, type Point } from './world.ts'
import { produceCounter } from './worlds/starter/farm-order-sites.ts'
import { penFronts } from './farm-solids.ts'
import { farmyard as site } from './worlds/starter/layout/sites.ts'

const closeMetres = 2
const waiting = 2
const idle = 3

function stop(target: Point, line: string, priority = 0, action?: InteractionAction, approach = line) {
  return { target, line, priority, action, approach }
}

function bedJob(index: number, approach: string, line: string) {
  return stop(farmPlots[index], line, 0, undefined, approach)
}

function job(target: Point, action: InteractionAction, line: string) {
  return stop(target, line, 0, action)
}

function atPen(state: Snapshot, i: number) {
  const pen = state.farmstead.herd[i]
  const at = penFronts[i]
  const { name, feed, collect } = pens[i]
  const prepare = careTask(state.farmstead, i)
  const seconds = () => secondsLeft(state, pen.until!) + 's'
  const step = penStep(pen, state.islandTime)
  if (step !== 'rest' && step !== 'dairy' && step !== 'bottled') {
    if (!pen.called) return job(at, 'call-pen', 'Call ' + name + ' to the rail')
    if (!atRail(state.farmstead, i)) return pen.watered
      ? stop(at, name + ' coming in from the pasture', waiting)
      : job(site.pump, 'fill-troughs', 'Pump fresh water while you wait for ' + name)
  }
  if ((step === 'dairy' || step === 'bottled') && state.farmstead.finish === 'broken')
    return job(site.bench, 'mend-bench', 'Mend the bench to collect the milk')
  switch (step) {
    case 'prepare': return job(at, 'tend-pen', prepare)
    case 'feed': return job(at, 'feed-pen', feed)
    case 'water': return job(site.pump, 'fill-troughs', 'Fill the troughs with water at the blue pump')
    case 'settle': return stop(at, name + ' settling · Collect in ' + seconds(), waiting)
    case 'collect': return job(at, 'collect-pen', collect)
    case 'dairy': return stop(site.bench, name + '’s milk · Ready in ' + seconds(), waiting)
    case 'bottled': return job(site.bench, 'pack-milk', 'Chilled milk at the packing bench')
    case 'rest': return stop(at, name + ' resting · Come back in ' + seconds(), idle)
  }
}

function farmPay(state: Snapshot) {
  const farm = state.farmstead
  if (farm.finish === 'broken') return job(site.bench, 'mend-bench', 'Mend the packing bench for seed money')
  if (!farm.swept) return job(site.compost, 'sweep-leaves', 'Sweep leaves at the compost bin for seed money')
  if (farm.finish === 'repaired') return job(site.bench, 'farm-book', 'Paint the packing bench for seed money')
  if (portions(onRack(state)) && !state.basket) return job(site.bench, 'farm-book', 'Take the basket to earn delivery pay')
  return pens.map((_, i) => atPen(state, i)).sort((a, b) => a.priority - b.priority)[0]
}

function needCrop(state: Snapshot, player: Player, id: Ingredient) {
  const farm = state.farmstead
  const name = foodNames[id].toLowerCase()
  if (id === 'carrot' && player.goods.carrots) return job(site.bench, 'farm-book', 'Pack a pocket carrot at the bench')
  const planted = (stage: string) => state.farm.findIndex((s, i) => s === stage && farm.beds[i].crop === id)
  const ripe = planted('ripe')
  if (ripe >= 0) return job(farmPlots[ripe], 'harvest', 'Harvest ' + name)
  const water = planted('planted')
  const growing = planted('watered')
  if (water < 0 && growing >= 0) {
    const { hour } = state.weather
    const light = daylight(hour) > 0
    return stop(farmPlots[growing], foodNames[id] + (light ? ' growing · E when ripe' : ' · Growth resumes at sunrise'), waiting)
  }
  if (!player.inventory.includes('hoe')) return job(spawns[player.id], 'chest', 'Borrow tools at your cottage chest')
  if (water >= 0) return bedJob(water, 'Water ' + name, 'Water ' + name + ' with 3 then G')
  if (!(id === 'carrot' && player.seeds) && state.crewCoins < bedSeedCost) return farmPay(state)
  if (id === 'carrot' && !player.seeds) return stop(market, 'B · Buy a carrot seed at the front awning')
  const bed = state.farm.indexOf('tilled')
  if (bed >= 0) return bedJob(bed, 'Choose ' + name, 'B · Choose ' + name + ' at a tilled bed')
  const turf = state.farm.indexOf('grass')
  if (turf >= 0) return bedJob(turf, 'Till for ' + name, 'Till a bed with 2 then G for ' + name)
  const pick = state.farm.indexOf('ripe')
  if (pick >= 0) return job(farmPlots[pick], 'harvest', 'Harvest to make room for ' + name)
  const dry = state.farm.indexOf('planted')
  return dry >= 0 ? bedJob(dry, 'Water a bed', 'Water a bed with 3 then G') : stop(farmPlots[0], 'Harvest when ripe to make room for ' + name, waiting)
}

// At the edge of a counter the same key can still put the load down.
// Give directions until the host would accept the actual handoff.
function handoff(state: Snapshot, player: Player, action: 'deliver-basket' | 'turn-peelings' | 'unload-barrow', target: Point, approach: string) {
  const ready = defaultInteraction(state, player)
  return stop(target, ready?.action === action ? 'E · ' + ready.label : approach)
}

function nextStop(state: Snapshot, player: Player) {
  const { farmstead: farm, basket } = state
  const meal = farm.meal
  if (basket && 'parked' in basket) return job(basket.parked, 'lift-basket', 'Pick up the market basket')
  if (basket && 'carrier' in basket && player.id === basket.carrier) return 'goods' in basket
    ? handoff(state, player, 'deliver-basket', site.stall, 'Farmers Market · Green stripes behind the shop')
    : handoff(state, player, 'turn-peelings', site.compost, 'Bring the peelings to the compost bin')
  if (meal?.stage === 'served') return job(site.table, 'clear-table', 'Clear the long table')
  if (meal?.stage === 'plated') return job(site.table, 'serve-dish', 'Share lunch at the long table')
  if (meal) return state.islandTime < meal.until
    ? stop(site.kitchen, 'At the kitchen · Finish in ' + secondsLeft(state, meal.until) + 's')
    : job(site.kitchen, 'finish-dish', recipes[meal.dish].finish)
  if (farm.scraps && !basket) return job(site.table, 'take-peelings', 'Carry peelings back from the long table')
  const { needs } = recipes[suggestedDish(farm)]
  const missing = needs.filter((id) => !farm.pantry[id])
  if (!missing.length) return job(site.kitchen, 'farm-book', 'Cook at the Market Kitchen · Red stripes')
  const gather = missing.filter((id) => !farm.rack[id])
  if (gather.length) {
    const tasks = gather.map((id) => {
      const i = pens.findIndex((pen) => pen.product === id)
      return i < 0 ? needCrop(state, player, id) : atPen(state, i)
    })
    // Split a pair between beds and pens. Either can finish either job.
    if (player.id) tasks.reverse()
    return tasks.sort((a, b) => a.priority - b.priority)[0]
  }
  // A pickup reserves only the portions packed at that moment. A second
  // worker might be holding back a later harvest for the next basket.
  if (basket) {
    if ('goods' in basket && missing.every((id) => basket.goods[id]))
      return stop(site.stall, 'Meet your crewmate at the Farmers Market')
    return stop(site.bench, 'goods' in basket
      ? 'Next load at the bench · Your crewmate is taking the first basket to town'
      : 'Next load at the bench · Your crewmate is bringing back the peelings')
  }
  if (farm.finish === 'broken') return job(site.bench, 'mend-bench', 'Repair the bench north of the beds')
  return job(site.bench, 'farm-book', 'Take the basket from the packing bench')
}

// Include E only when that press actually reaches the task. Two beds
// can be within reach, as can the long table and a market counter.
function prompt(state: Snapshot, player: Player, work: ReturnType<typeof stop>, focus?: Interaction) {
  const { action, target, line } = work
  const bed = farmPlots.indexOf(target)
  if (bed >= 0 && nearbyPlot(player) !== bed) return { line: 'Bed ' + (bed + 1) + ' · ' + work.approach, approach: true }
  if (!action) return { line }
  const choice = focus ?? defaultInteraction(state, player)
  if (choice?.action === 'pack-milk' && target === site.bench) return { line: 'E · ' + choice.label }
  if (choice?.action === action && (action === 'chest' || (choice.at && distance(choice.at, target) === 0)))
    return { line: 'E · ' + line }
  return { line, approach: true }
}

function directions(state: Snapshot, player: Player, work: ReturnType<typeof stop>, title: string, detail: string, focus?: Interaction) {
  const via = work.action === 'odd-job' ? jobVia(player, work.target) : farmVia(player, work.target, work.action === 'lift-basket')
  const target = via?.target ?? work.target
  const metres = Math.round(distance(player, target))
  const hint = via ? { line: via.line, approach: true } : prompt(state, player, work, focus)
  const direction = compassName(bearingDegrees(player, target))
  const where = metres >= closeMetres ? metres + ' m ' + direction + ' · ' : hint.approach && metres ? 'Step ' + direction + ' · ' : ''
  return { target, card: { label: 'FARM TO TABLE', title, detail, instruction: where + hint.line } }
}

// Carrying a load makes the route visible even on a first visit. The
// regular card returns as soon as the player delivers or parks it.
export function carryDirections(state: Snapshot, player: Player) {
  const { basket, farmWork } = state
  if (basket && 'carrier' in basket && player.id === basket.carrier) {
    const food = 'goods' in basket
    return directions(state, player, nextStop(state, player), food ? 'Basket for Seabrook' : 'Back to the compost bin', (food ? stockList(basket.goods) : 'Kitchen peelings') + ' · E sets the basket down for a friend.')
  }
  if (farmWork.barrow?.handler === player.id && farmWork.progress.load) {
    return directions(state, player, handoff(state, player, 'unload-barrow', produceCounter, 'Bring the barrow to Ines’s produce counter'), 'Carrots for Ines', 'Follow the gold line to the front of Seabrook Market.')
  }
}

export function followLunch(state: Snapshot, player: Player, focus?: Interaction) {
  const farm = state.farmstead
  const recipe = recipes[farm.meal?.dish ?? suggestedDish(farm)]
  const detail = recipe.needs.map((id) => foodNames[id]).join(' + ') + ' · Work together or take it one step at a time.'
  return directions(state, player, nextStop(state, player), recipe.name, detail, focus)
}

// The nearest spot that still needs a hand, from anywhere on the island.
export function followJobs(state: Snapshot, player: Player, focus?: Interaction) {
  const { finish, swept, week } = state.farmstead
  const [next] = week.slate.filter((entry) => !waitsForSun(entry, week.day)).flatMap((entry) => {
    const spot = nearestSpot(entry, player)
    return spot ? [{ entry, ...spot }] : []
  }).sort((a, b) => distance(a.at, player) - distance(b.at, player))
  if (next) {
    const { name, press, place, pay, spotPlaces } = jobFor(next.entry.id)
    const left = openSpots(next.entry).length
    // Name the place until the job is underfoot. It helps more than a compass.
    const line = distance(player, next.at) < closeMetres ? press : spotPlaces?.[next.spot] ?? place
    return directions(state, player, job(next.at, 'odd-job', line), name, left + (left === 1 ? ' spot left' : ' spots left') + ' · +' + pay + ' coins', focus)
  }
  const first = finish === 'broken' || finish === 'repaired' || !swept
  const work = first ? farmPay(state) : job(site.slate, 'farm-book', 'Read the yard slate')
  return directions(state, player, work, first ? 'First farm jobs' : 'Today’s farm jobs are done', first ? 'Three small jobs open the yard.' : 'New ones go up at dawn. The animals and beds always have work.', focus)
}

export function lunchGuide(state: Snapshot) {
  const farm = state.farmstead
  const dish = suggestedDish(farm)
  const recipe = recipes[dish]
  const needs = recipe.needs.map((id) => foodNames[id]).join(' + ')
  const ready = availableCompost(farm, state.islandTime)
  const { basket } = state
  const goods = basket && 'goods' in basket ? stockList(basket.goods) : 'Peelings'
  const load = basket ? ('parked' in basket ? 'Parked basket' : 'On the way') + ' · ' + goods + '. ' : ''
  return {
    special: (lunchSpecial(farm) === undefined ? 'Every dish shared today · Next idea · ' : 'Lunch special · ') + recipe.name + ' · ' + needs + ' · +' + platePay(farm, dish) + ' crew coins at the table.',
    supplies: 'Packing bench · ' + (stockList(onRack(state)) || 'Empty') + '. ' + load + 'Pantry · ' + (stockList(farm.pantry) || 'Empty') + '. Finished compost × ' + ready + '.',
  }
}
