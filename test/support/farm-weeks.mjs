// Plays weeks of farm work in seconds. The rules, prices, prompts and
// animals are the host's own. Only the walking is estimated, from the
// timed runs in docs/playtests/findings.md.
import { createFarmstead } from '../../server/farmstead.ts'
import { createGame } from '../../server/game.ts'
import { advanceIsland } from '../../server/island-clock.ts'
import { farmPlots } from '../../src/farm.ts'
import { farmWorks, has, tradePractice, waitsForSun } from '../../src/farm-week.ts'
import { bedSeedCost, ingredients, knowsDish, onRack, portions, recipes } from '../../src/farmstead.ts'
import { penFronts } from '../../src/farm-solids.ts'
import { nearestSpot, oddJobOption } from '../../src/interactions/farm-jobs.ts'
import { farmYardOptions } from '../../src/interactions/farmstead.ts'
import { stallOptions } from '../../src/interactions/farm-stalls.ts'
import { plotInteractions } from '../../src/interactions/work.ts'
import { stepRange, stockStep } from '../../src/simulation/farm-range.ts'
import { nextDawn, isNight } from '../../src/weather.ts'
import { distance } from '../../src/world.ts'
import { farmyard as yard } from '../../src/worlds/starter/layout/sites.ts'
import { player } from './game-harness.mjs'

const copy = (value) => JSON.parse(JSON.stringify(value))
const metresPerSecond = 8
const laneSeconds = 30.8
const pressSeconds = 1.2
const inTown = (point) => point.z < 40
const market = { x: yard.stall.x, z: yard.stall.z - 1.45 }
const kitchen = { x: yard.kitchen.x, z: yard.kitchen.z - 1.45 }
const table = { x: yard.table.x, z: yard.table.z + 1.4 }
const bench = { x: yard.bench.x, z: yard.bench.z - 1.39 }
const compost = { x: yard.compost.x + 1.32, z: yard.compost.z }
const pump = { x: yard.pump.x + 1.23, z: yard.pump.z }
const slate = { x: yard.slate.x, z: yard.slate.z - 1.4 }
const front = (i) => ({ x: penFronts[i].x - 0.79, z: penFronts[i].z })

export function farmWeeks({ dayMinutes = 60, days = 14, crew = 1, seed = 0.42, chores = true, prepare = () => {} } = {}) {
  const state = copy(createGame().tick())
  state.dayMinutes = dayMinutes
  prepare(state)
  const growth = farmPlots.map(() => 0)
  const log = []
  let today
  const members = Array.from({ length: crew }, (_, id) => ({ player: player(id, front(id)), busyUntil: 0, basket: false }))
  state.players = members.map((m) => m.player)
  const farm = createFarmstead(state, growth, (news) => {
    if (news.type !== 'farm-news') return
    if (news.coins > 0) today.earned += news.coins
    else today.spent -= news.coins
  }, () => 0, () => seed)

  let real = 0
  // One press through the same options the host checks.
  function press(member, action, subject) {
    const options = [...farmYardOptions(state, member.player), ...stallOptions(state, member.player), ...plotInteractions(state, member.player), ...oddJobOption(state, member.player)]
    const option = options.find((o) => o.action === action && (subject === undefined || o.subject === subject))
    if (!option) return false
    farm.interactions[action](member, option.subject ?? -1)
    today.acts[action] = (today.acts[action] ?? 0) + 1
    member.busyUntil = real + pressSeconds
    return true
  }
  const can = (member, at, action, subject) => {
    const ghost = { ...member.player, ...at }
    return [...farmYardOptions(state, ghost), ...stallOptions(state, ghost), ...plotInteractions(state, ghost), ...oddJobOption(state, ghost)]
      .some((o) => o.action === action && (subject === undefined || o.subject === subject))
  }
  function go(member, at) {
    const gap = distance(member.player, at)
    if (gap < 0.1) return false
    member.busyUntil = real + (inTown(member.player) === inTown(at) ? gap / metresPerSecond : laneSeconds)
    Object.assign(member.player, at)
    return true
  }
  // Walk there, then press on a later turn.
  const act = (member, at, action, subject) => can(member, at, action, subject) && (go(member, at) || press(member, action, subject))

  function hoeOrWater(member) {
    for (const [from, to] of [['planted', 'watered'], ['grass', 'tilled']]) {
      const plot = state.farm.indexOf(from)
      if (plot < 0 || (from === 'grass' && state.crewCoins < bedSeedCost)) continue
      if (go(member, farmPlots[plot])) return true
      state.farm[plot] = to
      if (to === 'watered') growth[plot] = 0
      today.acts[to] = (today.acts[to] ?? 0) + 1
      member.busyUntil = real + pressSeconds
      return true
    }
  }
  // Pairs take the open spots from opposite ends of the list.
  function oddJob(member) {
    if (!chores) return
    const here = inTown(member.player)
    const jobs = state.farmstead.week.slate.filter((job) => !waitsForSun(job, state.farmstead.week.day)).map((job) => nearestSpot(job, member.player)).filter((spot) => spot && inTown(spot.at) === here)
    const next = jobs.at(member.player.id ? -1 : 0)
    return next && act(member, next.at, 'odd-job')
  }
  function invest(member) {
    if (!chores) return
    const { farmstead } = state
    const i = farmWorks.findIndex(({ id, price, practice, trade }) => !has(farmstead, id) && state.crewCoins >= price && tradePractice(farmstead, trade) >= practice)
    return i >= 0 && act(member, slate, 'buy-work', i)
  }
  function sow(member) {
    const plot = state.farm.indexOf('tilled')
    if (plot < 0) return
    if (act(member, farmPlots[plot], 'spread-compost', plot)) return true
    const count = (id) => state.farm.filter((s, i) => s !== 'grass' && s !== 'tilled' && state.farmstead.beds[i].crop === id).length
    const wantsCarrot = member.player.seeds && count('carrot') < 1
    if (wantsCarrot && act(member, farmPlots[plot], 'plant', plot)) return true
    return act(member, farmPlots[plot], count('peas') <= count('squash') ? 'sow-peas' : 'sow-squash', plot)
  }
  function farmTurn(member) {
    const holding = state.basket && state.basket.carrier === member.player.id
    if (holding && 'peelings' in state.basket) return act(member, compost, 'turn-peelings')
    if (holding) return act(member, market, 'deliver-basket')
    if (oddJob(member) || invest(member)) return true
    for (const [at, action] of [[bench, 'pack-carrot'], [bench, 'mend-bench'], [compost, 'sweep-leaves'], [bench, 'paint-bench'], [bench, 'pack-milk'], [pump, 'fill-troughs']])
      if (act(member, at, action)) return true
    if (portions(onRack(state)) >= 12) return act(member, bench, 'take-basket')
    const from = member.player.id % penFronts.length
    for (let k = 0; k < penFronts.length; k++) {
      const i = (from + k) % penFronts.length
      for (const action of ['call-pen', 'tend-pen', 'feed-pen', 'collect-pen']) if (act(member, front(i), action, i)) return true
    }
    const ripe = state.farm.indexOf('ripe')
    if (ripe >= 0) return act(member, farmPlots[ripe], 'harvest', ripe)
    if (sow(member) || hoeOrWater(member)) return true
    if (portions(onRack(state)) >= 6) return act(member, bench, 'take-basket')
  }
  // Hold back what the open hamper still needs.
  const keep = (id) => {
    const { hamper } = state.farmstead.week
    return chores && hamper ? hamper.needs[id] - hamper.given[id] : 0
  }
  function townTurn(member) {
    const { farmstead } = state
    if (state.basket?.carrier === member.player.id) return 'goods' in state.basket ? act(member, market, 'deliver-basket') : act(member, compost, 'turn-peelings')
    if (oddJob(member)) return true
    while (member.player.seeds < 2 && state.crewCoins > 1) {
      member.player.seeds++
      state.crewCoins--
      today.spent++
    }
    if (chores && act(member, market, 'fill-hamper')) return true
    for (const [at, action] of [[table, 'serve-dish'], [table, 'clear-table'], [kitchen, 'finish-dish']]) if (act(member, at, action)) return true
    if (farmstead.meal) return false
    const special = farmstead.served.map((n, i) => i).sort((a, b) => Number(farmstead.served[a]) - Number(farmstead.served[b]))
    for (const dish of special) if (knowsDish(farmstead, dish) && act(member, kitchen, 'start-dish', dish)) return true
    for (const [i, id] of ingredients.entries()) if (farmstead.pantry[id] > keep(id) && act(member, market, 'sell-portion', i)) return true
    if (farmstead.scraps && !state.basket) return act(member, table, 'take-peelings')
    return go(member, front(member.player.id))
  }

  for (let day = 0; day < days; day++) {
    today = { day, earned: 0, spent: 0, idle: 0, active: 0, acts: {} }
    const dawn = day * 480
    while (state.islandTime < nextDawn(dawn)) {
      if (isNight(state.weather.hour)) {
        // Sleep through. The host's own rule needs everyone in bed.
        for (const { player: p } of members) p.sleeping = true
        if (state.basket) farm.recover(state.basket.carrier)
        advanceIsland(state, growth, 1 / 30)
        for (const { player: p } of members) p.sleeping = false
        farm.turnDay()
        real += 1
        for (const m of members) m.busyUntil = real
        continue
      }
      advanceIsland(state, growth, stockStep)
      farm.turnDay()
      stepRange(state.farmstead, state.weather, state.players)
      real += stockStep
      today.active += stockStep
      for (const member of members) {
        if (real < member.busyUntil) continue
        if (!(inTown(member.player) ? townTurn(member) : farmTurn(member))) today.idle += stockStep / crew
      }
    }
    log.push({ ...today, bank: state.crewCoins, dishes: state.farmstead.served.filter(Boolean).length, served: state.farmstead.served.reduce((a, b) => a + b, 0), known: recipes.filter((_, i) => knowsDish(state.farmstead, i)).length, state: copy(state.farmstead), kinds: Object.keys(today.acts).length })
  }
  return log
}

export function farmTable(log) {
  const seen = new Set()
  return log.map((d) => {
    const first = Object.keys(d.acts).filter((a) => !seen.has(a) && seen.add(a))
    return { day: d.day, earned: d.earned, spent: d.spent, bank: d.bank, perMin: +(d.earned / (d.active / 60)).toFixed(1), idlePct: Math.round(100 * d.idle / d.active), served: d.served, dishes: d.dishes, kinds: d.kinds, newActs: first.length, known: d.known, works: d.state.week.works.length, hampers: d.state.week.filled, slate: d.state.week.slate.map((j) => j.id + (j.done.every(Boolean) ? '+' : '-')).join(' ') }
  })
}
