import test from 'node:test'
import assert from 'node:assert/strict'
import { player, setup, tokens } from './support/game-harness.mjs'
import { pianoKeys, pianoMelodies } from '../src/assets/audio/ferry-tune.ts'
import { firstGreen } from '../src/green-life.ts'
import { rooms } from '../src/garden-sites.ts'
import { startMelody } from '../src/piano.ts'
import { createFerryMusic, hearPianoKey } from '../src/audio/ferry-tune.ts'
import { renderJob } from '../src/audio/recipes.ts'

const keyPress = (client, subject) => client.request('interact', { choice: { action: 'piano-key', subject } })
const heard = (client) => client.messages.filter(({ type }) => type === 'piano-key').map(({ note }) => note)

test('Only installed pianos in reach play notes, with room for two independent chords', (t) => {
  const { x, z } = rooms[0].piano
  const h = setup(t, {
    players: [player(0, { x: x - 0.43, z: z + 1.12 }), player(1, { x: x + 0.43, z: z + 1.12 })],
    arrange(save) {
      const life = save.world.greenLife = firstGreen()
      for (const room of life.rooms) room.owned.push('piano')
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  a.request('interact', { choice: { action: 'play-piano', subject: 0 } })
  assert.ok(a.messages.some(({ type }) => type === 'open-piano'))
  assert.ok(!b.messages.some(({ type }) => type === 'open-piano'))
  for (const note of [-1, 0.5, 15, 99, 0, 0, 4, 7, 12, 14]) keyPress(a, note)
  keyPress(b, 14)
  assert.deepEqual(heard(a), [0, 4, 7, 12, 14])
  assert.deepEqual(heard(b), heard(a))
  h.advance(8)
  keyPress(a, 0)
  assert.equal(heard(b).length, 6)
  assert.deepEqual(a.state.music, b.state.music)
  assert.equal(h.game.snapshotForSave().world.music, undefined)
})

test('Bare cupboard stays silent', (t) => {
  const { x, z } = rooms[0].piano
  const h = setup(t, { players: [player(0, { x, z: z + 1.12 })] })
  const a = h.join(tokens[0])
  keyPress(a, 0)
  assert.deepEqual(heard(a), [])
})

test('Both ferry answers lead into a whole cycle of distinct melodies. No frame repeats or stale starts', () => {
  const state = { islandTime: 0 }
  const sounds = []
  const listen = createFerryMusic({ play: ({ job }) => sounds.push(job) })
  for (let i = 0; i <= pianoMelodies.length; i++) {
    startMelody(state, 0)
    startMelody(state, 1)
    listen(state)
    listen(state)
    state.islandTime += 1000
  }
  createFerryMusic({ play: () => assert.fail() })(state)
  assert.equal(sounds.length, (pianoMelodies.length + 1) * 2)
  for (const room of [0, 1]) {
    const sequence = sounds.filter(({ traits }) => traits.index === room).map(({ traits }) => traits.melody)
    assert.equal(sequence[0], room)
    assert.equal(sequence.at(-1), room)
    assert.equal(new Set(sequence.slice(0, -1)).size, pianoMelodies.length)
  }
  for (const job of sounds) assert.ok(renderJob(job).some(Boolean))
})

test('All fifteen spatial keys sound nearby and stay quiet at a distance', () => {
  const cues = []
  const engine = { state: () => 'running', play: (cue, options) => cues.push({ cue, options }) }
  const { x, z, h } = rooms[1].piano
  for (const note of pianoKeys.keys()) {
    hearPianoKey(engine, { x, z }, 1, note)
    hearPianoKey(engine, { x: x + 50, z }, 1, note)
  }
  assert.equal(cues.length, 15)
  for (const { cue, options } of cues) {
    assert.deepEqual(options.position, { x, y: h, z })
    assert.ok(renderJob(cue.job).some(Boolean))
  }
})
