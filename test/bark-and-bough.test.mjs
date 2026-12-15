import test from 'node:test'
import assert from 'node:assert/strict'
import { birdRecipe } from '../src/assets/audio/birds.ts'
import { billReach, callGape } from '../src/bird-phrase.ts'
import { renderBird } from '../src/audio/bird-recipes.ts'
import { treeCalls } from '../src/audio/island-audio.ts'
import { recipeRate } from '../src/audio/dsp.ts'
import { treeBird } from '../src/simulation/tree-birds.ts'
import { throughTrees } from '../src/simulation/bough-flight.ts'
import { birdTrees, grip, listeningSites } from '../src/woodland-sites.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { listeningViews } from '../src/worlds/starter/layout/wildlife.ts'
import { groundHeight } from '../src/terrain.ts'
import { distance } from '../src/world.ts'

test('Westfell has two walkable vantage points and flights clear their home trees across seven glades', () => {
  for (const { point } of listeningViews) assert.ok(canOccupyGround(point, 0.4, 0))
  const sites = listeningSites()
  assert.equal(sites.length, 7)
  const stations = []
  for (const site of sites) {
    const trees = birdTrees(site).slice(0, 4)
    for (const a of trees) {
      for (const station of a.line) {
        const pose = grip(a, station.y - groundHeight(a.plant))
        assert.ok(distance(pose, station) < 0.00001 && Number.isFinite(pose.lean))
      }
      for (const b of trees) {
        if (b === a) continue
        for (const height of [0, 1.4, 2.64]) {
          const start = height ? grip(a, height) : { ...a.perch, heading: a.heading }
          const end = height ? grip(b, 1.4) : { ...b.perch, heading: b.heading }
          const { sample, duration } = throughTrees(start, end, Boolean(height), trees)
          stations.push(duration)
          assert.equal(sample(0).spread, 0)
          assert.ok(distance(sample(0), start) < 0.00001)
          assert.ok(Math.abs(sample(0).y - start.y) < 0.00001)
          assert.ok(Math.abs(sample(duration).y - end.y) < 0.00001)
          assert.equal(sample(duration).spread, 0)
          assert.ok(distance(sample(duration), end) < 0.00001)
          let previous = start
          for (let t = 0.025; t < duration; t += 0.025) {
            const point = sample(t)
            const cruising = Math.min(t, duration - t) >= 0.24
            assert.ok(point.y > groundHeight(point) + (cruising ? 1.29 : 1.12))
            const angle = point.heading - previous.heading
            assert.ok(Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) < 0.42)
            previous = point
            if (t <= 0.13 || t >= duration - 0.13) continue
            for (const { stem } of trees) {
              const i = stem.findIndex((s) => s.y >= point.y)
              if (i < 1) continue
              const u = stem[i - 1], v = stem[i]
              const along = (point.y - u.y) / (v.y - u.y)
              const axis = { x: u.x + along * (v.x - u.x), z: u.z + along * (v.z - u.z) }
              assert.ok(distance(point, axis) > 0.32 + u.radius + along * (v.radius - u.radius))
            }
          }
        }
      }
    }
  }
  assert.equal(stations.length, 252)
})

test('a shower mid-hop leaves the visitor braced at the upper hold', () => {
  const trees = birdTrees(listeningSites()[0]).slice(0, 4)
  const bird = treeBird(trees, 'woodpecker', 1)
  const advance = (time, rain) => bird.update(time, { rain, hour: 10 }, [], trees[1])
  const base = advance(1.48, 0)
  assert.equal(base.activity, 'climbing')
  const mid = advance(1.66, 1)
  assert.ok(mid.y > base.y)
  const upper = advance(1.79, 1)
  assert.ok(upper.y > mid.y)
  assert.equal(upper.activity, 'sheltering')
})

test('a late squall or a walker cannot leave the last audible taps on an empty tree', () => {
  const trees = birdTrees(listeningSites()[0]).slice(0, 4)
  for (const storm of [false, true]) {
    const bird = treeBird(trees, 'woodpecker', 1)
    const advance = (time, alarm) => bird.update(time, { rain: alarm && storm ? 1 : 0, hour: 10 }, alarm && !storm ? [{ ...trees[0].plant, noise: 1 }] : [], trees[1])
    advance(1.5, false)
    const first = advance(1.8, false)
    for (let frame = 19; frame <= 26; frame++) {
      const current = advance(frame / 10, true)
      assert.equal(current.activity, 'probing')
      assert.equal(distance(first, current), 0)
      assert.equal(first.y, current.y)
    }
    assert.equal(advance(2.7, true).activity, storm ? 'sheltering' : 'flying')
  }
  const jay = treeBird(trees, 'jay', 1)
  const call = (time) => jay.update(time, { rain: 0, hour: time === 3.2 ? 10 : 23 }, [], trees[0])
  assert.equal(call(3.2).activity, 'calling')
  assert.equal(call(3.6).activity, 'calling')
  assert.equal(call(3.7).activity, 'sheltering')
})

test('bark impacts match the bill tip and the jay stops moving its bill when silent', () => {
  const pcm = renderBird({ call: 'bark' }, 4)
  for (const onset of birdRecipe.bark.impacts) {
    const i = Math.round(onset * recipeRate)
    const peak = Math.max(...pcm.slice(i, i + Math.round(0.01 * recipeRate)).map(Math.abs))
    assert.ok(peak > 0.04)
    assert.equal(billReach(onset), 1)
    assert.equal(billReach(onset - 0.078), 0)
  }
  assert.equal(callGape(0), 0)
  assert.ok(callGape(0.09) > 0.4)
  assert.equal(callGape(birdRecipe.jay.seconds), 0)
})

test('entering mid-probe skips old audio while both listeners hear a fresh strike from its actual position', () => {
  const heard = []
  const crew = listeningViews.map(() => treeCalls({ play: (cue, options) => heard.push([cue.job.traits.call, options.position]) }))
  const bird = { id: 'a', x: -785, y: 41, z: 407.7, activity: 'probing', phrase: 0.6 }
  const state = { islandTime: 9, forest: { animals: [bird] } }
  function listen() {
    for (const [i, hear] of crew.entries()) hear(listeningViews[i].point, state)
  }
  listen()
  assert.deepEqual(heard, [])
  bird.activity = 'watching'
  listen()
  bird.activity = 'probing'
  bird.phrase = 0
  listen()
  listen()
  assert.deepEqual(heard, [['bark', bird], ['bark', bird]])
})
