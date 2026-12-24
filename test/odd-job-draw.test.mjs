import assert from 'node:assert/strict'
import test from 'node:test'
import { drawBoard, drawCallout, drawSite, drawSpots, roll } from '../server/odd-job-draw.ts'
import { initialOddJobs, oddJob, oddJobs } from '../src/odd-jobs.ts'
import { daySeconds, weatherAt } from '../src/weather.ts'

const at = (day, hour = 6) => {
  const islandTime = day * daySeconds + (hour - 6) * daySeconds / 24
  return { islandTime, weather: weatherAt(islandTime), events: { seed: 1, nextFireAt: null, fire: null, firesOut: 0 } }
}

test('the same save and day always draw the same board, spots and callout', () => {
  for (let day = 0; day < 12; day++) {
    const odd = initialOddJobs(731)
    assert.deepEqual(drawBoard(at(day), odd, day), drawBoard(at(day), globalThis.structuredClone(odd), day))
    assert.equal(drawCallout(at(day, 12), odd, day)?.id, drawCallout(at(day, 12), odd, day)?.id)
  }
  const odd = initialOddJobs(5)
  assert.deepEqual(drawSpots(odd, oddJob('shore-tidy'), 0, 3), drawSpots(odd, oddJob('shore-tidy'), 0, 3))
  assert.notEqual(roll(5, 1, 'a'), roll(5, 2, 'a'))
})

test('each dawn pins three different jobs, always with familiar work among them', () => {
  const seen = new Set()
  for (let seed = 1; seed < 30; seed++) for (let day = 0; day < 9; day++) {
    const odd = initialOddJobs(seed)
    const board = drawBoard(at(day), odd, day)
    assert.equal(new Set(board.map(({ id }) => id)).size, 3)
    assert.ok(board.some(({ id }) => oddJob(id).posted === 'familiar'))
    assert.ok(board.every(({ id }) => oddJob(id).posted !== 'callout' && !oddJob(id).needs))
    for (const { id } of board) seen.add(id)
  }
  // Every ungated job turns up for somebody.
  for (const job of oddJobs) if (job.posted !== 'callout' && !job.needs) assert.ok(seen.has(job.id), job.id)
})

test('skill opens the harder jobs', () => {
  const odd = { ...initialOddJobs(4), done: { 'kindling': 2, 'fire-points': 2 } }
  const seen = new Set()
  for (let day = 0; day < 60; day++) for (const { id } of drawBoard(at(day), odd, day)) seen.add(id)
  assert.ok(seen.has('trail-ribbons') && seen.has('tower-kit'))
})

test('weather decides which jobs make sense', () => {
  for (let seed = 1; seed < 40; seed++) {
    const odd = initialOddJobs(seed)
    // Day 2 of the three-day weather cycle stays dry. It rains on the other two.
    for (const { id } of drawBoard(at(2), odd, 2)) assert.notEqual(oddJob(id).when, 'wet')
    for (const day of [0, 1, 3]) for (const { id } of drawBoard(at(day), odd, day)) assert.notEqual(oddJob(id).when, 'dry')
    const raining = { ...at(4, 12), weather: { hour: 12, rain: 1 } }
    for (let day = 1; day < 60; day++) assert.notEqual(drawCallout(raining, odd, day)?.kind, 'fire')
  }
})

test('neighbouring spots are drawn independently, and yesterday’s jobs step back', () => {
  const pairs = new Set()
  for (let run = 0; run < 600; run++) pairs.add(drawSpots(initialOddJobs(8), oddJob('shore-tidy'), 0, run).join())
  assert.equal(pairs.size, 21, 'every set of five from seven spots turns up')
  let repeats = 0, total = 0
  for (let seed = 1; seed < 40; seed++) {
    const odd = initialOddJobs(seed)
    for (let day = 0; day < 14; day++) for (const { id, site } of drawBoard(at(day), odd, day)) {
      if (odd.recent[id]?.day === day - 1) repeats++
      total++
      odd.recent[id] = { site, day }
    }
  }
  assert.ok(repeats / total < 0.35, `${repeats} of ${total}`)
})

test('some days are quiet, and callouts vary and keep their distance', () => {
  const days = 600
  const seen = {}
  let quiet = 0
  const odd = initialOddJobs(91)
  for (let day = 1; day < days; day++) {
    const job = drawCallout(at(day, 12), odd, day)
    if (!job) {
      quiet++
      continue
    }
    const last = odd.recent[job.id]
    if (last) assert.ok(day - last.day >= job.cooldownDays, `${job.id} on day ${day} after ${last.day}`)
    odd.recent[job.id] = { day, site: 0 }
    seen[job.id] = (seen[job.id] ?? 0) + 1
  }
  assert.ok(quiet > days * 0.25 && quiet < days * 0.65, `${quiet} quiet days`)
  for (const job of oddJobs) if (job.posted === 'callout') assert.ok(seen[job.id] > 10, `${job.id}: ${seen[job.id]}`)
})

test('a wildfire keeps urgent callouts away, and a site gets a rest', () => {
  const odd = initialOddJobs(3)
  const burning = { ...at(4, 12), events: { ...at(4).events, fire: {} } }
  for (let day = 1; day < 200; day++) assert.ok(!drawCallout(burning, odd, day)?.urgent)
  const job = oddJob('lost-walker')
  for (let day = 1; day < 40; day++) {
    const site = drawSite(odd, job, day)
    assert.notEqual(site, odd.recent[job.id]?.site)
    odd.recent[job.id] = { day, site }
  }
})
