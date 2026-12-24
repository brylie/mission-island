import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGame } from '../server/game.ts'
import { turnDay } from '../server/farm-week.ts'
import { restoreFarmstead, validFarmstead } from '../server/farmstead-save.ts'
import { careTiers, dayPlan, daysToMarket, farmWorks, isMarketDay, jobFor, oddJobs, paintingWeather, rainedOvernight, recordCare, roundYield } from '../src/farm-week.ts'
import { farmPlots, nearbyPlot } from '../src/farm.ts'
import { firstDishes, firstFarmstead, growthRate, knowsDish, lunchSpecial, platePay, recipes, salePrice } from '../src/farmstead.ts'
import { interactions } from '../src/interaction-options.ts'
import { oddJobOption } from '../src/interactions/farm-jobs.ts'
import { farmCards } from '../src/interactions/farm-stalls.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { daySeconds } from '../src/weather.ts'
import { farmyard as yard, oddJobSpots } from '../src/worlds/starter/layout/sites.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const crewRadius = 0.36
const choose = (client, action, subject) => client.request('interact', { choice: { action, subject } })
const at = (point, x = 0, z = 0) => ({ x: point.x + x, z: point.z + z })
const slateFront = at(yard.slate, 0, -1.4)
const stallFront = at(yard.stall, 0, -1.4)

function draw(days, seed = 0.42, dayMinutes = 8) {
  const farmstead = firstFarmstead()
  const seen = []
  for (const day of days) {
    turnDay({ islandTime: day * daySeconds + 1, dayMinutes, farmstead }, () => seed)
    seen.push(JSON.parse(JSON.stringify(farmstead.week)))
  }
  return seen
}
const everyDay = (count) => Array.from({ length: count }, (_, day) => day)
const offers = ({ slate, later }) => [...slate.map(({ id }) => id), ...later]

for (const dayMinutes of [8, 30, 60]) {
  test(`four weeks of ${dayMinutes}-minute days fit the weather, avoid repeats and reach every kind of work`, () => {
    const plan = dayPlan(dayMinutes)
    for (const seed of [0, 0.13, 0.42, 0.77, 0.999]) {
      const weeks = draw(everyDay(28), seed, dayMinutes)
      assert.deepEqual(offers(weeks[0]), [], 'the first morning keeps its own three jobs')
      for (const [day, week] of weeks.entries()) {
        if (!day) continue
        const ids = offers(week)
        assert.equal(new Set(ids).size, ids.length)
        assert.ok(ids.length <= plan.jobs - (day % 7 ? 0 : 1) && ids.length >= (day % 7 ? 2 : 1), 'day ' + day + ' ' + ids)
        assert.ok(week.slate.length <= 2, 'the rest go up one at a time')
        // The court is always swept for market day, whatever came before.
        const yesterday = weeks[day - 1].slate.map(({ id }) => id)
        assert.ok(!ids.some((id) => id !== 'court' && yesterday.includes(id)), ids + ' after ' + yesterday)
        for (const id of ids) {
          const job = jobFor(id)
          if (job.trade === 'paint') assert.ok(paintingWeather(day), id + ' needs a dry day')
          if (job.afterRain) assert.ok(rainedOvernight(day), id + ' needs rain')
        }
        if (daysToMarket(day) === 1) assert.ok(ids.includes('court'))
        assert.equal(week.wanted.id === undefined, isMarketDay(day))
        assert.equal(week.wanted.left, isMarketDay(day) ? plan.market : plan.wanted)
        assert.ok(week.hamper, 'an unfilled hamper stays open')
      }
      const kinds = new Set(weeks.flatMap(offers))
      assert.ok(kinds.size >= 9, 'a month on this island brings only ' + [...kinds])
      assert.equal(new Set(weeks.map(({ hamper }) => JSON.stringify(hamper?.needs))).size, 2, 'the same hamper waits until someone fills it')
    }
  })
}

test('half-finished paint waits out the rain without taking a place, and brings no second tin', () => {
  const opening = createGame().tick()
  for (let i = 0; i < 40; i++) {
    const farmstead = firstFarmstead()
    const turn = (day) => turnDay({ islandTime: day * daySeconds + 1, dayMinutes: 8, farmstead }, () => i / 40)
    turn(8)
    const { week } = farmstead
    const paint = week.slate.find(({ id }) => jobFor(id).trade === 'paint')
    paint.done[0] = true
    const state = { ...opening, farmstead }
    const beside = { ...oddJobSpots[paint.id][1] }
    assert.ok(oddJobOption(state, beside).length)
    for (const day of [9, 10]) {
      turn(day)
      assert.ok(week.slate.some(({ id }) => id === paint.id))
      assert.equal(offers(week).filter((id) => id !== paint.id).length, 2, 'dry work fills the day')
      assert.ok(!oddJobOption(state, beside).some(({ name }) => name === jobFor(paint.id).name), 'no painting on a day with rain due')
    }
    turn(11)
    assert.deepEqual(offers(week).filter((id) => jobFor(id).trade === 'paint'), [paint.id])
  }
})

test('a day is drawn once. Skipped days leave no backlog and started work stays up', () => {
  const farmstead = firstFarmstead()
  const state = { islandTime: 3 * daySeconds, farmstead }
  let rolls = 0
  const random = () => {
    rolls++
    return 0.6
  }
  turnDay(state, random)
  const first = JSON.stringify(farmstead.week)
  state.islandTime += daySeconds - 1
  turnDay(state, random)
  assert.equal(JSON.stringify(farmstead.week), first)
  assert.equal(rolls, 1)
  const [started, untouched] = farmstead.week.slate
  started.done[1] = true
  state.islandTime = 13 * daySeconds
  turnDay(state, random)
  const ids = farmstead.week.slate.map(({ id }) => id)
  assert.deepEqual(farmstead.week.slate.find(({ id }) => id === started.id).done, [false, true, false])
  assert.ok(!ids.includes(untouched.id))
  assert.ok(ids.length <= 2)
  assert.equal(rolls, 1, 'one saved seed settles the whole season')
})

test('every job spot has open ground beside it, and E there reaches the job', (t) => {
  const h = setup(t, { players: [player(0)] })
  const state = h.game.tick()
  const me = state.players[0]
  for (const { id } of oddJobs) {
    Object.assign(state.farmstead.week, { day: 2, slate: [{ id, done: [false, false, false] }] })
    for (const [spot, point] of oddJobSpots[id].entries()) {
      const ring = Array.from({ length: 16 }, (_, i) => at(point, 1.1 * Math.sin(i * Math.PI / 8), 1.1 * Math.cos(i * Math.PI / 8)))
      const open = ring.filter((p) => canOccupyGround(p, crewRadius, 0))
      const works = open.filter((p) => {
        Object.assign(me, player(0, p))
        const options = interactions(state, me)
        return options.find(({ key }) => key === 'E')?.action === 'odd-job' && options.some((o) => o.action === 'odd-job' && o.subject === spot)
      })
      assert.ok(works.length >= 4, id + ' ' + spot + ' · ' + open.length + ' open, ' + works.length + ' clear')
    }
  }
  for (const plot of farmPlots) assert.ok(Object.values(oddJobSpots).flat().every((p) => nearbyPlot(p) < 0 || Math.hypot(p.x - plot.x, p.z - plot.z) > 1.5))
})

function secondWeek(save) {
  save.islandTime = 8 * daySeconds + 5
  const { farmstead } = save.world
  farmstead.finish = 'lagoon'
  farmstead.swept = true
  farmstead.week.seed = 12
  farmstead.week.day = 8
  farmstead.week.slate = [{ id: 'gate', done: [true, true, false] }]
}

test('two players race for the last spot. It pays once, keeps its colour and survives a restart', (t) => {
  const [spot] = [oddJobSpots.gate[2]]
  const h = setup(t, { players: [player(0, at(spot, 1.1)), player(1, at(spot, 0.8, 0.7))], arrange: secondWeek })
  const [a, b] = [h.join(tokens[0]), h.join(tokens[1])]
  h.advance()
  const before = a.state.crewCoins
  choose(a, 'odd-job', 2)
  choose(b, 'odd-job', 2)
  h.advance()
  assert.equal(a.state.crewCoins, before + jobFor('gate').pay)
  assert.deepEqual(a.state.farmstead.week, b.state.farmstead.week)
  assert.equal(a.state.farmstead.week.practice.paint, 1)
  assert.equal(a.state.farmstead.week.coats.gate, 0)
  const saved = JSON.parse(JSON.stringify(h.game.snapshotForSave()))
  assert.ok(validFarmstead(saved.world.farmstead, saved.world.farm))
  const again = setup(t, { saved })
  assert.deepEqual(again.game.tick().farmstead.week, a.state.farmstead.week)
})

test('an improvement needs practice and coins, and is bought once', (t) => {
  const h = setup(t, { players: [player(0, slateFront), player(1, at(slateFront, 0.7))], arrange(save) {
    secondWeek(save)
    save.crewCoins = 85
  } })
  const [a, b] = [h.join(tokens[0]), h.join(tokens[1])]
  h.advance()
  choose(a, 'buy-work', 0)
  h.advance()
  assert.deepEqual(a.state.farmstead.week.works, [], 'one job is not enough practice')
  h.game.tick().farmstead.week.practice.clean = 2
  choose(a, 'buy-work', 0)
  choose(b, 'buy-work', 0)
  h.advance()
  assert.deepEqual(a.state.farmstead.week.works, ['mulch'])
  assert.equal(a.state.crewCoins, 85 - farmWorks[0].price)
})

test('a hamper fills over several visits, pays once and teaches the whole crew', (t) => {
  const h = setup(t, { players: [player(0, stallFront), player(1, slateFront)], arrange(save) {
    secondWeek(save)
    const { farmstead } = save.world
    farmstead.week.filled = 1
    farmstead.week.posted = 7
    const none = { carrot: 0, peas: 0, squash: 0, milk: 0, goatMilk: 0, eggs: 0 }
    farmstead.week.hamper = { needs: { ...none, peas: 2, eggs: 1 }, given: { ...none } }
    farmstead.pantry.peas = 3
  } })
  const [a, b] = [h.join(tokens[0]), h.join(tokens[1])]
  h.advance()
  const bank = a.state.crewCoins
  choose(a, 'fill-hamper')
  h.advance()
  assert.equal(a.state.farmstead.pantry.peas, 1, 'surplus stays on the shelf')
  assert.equal(a.state.crewCoins, bank)
  choose(a, 'fill-hamper')
  h.advance()
  assert.equal(a.state.farmstead.week.filled, 1)
  assert.equal(b.messages.findLast(({ type }) => type === 'farm-news').crew, true, 'a partner hears about each visit')
  h.game.tick().farmstead.pantry.eggs = 1
  choose(a, 'fill-hamper')
  choose(a, 'fill-hamper')
  h.advance()
  assert.equal(a.state.farmstead.week.filled, 2)
  assert.equal(a.state.crewCoins, bank + 10)
  for (const client of [a, b]) assert.deepEqual(client.messages.findLast(({ type }) => type === 'farm-news').learned, ['Carrot loaf'])
})

test('finishing a job puts the next one up until the day is done', (t) => {
  const [first, second] = [oddJobSpots.weeds[2], oddJobSpots.rail[2]]
  const h = setup(t, { players: [player(0, at(first, -0.9)), player(1, at(second, -1))], arrange(save) {
    secondWeek(save)
    Object.assign(save.world.farmstead.week, { slate: [{ id: 'weeds', done: [true, true, false] }], later: ['rail'] })
  } })
  const [a, b] = [h.join(tokens[0]), h.join(tokens[1])]
  h.advance()
  choose(a, 'odd-job', 2)
  h.advance()
  for (const client of [a, b]) {
    const { slate, later } = client.state.farmstead.week
    assert.deepEqual(slate.map(({ id }) => id), ['weeds', 'rail'])
    assert.deepEqual(later, [])
    const news = client.messages.findLast(({ type }) => type === 'farm-news')
    assert.match(news.text, /Next on the slate · Loose field rail/)
    assert.equal(news.cause.event, 'sweep')
    assert.ok(Math.hypot(news.cause.at.x - first.x, news.cause.at.z - first.z) < 2, 'the broom sounds beside the worker')
  }
  choose(b, 'odd-job', 5)
  h.advance()
  assert.equal(a.state.farmstead.week.slate[1].done[2], true)
})

test('a dish pays what the kitchen promised after a new lesson, a new dawn or a new bench', (t) => {
  const surprises = [
    (farm) => { farm.week.bond[0].rounds = 3 },
    (farm) => { Object.assign(farm.week, { day: farm.week.day + 1, eaten: [] }) },
    (farm) => { farm.week.eaten.push(0) },
    (farm) => { farm.week.works.push('benches') },
  ]
  for (const surprise of surprises) {
    const h = setup(t, { players: [player(0, at(yard.kitchen, 0, -1.4))], arrange(save) {
      Object.assign(save.world.farmstead.pantry, { peas: 1, milk: 1 })
    } })
    const a = h.join(tokens[0])
    h.advance()
    const { farmstead } = h.game.tick()
    const promised = platePay(farmstead, 0)
    choose(a, 'start-dish', 0)
    h.advance()
    surprise(farmstead)
    farmstead.meal.stage = 'plated'
    Object.assign(h.game.tick().players[0], at(yard.table, 0, -1.1))
    const bank = h.game.tick().crewCoins
    const agreed = Math.max(promised, platePay(farmstead, 0))
    choose(a, 'serve-dish', 0)
    h.advance()
    assert.equal(a.state.crewCoins, bank + agreed, 'a new day or bench can raise the pay, and nothing lowers it')
  }
})

test('a locked dish cannot be cooked or named as the special. Any known dish earns its first-plate bonus once a day', (t) => {
  const farm = firstFarmstead()
  assert.deepEqual(recipes.map((_, dish) => knowsDish(farm, dish)), recipes.map((_, dish) => dish < firstDishes))
  farm.week.eaten = [3]
  const again = platePay(farm, 3)
  farm.week.eaten = []
  assert.equal(platePay(farm, 3), again + 2, 'a dish need not be the special to earn it')
  const specials = []
  for (let i = 0; i < firstDishes; i++) {
    const dish = lunchSpecial(farm)
    specials.push(dish)
    const pay = platePay(farm, dish)
    farm.served[dish]++
    farm.week.eaten.push(dish)
    assert.equal(platePay(farm, dish), pay - 2)
  }
  assert.deepEqual(specials, [0, 1, 2, 3])
  // Sharing all four teaches the soup, so there is one more bonus today.
  assert.equal(lunchSpecial(farm), 4)
  farm.week.eaten.push(4)
  assert.equal(lunchSpecial(farm), undefined)

  const h = setup(t, { players: [player(0, at(yard.kitchen, 0, -1.4))], arrange(save) {
    Object.assign(save.world.farmstead.pantry, { milk: 3, eggs: 3 })
  } })
  const a = h.join(tokens[0])
  h.advance()
  choose(a, 'start-dish', 5)
  h.advance()
  assert.equal(a.state.farmstead.meal, undefined)
  assert.equal(farmCards('kitchen', a.state, a.player).length, firstDishes)
})

test('market bonuses run out, care never runs down and improvements stay modest', () => {
  const farm = firstFarmstead()
  farm.week.wanted = { id: 'peas', left: 1 }
  assert.deepEqual([salePrice(farm, 'peas'), salePrice(farm, 'eggs')], [2, 1])
  farm.week.wanted.left = 0
  assert.equal(salePrice(farm, 'peas'), 1)
  farm.week.day = 20
  assert.deepEqual([0, ...careTiers].map((days) => {
    farm.week.bond[0] = { rounds: days, last: 3, today: 1 }
    return roundYield(farm, 0, false)
  }), [1, 2, 2, 3])
  recordCare(farm, 0, 60)
  assert.equal(roundYield(farm, 0, false, 8), 1, 'the extra comes once on a short day')
  assert.equal(roundYield(farm, 0, false, 60), 3, 'and twice on a long one')
  for (let i = 0; i < 4; i++) recordCare(farm, 0, 60)
  assert.equal(farm.week.bond[0].rounds, careTiers.at(-1) + dayPlan(60).rounds)
  assert.equal(growthRate(farm, 0), 1)
  farm.week.works.push('windbreak')
  assert.equal(growthRate(farm, 0), 1.25)
})

test('an older farm opens with an empty week and zeros for new dishes. Broken weeks are refused', () => {
  const old = firstFarmstead()
  delete old.week
  old.served = [2, 0, 1, 5]
  const plots = farmPlots.map(() => 'grass')
  assert.ok(validFarmstead(old, plots))
  const restored = restoreFarmstead(old)
  assert.deepEqual(restored.served, [2, 0, 1, 5, 0, 0, 0, 0, 0, 0])
  assert.equal(restored.week.day, -1)
  assert.ok(validFarmstead(restored, plots))
  const broken = [
    (w) => { w.slate = [{ id: 'roof', done: [false, false, false] }] },
    (w) => { w.slate = [{ id: 'rail', done: [false] }] },
    (w) => { w.works = ['mulch', 'mulch'] },
    (w) => { w.later = ['roof'] },
    (w) => { w.bond.pop() },
    (w) => { delete w.bond[0].today },
    (w) => { w.tin = 7 },
    (w) => { w.coats = { rail: 0 } },
    (w) => { w.filled = -1 },
    (w) => { w.wanted = { id: 'gold', left: 2 } },
  ]
  for (const spoil of broken) {
    const farm = firstFarmstead()
    spoil(farm.week)
    assert.ok(!validFarmstead(farm, plots), String(spoil))
  }
})
