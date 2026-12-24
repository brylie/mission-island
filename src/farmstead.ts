import { firstRange, type FarmAnimal } from './simulation/farm-range.ts'
import { firstWeek, has, jobsDone, settleRate, type FarmWeek } from './farm-week.ts'
import { farmPlots, type PlotStage } from './farm.ts'
import type { Point } from './world.ts'
import { calendarRate } from './weather.ts'

export const vegetables = ['carrot', 'peas', 'squash'] as const
export const ingredients = [...vegetables, 'milk', 'goatMilk', 'eggs'] as const
export type Vegetable = typeof vegetables[number]
export type Ingredient = typeof ingredients[number]
export type FarmEvent = 'cow' | 'goat' | 'hen' | 'repair' | 'pump' | 'clear' | 'chop' | 'stir' | 'deliver' | 'bottle' | 'sweep'
export type Stock = Record<Ingredient, number>
export const foodNames: Record<Ingredient, string> = {
  carrot: 'Carrot',
  peas: 'Peas',
  squash: 'Squash',
  milk: 'Cow’s milk',
  goatMilk: 'Goat’s milk',
  eggs: 'Eggs',
}
export const cropNames: Record<Vegetable, string> = { carrot: 'Carrots', peas: 'Peas', squash: 'Squash' }
export const bedSeedCost = 1
export const harvestPay = 1
export const carePay = 1
export const carriagePay = 1
export const mendPay = 2
export const paintPay = 1
export const tidyPay = 1
const carrotValue = 2
export const counterPrice = (id: Ingredient) => id === 'carrot' ? carrotValue : 1
const wantedBonus = 1

// Ines pays a little more for a few portions of the day’s wanted food.
// Market day extends that to every ingredient.
export function salePrice({ week: { wanted } }: Farmstead, id: Ingredient) {
  const extra = wanted && wanted.left > 0 && (!wanted.id || wanted.id === id)
  return counterPrice(id) + (extra ? wantedBonus : 0)
}
const rotationRate = 1.35
const enrichedYield = 2
const compostSeconds = 36
const coveredHeap = 0.5
const shelteredRate = 1.25
export const bottlingSeconds = 8
const restSeconds = 90
const cowSeconds = 16
const goatSeconds = 13
const henSeconds = 10

// Saves store an animal by its place in this list. Add new ones at the end.
export const pens = [
  { id: 'cow', name: 'Clover', species: 'Cow', prepare: 'Brush Clover’s coat', more: ['Check Clover’s hooves', 'Fork out Clover’s old bedding'], feed: 'Fill Clover’s hay rack', collect: 'Help the dairy crew milk Clover', product: 'milk', seconds: cowSeconds },
  { id: 'goat', name: 'Bramble', species: 'Goat', prepare: 'Lay fresh straw for Bramble', more: ['Scrub Bramble’s manger', 'Brush burrs from Bramble’s coat'], feed: 'Hang leafy browse for Bramble', collect: 'Help the dairy crew milk Bramble', product: 'goatMilk', seconds: goatSeconds },
  { id: 'hen', name: 'Poppy & Dot', species: 'Hens', prepare: 'Refresh the hens’ nest straw', more: ['Rake the hens’ dust bath', 'Scrape the perch clean'], feed: 'Top up the hens’ feed', collect: 'Gather the eggs', product: 'eggs', seconds: henSeconds },
] as const

// The morning job at each pen changes from day to day.
export function careTask({ week }: Farmstead, pen: number) {
  const { prepare, more } = pens[pen]
  const jobs = [prepare, ...more]
  return jobs[Math.max(0, week.day) % jobs.length]
}

export interface Bed {
  crop: Vegetable
  last?: Vegetable
  dressed?: boolean
}

export interface Pen {
  step: 'prepare' | 'feed' | 'water' | 'settle' | 'dairy' | 'rest'
  called?: true
  watered: boolean
  until?: number
  // Portions waiting at the dairy, when a calm animal gave more than one.
  yield?: number
}

export type Finish = 'broken' | 'repaired' | 'lagoon' | 'marigold'
export interface Meal {
  dish: number
  stage: 'preparing' | 'plated' | 'served'
  until: number
  // Agreed when the cook starts. A lesson or a new dawn cannot lower it.
  pay?: number
}

export interface Farmstead {
  beds: Bed[]
  herd: Pen[]
  range: FarmAnimal[]
  finish: Finish
  swept: boolean
  compost: number
  heap: number[]
  rack: Stock
  pantry: Stock
  scraps: number
  served: number[]
  meal?: Meal
  week: FarmWeek
}

// A load reserves a slice of the source stock. Debit it only on delivery.
// A restart can forget this live claim without losing or duplicating food.
export type FarmBasket = ({ carrier: number } | { parked: Point })
  & ({ goods: Stock } | { peelings: number })

export function carryingBasket(basket: FarmBasket | undefined, id: number) {
  return basket && 'carrier' in basket && basket.carrier === id
}

export function emptyStock(): Stock {
  return { carrot: 0, peas: 0, squash: 0, milk: 0, goatMilk: 0, eggs: 0 }
}

export function portions(stock: Stock) {
  return ingredients.reduce((sum, id) => sum + stock[id], 0)
}

// The host keeps reserved portions in the save until handoff. The
// packing bench and guide should only show what is still in the trays.
export function onRack({ farmstead, basket }: { farmstead: Farmstead, basket?: FarmBasket }) {
  if (!basket || !('goods' in basket)) return farmstead.rack
  const free = { ...farmstead.rack }
  for (const id of ingredients) free[id] -= basket.goods[id]
  return free
}

export function stockList(stock: Stock) {
  return ingredients.filter((id) => stock[id]).map((id) => foodNames[id] + ' × ' + stock[id]).join(' · ')
}

export function rotates(bed: Bed, crop = bed.crop) {
  return Boolean(bed.last && bed.last !== crop)
}

export function growthRate(farm: Farmstead | undefined, plot: number) {
  if (!farm) return 1
  return (rotates(farm.beds[plot]) ? rotationRate : 1) * (has(farm, 'windbreak') ? shelteredRate : 1)
}

export function cropYield(bed: Bed) {
  return bed.dressed ? enrichedYield : 1
}

type Clock = { islandTime: number, dayMinutes?: number }
export const deadline = (state: Clock, seconds: number) => state.islandTime + seconds * calendarRate(state.dayMinutes)
export const secondsLeft = (state: Clock, until: number) => Math.ceil(Math.max(0, until - state.islandTime) / calendarRate(state.dayMinutes))

export function penStep(pen: Pen, now: number) {
  if (pen.until !== undefined && now >= pen.until) {
    if (pen.step === 'dairy') return 'bottled'
    return pen.step === 'rest' ? 'prepare' : 'collect'
  }
  return pen.step
}

export function startSettling(farm: Farmstead, index: number, clock: Clock) {
  const pen = farm.herd[index]
  pen.step = pen.watered ? 'settle' : 'water'
  if (pen.watered) pen.until = deadline(clock, pens[index].seconds * settleRate(farm, index))
}

export function restedPen(clock: Clock): Pen {
  return { step: 'rest', watered: false, until: deadline(clock, restSeconds) }
}

export function availableCompost(farm: Farmstead, now: number) {
  return farm.compost + farm.heap.filter((until) => now >= until).length
}

// Only unfinished batches need dates. New peelings never speed up or
// delay the batches that are already breaking down.
export function turnCompost(farm: Farmstead, clock: Clock, fresh = 0) {
  farm.compost = availableCompost(farm, clock.islandTime)
  farm.heap = farm.heap.filter((until) => until > clock.islandTime)
  for (let i = 0; i < fresh; i++) farm.heap.push(deadline(clock, compostSeconds * (has(farm, 'lid') ? coveredHeap : 1)))
}

export function firstFarmstead(): Farmstead {
  return {
    beds: farmPlots.map(() => ({ crop: 'carrot' })),
    range: firstRange(),
    herd: pens.map(() => ({ step: 'prepare', watered: false })),
    finish: 'broken',
    swept: false,
    compost: 0,
    heap: [],
    scraps: 0,
    rack: emptyStock(),
    pantry: emptyStock(),
    served: recipes.map(() => 0),
    week: firstWeek(pens.length),
  }
}

// Two rows show how a crop looks when it is ready. Seed an island only
// once. An older save owns every plot, even if a bed happens to be empty.
export function openingGarden(legacy = false) {
  const farm = farmPlots.map((): PlotStage => 'grass')
  const farmstead = firstFarmstead()
  if (!legacy) {
    const planting = ['peas', 'squash'] as const
    for (const [i, crop] of planting.entries()) {
      const row = farm.length - planting.length + i
      farm[row] = 'ripe'
      farmstead.beds[row].crop = crop
    }
  }
  return { farm, farmstead }
}

// What a crew does before a neighbour teaches each later dish.
const soupDishes = 4
const custardRounds = 3
const dumplingJobs = 12
const tartRounds = 9
const loafHampers = 2
const pieHampers = 3

// Saves store a dish by its place in this list. Add new ones at the end.
export const recipes = [
  { name: 'Green pea soup', needs: ['peas', 'milk'], start: 'Simmer the peas', finish: 'Blend in the milk', taste: 'The peas give it colour. A swirl of milk makes it silky.', guest: 'Ines saves a bowl for the early shift.', note: 'Ines swirls in milk for a silky finish. The milk adds calcium to the soup.' },
  { name: 'Golden squash mash', needs: ['squash', 'goatMilk'], start: 'Roast the squash', finish: 'Mash with goat’s milk', taste: 'Sweet roasted squash with a tangy finish.', guest: 'Bram comes back with an empty bowl.', note: 'Bram likes the sweet edges of roasted squash. A splash of goat’s milk loosens the mash.' },
  { name: 'Garden frittata', needs: ['peas', 'eggs'], start: 'Shell the peas', finish: 'Fold into beaten eggs and bake', taste: 'Little pops of green in a golden, protein-rich slice.', guest: 'Mara packs a slice for the docks.', note: 'Mara can eat a slice on the pier. The eggs hold the little peas in place and add protein.' },
  { name: 'Three colours stew', needs: ['carrot', 'peas', 'squash'], start: 'Dice the roots and squash', finish: 'Stir in the peas and simmer', taste: 'The squash thickens the pot. The peas go in last.', guest: 'Tove sets another place for the book club.', note: 'Tove saves the peas for last so they stay bright. All three vegetables bring fibre to the bowl.' },
  { name: 'Carrot and squash soup', needs: ['carrot', 'squash', 'milk'], start: 'Soften the carrots and squash', finish: 'Purée with a cup of milk', taste: 'Deep orange, sweet and smooth.', guest: 'Ines asks for the pan to be scraped.', note: 'Carrots contain beta-carotene. The body can turn it into vitamin A.', lesson: { by: 'dishes', need: soupDishes, from: 'Ines', task: 'Share each of the first four dishes' } },
  { name: 'Baked custard', needs: ['milk', 'eggs'], start: 'Warm the milk', finish: 'Whisk in the eggs and bake gently', taste: 'Just set, with a small wobble in the middle.', guest: 'Mara eats it standing up, straight from the oven.', note: 'Egg proteins set as they warm. Too much heat squeezes the water out, so Mara bakes it gently.', lesson: { by: 'cow', need: custardRounds, from: 'Mara', task: 'Give Clover ' + custardRounds + ' rounds of care' } },
  { name: 'Squash dumplings', needs: ['squash', 'eggs'], start: 'Mash the roasted squash', finish: 'Bind with egg and poach', taste: 'Soft little pillows, sweet with roasted squash.', guest: 'Bram counts out a fair share for everyone.', note: 'Bram adds a little flour. The egg sets as it cooks and holds the mash together.', lesson: { by: 'jobs', need: dumplingJobs, from: 'Bram', task: 'Finish ' + dumplingJobs + ' farm jobs' } },
  { name: 'Pea and curd tart', needs: ['peas', 'goatMilk', 'eggs'], start: 'Curdle and drain the goat’s milk', finish: 'Fill the tart and bake', taste: 'Sharp white curd under sweet peas.', guest: 'Kit wants the recipe for the workshop wall.', note: 'A spoon of lemon curdles hot milk. Kit drains off the whey and keeps the soft curd.', lesson: { by: 'goat', need: tartRounds, from: 'Kit', task: 'Give Bramble ' + tartRounds + ' rounds of care' } },
  { name: 'Carrot loaf', needs: ['carrot', 'eggs', 'milk'], start: 'Grate the carrots', finish: 'Fold together and bake', taste: 'Moist, spiced and gone by mid-afternoon.', guest: 'Tove hides one slice for later.', note: 'Grated carrot holds water. Tove’s loaf stays moist for days.', lesson: { by: 'hampers', need: loafHampers, from: 'Tove', task: 'Fill ' + loafHampers + ' market hampers' } },
  { name: 'Harvest pie', needs: ['carrot', 'peas', 'squash', 'eggs'], start: 'Layer the vegetables', finish: 'Glaze with egg and bake', taste: 'Every bed on the farm in a single slice.', guest: 'Wren cuts it into very exact triangles.', note: 'Wren slices the slowest vegetables thinnest, so everything is tender at once.', lesson: { by: 'hampers', need: pieHampers, from: 'Wren', task: 'Fill ' + pieHampers + ' market hampers' } },
] as const satisfies readonly Recipe[]

interface Lesson { by: 'dishes' | 'cow' | 'goat' | 'jobs' | 'hampers', need: number, from: string, task: string }
interface Recipe { name: string, needs: readonly Ingredient[], start: string, finish: string, taste: string, guest: string, note: string, lesson?: Lesson }

const firstPlateBonus = 2
const kitchenPay = 1
export const prepSeconds = 5

const cookbook: readonly Recipe[] = recipes
export const firstDishes = cookbook.filter(({ lesson }) => !lesson).length
export const lessonFor = (dish: number) => cookbook[dish].lesson

// Neighbours teach a dish once the farm has earned it. Every count here
// only goes up, so a crew never forgets a recipe and none needs saving.
export function lessonProgress(farm: Farmstead, { by }: Lesson) {
  switch (by) {
    case 'dishes': return farm.served.slice(0, firstDishes).filter(Boolean).length
    case 'cow': return farm.week.bond[0].rounds
    case 'goat': return farm.week.bond[1].rounds
    case 'jobs': return jobsDone(farm)
    case 'hampers': return farm.week.filled
  }
}

export function knowsDish(farm: Farmstead, dish: number) {
  const lesson = lessonFor(dish)
  return !lesson || lessonProgress(farm, lesson) >= lesson.need
}

const leastServed = (farm: Farmstead, dishes: number[]) => dishes.sort((a, b) => farm.served[a] - farm.served[b])[0]
const knownDishes = (farm: Farmstead) => recipes.map((_, dish) => dish).filter((dish) => knowsDish(farm, dish))

// Each known dish can be the special once a day. The one shared least
// goes first. After a full round the board stays empty until dawn.
export function lunchSpecial(farm: Farmstead): number | undefined {
  return leastServed(farm, knownDishes(farm).filter((dish) => !farm.week.eaten.includes(dish)))
}
export const suggestedDish = (farm: Farmstead) => lunchSpecial(farm) ?? leastServed(farm, knownDishes(farm))

export function platePay(farm: Farmstead, dish: number) {
  const value = recipes[dish].needs.reduce((sum, id) => sum + counterPrice(id), 0)
  return value + kitchenPay + Number(has(farm, 'benches')) + (farm.week.eaten.includes(dish) ? 0 : firstPlateBonus)
}
export const mealPay = (farm: Farmstead, { dish, pay = 0 }: Meal) => Math.max(pay, platePay(farm, dish))
