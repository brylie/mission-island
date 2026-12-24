import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayPlan, farmWorks, paintingWeather } from '../src/farm-week.ts'
import { slateLines } from '../src/farm-day.ts'
import { recipes } from '../src/farmstead.ts'
import { farmTable, farmWeeks } from './support/farm-weeks.mjs'

test('every day length from 8 to 60 minutes sets its own amounts, and a longer day never offers less', () => {
  const lengths = Array.from({ length: 53 }, (_, i) => i + 8)
  for (const minutes of lengths) {
    const plan = dayPlan(minutes)
    assert.ok(Object.values(plan).every((count) => Number.isInteger(count) && count > 0), minutes + ' ' + JSON.stringify(plan))
    if (minutes === 8) continue
    const shorter = dayPlan(minutes - 1)
    for (const amount of ['jobs', 'rounds', 'wanted', 'market']) assert.ok(plan[amount] >= shorter[amount], amount + ' at ' + minutes)
    assert.ok(plan.hamperDays <= shorter.hamperDays)
  }
  assert.deepEqual(dayPlan(), dayPlan(8), 'a world with no pace of its own runs on the quick clock')
  assert.deepEqual([8, 30, 60].map((minutes) => dayPlan(minutes).jobs), [2, 3, 4])
})

test('the yard slate keeps its open jobs and the market line on a long day', () => {
  const [done, open] = [[true, true, true], [true, false, false]]
  const slate = [{ id: 'weeds', done }, { id: 'rail', done: open }, { id: 'ditch', done: open }]
  assert.deepEqual(slateLines({ slate, day: 0 }, 3), ['LOOSE FIELD RAIL', 'BLOCKED DITCH', 'MARKET IN 6 DAYS'])
  const wet = Array.from({ length: 60 }, (_, day) => day).find((day) => !paintingWeather(day))
  assert.equal(slateLines({ slate: [{ id: 'gate', done: open }], day: wet }, 3)[0], 'BARE FIELD GATE · WHEN DRY')
  assert.deepEqual(slateLines({ slate: [], day: 6 }, 3), ['FIRST JOBS AT THE BENCH', 'MARKET DAY'])
})

// The measured hand is quicker than a person, so these are upper bounds.
for (const [dayMinutes, days, crew, most] of [[8, 17, 1, 26], [8, 17, 2, 42], [30, 12, 1, 20], [60, 10, 1, 20]]) {
  test(`${crew} on the farm for ${days} days of ${dayMinutes} minutes always has work, and pay stays in range`, () => {
    const rows = farmTable(farmWeeks({ dayMinutes, days, crew }))
    for (const row of rows) {
      assert.ok(row.earned > 0 && row.idlePct < 35, JSON.stringify(row))
      assert.ok(row.perMin < most, JSON.stringify(row))
    }
    const known = rows.map((row) => row.known)
    assert.ok(known[2] < 8 && known.at(-1) === recipes.length, 'recipes last into the second week ' + known)
    assert.ok(rows[4].works < farmWorks.length && rows.at(-1).works === farmWorks.length, 'so do improvements')
    if (dayMinutes > 8) return
    assert.ok(known[0] <= 5 && known[4] >= 6 && known[4] <= 8, 'lessons spread over the first week ' + known)
    assert.ok(known[9] < recipes.length && known.at(-1) === recipes.length, 'the last dish takes a third hamper ' + known)
    assert.ok(rows[2].works < 3 && rows.at(-1).works === farmWorks.length)
  })
}
