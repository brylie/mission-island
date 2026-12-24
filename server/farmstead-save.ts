import { formerFarm } from '../src/worlds/starter/layout/sites.ts'
import { validRange } from '../src/simulation/farm-range.ts'
import { meadow } from '../src/assets/geometry/pasture.ts'
import { farmPlots } from '../src/farm.ts'
import { farmWorks, firstWeek, jobSpots, oddJobs, trades } from '../src/farm-week.ts'
import { firstDishes, firstFarmstead, ingredients, pens, recipes, vegetables, type Farmstead } from '../src/farmstead.ts'

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const timestamp = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const quantity = (v: unknown) => timestamp(v) && Number.isSafeInteger(v)

const { x: formerWest, z: formerSouth } = formerFarm.meadow
// A save owns its row-major grass cells, headings and bell. Only the
// absolute positions change. Never clamp corrupt positions into the pen.
export function moveSavedFlock(life: unknown) {
  if (!record(life) || !record(life.pasture) || !Array.isArray(life.pasture.sheep)) return
  const sheep: unknown[] = life.pasture.sheep
  if (!sheep.every((s): s is { x: number, z: number } => record(s) && typeof s.x === 'number' && typeof s.z === 'number'
    && s.x >= formerWest && s.x <= formerWest + meadow.width && s.z >= formerSouth && s.z <= formerSouth + meadow.depth)) return
  for (const animal of sheep) {
    animal.x += meadow.x - formerWest
    animal.z += meadow.z - formerSouth
  }
}

function stock(v: unknown) {
  return record(v) && ingredients.every((key) => quantity(v[key]))
}

function validPen(v: unknown, i: number) {
  if (!record(v) || typeof v.watered !== 'boolean' || (v.called !== undefined && v.called !== true)
    || (v.yield !== undefined && (v.step !== 'dairy' || !quantity(v.yield)))) return false
  switch (v.step) {
    case 'rest': return !v.watered && timestamp(v.until)
    case 'dairy': return pens[i].product !== 'eggs' && v.watered && timestamp(v.until)
    case 'settle': return v.watered && timestamp(v.until)
    case 'water': return !v.watered && v.until === undefined
    case 'prepare': case 'feed': return v.until === undefined
    default: return false
  }
}

function validBed(v: unknown, stage: unknown) {
  if (!record(v) || !vegetables.some((key) => v.crop === key)
    || !(v.last === undefined || vegetables.some((key) => key === v.last))
    || !(v.dressed === undefined || v.dressed === true)) return false
  if (stage === 'grass') return v.crop === 'carrot' && !v.dressed
  return stage !== 'tilled' || v.crop === 'carrot'
}

function validMeal(v: unknown) {
  return v === undefined || (record(v) && typeof v.dish === 'number' && Number.isInteger(v.dish)
    && v.dish >= 0 && v.dish < recipes.length && timestamp(v.until) && (v.pay === undefined || quantity(v.pay))
    && (v.stage === 'preparing' || v.stage === 'plated' || v.stage === 'served'))
}

const listOf = (v: unknown, valid: (entry: unknown) => boolean) => Array.isArray(v) && v.every(valid)
const dayIndex = (v: unknown) => v === -1 || quantity(v)
const food = (v: unknown) => ingredients.some((id) => id === v)
const tins = [0, 1]
const colour = (v: unknown) => tins.some((tin) => tin === v)
const distinct = (list: unknown[]) => new Set(list).size === list.length

function validSlate(v: unknown) {
  return listOf(v, (job) => record(job) && oddJobs.some(({ id }) => id === job.id)
    && Array.isArray(job.done) && job.done.length === jobSpots && job.done.every((spot) => typeof spot === 'boolean'))
  && distinct((v as { id: unknown }[]).map(({ id }) => id))
}

// Everything the host drew at dawn: jobs, the wanted food and the hamper.
function validOffers({ slate, later, wanted, hamper }: Record<string, unknown>) {
  return validSlate(slate) && listOf(later, (id) => oddJobs.some((job) => job.id === id)) && distinct(later as unknown[])
    && (wanted === undefined || (record(wanted) && quantity(wanted.left) && (wanted.id === undefined || food(wanted.id))))
    && validHamper(hamper)
}

function validHamper(v: unknown) {
  if (v === undefined) return true
  if (!record(v) || !stock(v.needs) || !stock(v.given)) return false
  const needs = v.needs as Record<string, number>, given = v.given as Record<string, number>
  return ingredients.every((id) => given[id] <= needs[id])
}

function validWeek(v: unknown) {
  if (v === undefined) return true
  if (!record(v)) return false
  const { practice, coats } = v
  return quantity(v.seed) && dayIndex(v.day) && dayIndex(v.posted) && quantity(v.filled) && validOffers(v)
    && listOf(v.eaten, (dish) => quantity(dish) && (dish as number) < recipes.length)
    && Array.isArray(v.bond) && v.bond.length === pens.length && v.bond.every((care) => record(care) && quantity(care.rounds) && dayIndex(care.last) && quantity(care.today))
    && record(practice) && trades.every((trade) => quantity(practice[trade]))
    && listOf(v.works, (work) => farmWorks.some(({ id }) => id === work)) && distinct(v.works as unknown[])
    && colour(v.tin) && record(coats)
    && Object.entries(coats).every(([id, tin]) => oddJobs.some((job) => job.id === id && job.trade === 'paint') && colour(tin))
}

export function validFarmstead(v: unknown, plots: unknown) {
  if (v === undefined) return true
  return record(v) && Array.isArray(plots) && Array.isArray(v.beds) && v.beds.length === farmPlots.length
    && v.beds.every((bed, i) => validBed(bed, plots[i]))
    && validRange(v.range)
    && Array.isArray(v.herd) && v.herd.length === pens.length && v.herd.every(validPen)
    && ['broken', 'repaired', 'lagoon', 'marigold'].some((finish) => v.finish === finish)
    && typeof v.swept === 'boolean' && quantity(v.compost) && Array.isArray(v.heap) && v.heap.every(timestamp)
    && stock(v.rack) && stock(v.pantry) && quantity(v.scraps)
    && Array.isArray(v.served) && v.served.length >= firstDishes && v.served.length <= recipes.length && v.served.every(quantity)
    && validMeal(v.meal) && validWeek(v.week)
}

// A save from before the slate gets an empty week, and one from before
// a recipe gets a zero for it. The host draws the day on its next tick.
export function restoreFarmstead(saved?: Omit<Farmstead, 'week'> & { week?: Farmstead['week'] }): Farmstead {
  if (!saved) return firstFarmstead()
  const { week = firstWeek(pens.length), ...farm } = structuredClone(saved)
  return { ...farm, served: recipes.map((_, dish) => farm.served[dish] ?? 0), week }
}
