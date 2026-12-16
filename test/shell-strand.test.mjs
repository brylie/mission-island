import assert from 'node:assert/strict'
import test from 'node:test'
import { jump } from '../server/crew-motion.ts'
import { stepPlayerOnTerrain } from '../src/simulation/movement.ts'
import { strandArt } from '../src/assets/geometry/shell-strand.ts'
import { firstStep, stepAlongSand } from '../src/assets/strand-steps.ts'
import { propTop } from '../src/scenery.ts'
import { groundCommunity } from '../src/assets/floor-community.ts'
import { createBirdCalls } from '../src/audio/bird-calls.ts'
import { interactions } from '../src/interaction-options.ts'
import { fieldPlace } from '../src/journal/journal.ts'
import { strandFlock, shorebirds } from '../src/simulation/oystercatchers.ts'
import { feedingStrip, strandPoint, strandsNear } from '../src/simulation/strand.ts'
import { coastBounds, groundHeight, walkingHeight, waterLevel } from '../src/terrain.ts'
import { motionTime } from '../src/weather.ts'
import { crewSprintMultiplier, crewWalkSpeed, distance } from '../src/world.ts'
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
      assert.ok(propTop(p, 0.14) < groundHeight(p), 'a solid in the feeding lane at ' + strip.key)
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

test('a passing crewmate gives the waders time to turn and the feet stay inside the binocular target', () => {
  const centre = feedingStrip(-16, 24)
  for (const hz of [15, 30, 60]) {
    for (const speed of [crewWalkSpeed, crewWalkSpeed * crewSprintMultiplier]) {
      const pose = firstStep()
      let stepped = 0, stopped = 0
      for (let frame = 0; frame < hz * 8; frame++) {
        const time = frame / hz
        const reach = (time - 4) * speed
        const person = { x: centre.x + reach * centre.along.x, z: centre.z + reach * centre.along.z }
        const target = shorebirds(centre, time, 10, [person]).find((bird) => bird.key === centre.key)
        const old = { ...pose }
        stepAlongSand(pose, target, time)
        assert.ok(distance(pose, target) < strand.aimRadius)
        assert.ok(groundHeight(pose) > waterLevel)
        if (!frame) continue
        const d = distance(pose, old)
        if (d * hz < 0.14) stopped++
        else {
          const forward = (pose.x - old.x) * Math.sin(pose.heading) + (pose.z - old.z) * Math.cos(pose.heading)
          assert.ok(forward >= 0, 'sliding backwards at ' + time)
          assert.ok(pose.feet > old.feet)
          stepped++
        }
        assert.ok(d * hz < 3.6)
        const frozen = { ...pose }
        assert.deepEqual(stepAlongSand(pose, target, time), frozen)
      }
      assert.ok(stepped > hz && stopped > hz)
      const other = shorebirds(centre, 48, 10, [])[1]
      stepAlongSand(pose, other, 48, true)
      assert.equal(distance(pose, other), 0)
      assert.equal(pose.feet, 48 + other.phase)
      assert.ok(strandArt.lead < strand.aimRadius)
    }
  }
})

test('jumping by the wrack does not remove a visitor between takeoff and landing', () => {
  for (const hz of [15, 30, 60]) {
    const who = player(0, north, { connected: true, grounded: true, y: walkingHeight(north) })
    const motor = { player: who, verticalSpeed: 0 }
    const poses = new Map()
    let airborne = false
    for (let i = 0; i < hz * 3; i++) {
      if (i === hz) jump(motor)
      stepPlayerOnTerrain(motor, [], { x: 0, z: 0 }, false, 1 / hz, () => -Infinity)
      airborne ||= !who.grounded
      const time = motionTime({ islandTime: 80, dayMinutes: 60 }) + i / hz
      for (const bird of shorebirds(who, time, 10, [who])) {
        const pose = poses.get(bird.id) ?? firstStep()
        const previous = { ...pose }
        stepAlongSand(pose, bird, time)
        poses.set(bird.id, pose)
        if (!i) continue
        assert.ok(distance(pose, bird) < strand.aimRadius)
        assert.ok(distance(previous, pose) * hz < 3.6)
        const forward = (pose.x - previous.x) * Math.sin(pose.heading) + (pose.z - previous.z) * Math.cos(pose.heading)
        assert.ok(forward >= 0)
      }
    }
    assert.ok(airborne && who.grounded && poses.size >= 2)
    assert.deepEqual(shorebirds(who, 80, 10, [{ ...who, y: 60 }]), shorebirds(who, 80, 10, []))
  }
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

test('during a survey only birds at the pin can call and the camera remains the listener', () => {
  const away = { x: -520, z: 410 }
  const listen = (at, pin) => {
    const calls = []
    const birds = createBirdCalls({ state: () => 'running', play: (cue, at) => {
      if (cue.job.traits.call === 'pipe') calls.push(at.position)
    } })
    const walkers = [north]
    for (let frame = 0; frame < 300; frame++) {
      const t = frame / 10
      const shore = pin && shorebirds(pin, t, 10, walkers)
      birds.frame(at, t, { hour: 10, rain: 0 }, undefined, 1, undefined, { walkers, shore })
    }
    return calls
  }
  const game = listen(north)
  assert.ok(game.length)
  assert.deepEqual(listen(north, north), game)
  assert.deepEqual(listen(north, away), [])
  assert.deepEqual(listen(away, north), [])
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
