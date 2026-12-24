import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { createAudioEngine } from '../src/audio/engine.ts'
import { voiceBudget } from '../src/audio/mix.ts'
import { inlineRenderer, workerRenderer } from '../src/audio/recipe-renderer.ts'
import { crateCue, swellCue } from '../src/audio/recipes.ts'
import { createSurfPlayer, swellSeed, swellVariants } from '../src/audio/surf-player.ts'
import { surfVoices } from '../src/audio/shore.ts'
import { coastPoint } from '../src/terrain.ts'

import { FakeContext } from './support/fake-audio.mjs'

const cue = crateCue({ strength: 0.5, surface: 'ground' }, 1)
const settle = () => setImmediate()

// A renderer that holds each buffer until the test releases it, like a busy worker.
function heldRenderer() {
  const held = []
  return {
    held,
    renderer: () => ({
      render: (rendered) => new Promise((resolve) => {
        held.push(() => resolve(inlineRenderer().render(rendered)))
      }),
      dispose() {},
    }),
    release: async () => {
      held.splice(0).forEach((finish) => void finish())
      await settle()
    },
  }
}

const engineWith = (context, makeRenderer = inlineRenderer) => createAudioEngine(() => context, { makeRenderer })

test('cues are dropped until a gesture unlocks playback, then play once their buffer is ready', async () => {
  const context = new FakeContext()
  const engine = engineWith(context)
  assert.equal(engine.state(), 'locked')
  assert.equal(engine.play(cue), false)
  await engine.resumeFromGesture()
  assert.equal(engine.state(), 'running')
  assert.equal(engine.play(cue), true)
  await settle()
  assert.equal(context.started.length, 1)
  engine.play(cue)
  assert.equal(context.started.length, 2, 'a cached buffer starts in the same call')
})

test('a buffer that arrives too late, or after a stop, does not start an old cue', async () => {
  const context = new FakeContext()
  const slow = heldRenderer()
  const engine = engineWith(context, slow.renderer)
  await engine.resumeFromGesture()
  engine.play(cue)
  context.currentTime += 1
  await slow.release()
  assert.equal(context.started.length, 0, 'a cue more than its lateness behind is skipped')
  engine.play(crateCue({ strength: 0.5, surface: 'bed' }, 1))
  engine.stopAll()
  await slow.release()
  assert.equal(context.started.length, 0, 'a reset drops cues still waiting for buffers')
  engine.play(crateCue({ strength: 0.5, surface: 'bed' }, 2), { lateness: 2 })
  context.currentTime += 1
  await slow.release()
  assert.equal(context.started.length, 1, 'an audition may wait longer for its buffer')
})

test('warming renders ahead so later cues start without waiting', async () => {
  const context = new FakeContext()
  const engine = engineWith(context)
  await engine.resumeFromGesture()
  engine.warm([cue])
  await settle()
  engine.play(cue)
  assert.equal(context.started.length, 1)
})

test('without a worker, recipes render on the calling thread', async () => {
  const renderer = workerRenderer()
  const samples = await renderer.render(cue)
  assert.ok(samples.length > 0)
  renderer.dispose()
})

test('a hidden tab stops its voices and drops new cues instead of queueing them', async () => {
  const context = new FakeContext()
  const engine = engineWith(context)
  await engine.resumeFromGesture()
  engine.play(cue)
  await settle()
  const states = []
  engine.onState((state) => states.push(state))
  engine.setHidden(true)
  assert.equal(engine.state(), 'suspended')
  assert.equal(engine.voices(), 0)
  assert.equal(engine.play(cue), false)
  engine.setHidden(false)
  await settle()
  assert.equal(engine.state(), 'running')
  assert.deepEqual(states, ['suspended', 'running'])
  assert.equal(context.started.length, 1, 'nothing dropped while hidden plays later')
})

test('effects voices stay within budget', async () => {
  const engine = engineWith(new FakeContext())
  await engine.resumeFromGesture()
  for (let i = 0; i < voiceBudget.effects + 6; i++) engine.play(crateCue({ strength: 0.5, surface: 'bed' }, i))
  await settle()
  assert.equal(engine.voices('effects'), voiceBudget.effects)
})

test('surf restarts from the present after the tab returns, without a backlog of swells', async () => {
  const context = new FakeContext()
  const engine = engineWith(context)
  const surf = createSurfPlayer(engine, 3)
  await engine.resumeFromGesture()
  const settings = { strength: 0.6, spacing: 1 }
  engine.warm(Array.from({ length: surfVoices * swellVariants }, (_, i) => swellCue(settings, swellSeed(i % swellVariants, Math.floor(i / swellVariants)))))
  await settle()
  const shore = coastPoint(5.3, 0.97)
  for (let frame = 0; frame < 600; frame++) {
    context.currentTime = frame / 60
    surf.frame(shore, settings, 1 / 60)
  }
  const heard = context.started.length
  assert.ok(heard >= 3, 'every voice near the shore breaks within ten seconds')
  engine.setHidden(true)
  context.currentTime += 120
  engine.setHidden(false)
  await settle()
  surf.frame(shore, settings, 1 / 60)
  const resumed = context.started.slice(heard)
  assert.ok(resumed.length <= 1, 'at most one breaker starts on the first frame back')
  for (const { at } of resumed) assert.ok(at >= context.currentTime)
  surf.dispose()
})

test('a woodland one-shot starts at its tree even when hundreds of metres from the origin', async () => {
  const context = new FakeContext()
  const make = context.createPanner.bind(context)
  let panner
  context.createPanner = () => {
    panner = make()
    for (const axis of ['positionX', 'positionY', 'positionZ']) panner[axis].setTargetAtTime = () => assert.fail('a new one-shot must not glide from zero')
    return panner
  }
  const engine = engineWith(context)
  await engine.resumeFromGesture()
  engine.play(cue, { position: { x: -785, y: 42, z: 412 } })
  await settle()
  assert.deepEqual([panner.positionX.value, panner.positionY.value, panner.positionZ.value], [-785, 42, -412])
})

test('a tree call cannot restart when crossing its hearing boundary, and a loft visit has one greeting', async () => {
  const { treeCalls, loftCalls } = await import('../src/audio/island-audio.ts')
  const { loft } = await import('../src/assets/geometry/boat-loft.ts')
  const heard = []
  let unlocked = false
  const engine = { play: (cue) => unlocked && Boolean(heard.push(cue.job.traits.call)) }
  const listen = treeCalls(engine)
  const visit = loftCalls(engine)
  const bird = { id: 'jay:1', activity: 'calling', x: loft.x, z: loft.z }
  const far = { ...loft, x: loft.x + 36 }
  const world = { islandTime: 500, forest: { animals: [bird] }, greenLife: { lantern: { first: 5, rung: 3 } } }
  visit(loft, world)
  unlocked = true
  visit(loft, world)
  assert.deepEqual(heard, ['kitten'])
  for (const listener of [loft, far, loft]) listen(listener, world)
  for (const listener of [loft, { ...loft, x: loft.x + 12 }, loft, far, loft]) visit(listener, world)
  world.greenLife.lantern.passenger = 'landed'
  visit(far, world)
  visit(loft, world)
  assert.deepEqual(heard, ['kitten', 'jay', 'kitten'])
})

test('a joining cue starts where it would be by now, even when its buffer comes late', async () => {
  const context = new FakeContext()
  const held = heldRenderer()
  const engine = engineWith(context, held.renderer)
  await engine.resumeFromGesture()
  context.currentTime = 10
  engine.play(cue, { at: 10, join: true })
  context.currentTime = 10.05
  await held.release()
  assert.ok(Math.abs(context.started[0].offset - 0.05) < 1e-9)
  engine.play(cue, { at: 10.2, join: true })
  assert.deepEqual([context.started[1].at, context.started[1].offset], [10.2, 0])
  assert.equal(engine.play(cue, { at: 0, join: true }), false, 'a cue that is over stays silent')
  assert.equal(context.started.length, 2)
})
