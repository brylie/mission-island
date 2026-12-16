import assert from 'node:assert/strict'
import test from 'node:test'
import { groundCommunity } from '../src/assets/floor-community.ts'
import { createBirdCalls } from '../src/audio/bird-calls.ts'
import { interactions } from '../src/interaction-options.ts'
import { fieldPlace } from '../src/journal/journal.ts'
import { strandFlock, shorebirds } from '../src/simulation/oystercatchers.ts'
import { feedingStrip, strandPoint, strandsNear } from '../src/simulation/strand.ts'
import { coastBounds, groundHeight, waterLevel } from '../src/terrain.ts'
import { motionTime } from '../src/weather.ts'
import { distance } from '../src/world.ts'
import { strand } from '../src/worlds/starter/layout/wildlife.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const north = { x: -493.48, z: 784.8 }

test('strands follow the wash on many shores and some have no current visitors', () => {
  const b = coastBounds()
  const strips = strandsNear({ x: (b.west + b.east) / 2, z: (b.north + b.south) / 2 }, Math.hypot(b.east - b.west, b.north - b.south) / 2)
  assert.ok(strips.length > 40)
  assert.equal(new Set(strips.map((strip) => strip.key)).size, strips.length)
  assert.deepEqual(new Set(strips.map(strandFlock)), new Set([0, 1, 2]))
  for (const strip of strips) {
    for (let d = -strand.segments * strand.pace; d <= strand.segments * strand.pace; d += 0.11) {
      const p = strandPoint(strip, d)
      const dry = groundHeight(p) - waterLevel
      assert.ok(dry > 0 && dry < 0.4)
    }
  }
  const bank = feedingStrip(-16, 24)
  assert.deepEqual(strandsNear(north, 4), [bank])
  const p = strandPoint(bank, 0)
  assert.equal(groundCommunity(p, groundHeight(p), 0.25, groundHeight(p) - waterLevel).growth, 0)
  assert.equal(fieldPlace(p), 'north-sea')
})

test('the same pair probes, steps away from either visitor and settles when left alone', () => {
  const site = feedingStrip(-16, 24)
  const pair = (time, visitors = []) => shorebirds(north, time, 10, visitors).filter((bird) => bird.key === site.key)
  const activities = new Set()
  for (let t = 0; t < 34; t += 0.2) {
    const birds = pair(t)
    assert.equal(birds.length, 2)
    assert.ok(distance(...birds) > 0.9)
    for (const bird of birds) {
      activities.add(bird.activity)
      assert.equal(bird.y, groundHeight(bird))
      const partners = [north, bird]
      const alert = pair(t, partners).find((b) => b.id === bird.id)
      assert.equal(alert.activity, 'alert')
      assert.ok(distance(alert, bird) > 0.6 && alert.y > waterLevel)
      assert.deepEqual(pair(t, partners), pair(t, partners.reverse()))
    }
    assert.deepEqual(pair(t, birds.map((p) => ({ ...p, sleeping: true }))), birds)
  }
  assert.deepEqual(activities, new Set(['walking', 'probing']))
  assert.deepEqual(shorebirds(north, 80, 23, []), [])
  assert.deepEqual(shorebirds({ x: -520, z: 410 }, 80, 10, []), [])
})

test('the live map and the two journals agree on a single shared species sighting', (t) => {
  const h = setup(t, { players: [player(0, north), player(1, { x: north.x + 0.65, z: north.z })], arrange(save) {
    save.islandTime = 80
  } })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  const view = h.game.observeWildlife()
  const records = view.tracks.filter((track) => track.species === 'oystercatcher')
  assert.ok(records.length >= 2, JSON.stringify({ hour: view.hour, guests: view.walkers }))
  assert.equal(new Set(records.map((track) => track.id)).size, records.length)
  const poses = shorebirds(a.player, motionTime(a.state), a.state.weather.hour, a.state.players)
  for (const pose of poses) {
    const track = records.find((r) => r.id === pose.id)
    assert.ok(distance(track, pose) < 0.01)
    assert.equal(track.state, pose.activity)
    assert.deepEqual(track.home, pose.home)
  }
  const choice = interactions(a.state, a.player).find((o) => o.action === 'record' && o.name === 'Oystercatcher')
  assert.ok(choice)
  for (const client of [a, b]) client.request('interact', { choice: { action: choice.action, subject: choice.subject } })
  h.advance()
  const first = b.state.journal.entries['sight:oystercatcher'].first
  assert.equal(first.at, 'north-sea')
  assert.equal(first.by, 0)
  assert.deepEqual(a.state.journal, b.state.journal)
  const restore = setup(t, { saved: h.game.snapshotForSave() })
  const c = restore.join(tokens[0])
  assert.deepEqual(c.state.journal.entries['sight:oystercatcher'].first, first)
})

test('a brief pipe comes from the bird, stays quiet on seeks and is suppressed by heavy rain', () => {
  const calls = []
  const birds = createBirdCalls({ state: () => 'running', play: (cue, at) => {
    if (cue.job.traits.call === 'pipe') calls.push(at.position)
  } })
  for (const time of [0, 100, 550, 20]) birds.frame(north, time, { hour: 10, rain: 0 })
  assert.equal(calls.length, 0)
  for (let i = 0; i < 1200; i++) birds.frame(north, i / 10, { hour: 10, rain: 0.9 })
  assert.equal(calls.length, 0)
  for (let i = 0; i < 1200; i++) {
    const at = i / 10
    const before = calls.length
    birds.frame(north, at, { hour: 10, rain: 0 })
    if (calls.length > before) assert.ok(shorebirds(north, at, 10, []).some((p) => distance(p, calls.at(-1)) < 0.01))
  }
  assert.ok(calls.length >= 1 && calls.length < 36)
})
