import assert from 'node:assert/strict'
import test from 'node:test'
import { goldfinch as g, organKit } from '../src/assets/geometry/goldfinch.ts'
import { emptyCart, emptySong } from '../src/goldfinch.ts'
import { nextDawn } from '../src/weather.ts'
import { musicSpace, renderCrank, roadSong, whistleCue } from '../src/audio/road-song.ts'
import { handSong as notes } from '../src/assets/audio/goldfinch.ts'
import { previewOrgan } from '../src/workbench/organ-preview.ts'

test('both cranks play at the cart, only once, without replay after a time jump', () => {
  const song = { ...emptySong(), along: g.stage, home: 0, free: 0 }
  const cart = emptyCart()
  const heard = []
  const play = roadSong({ play: (cue, { position }) => heard.push([cue.key, position.x, position.z]) })
  const frame = (time) => ({ song, cart, time, now: nextDawn(0), hour: 10 })
  const listener = { ...g.market, y: 1.7 }
  play(listener, frame(8))
  play(listener, frame(8.02))
  assert.equal(heard.length, 0)
  cart.chorus = cart.reply = 8.04
  play(listener, frame(8.04))
  play(listener, frame(8.04))
  play(listener, frame(8.06))
  assert.deepEqual(heard, [notes.low, notes.high].map((part) => ['organ:' + part[0][1], listener.x, listener.z]))
  assert.ok(musicSpace(listener, frame(9)) < 1)
  assert.equal(musicSpace(g.hollow, frame(9)), 1)
  assert.equal(musicSpace({ ...listener, z: listener.z + 30 }, frame(9)), 1)
  const joining = roadSong({ play: () => assert.fail('Replayed an elapsed strike') })
  for (const t of [8.12, 8.18, 30, 8.12, 8.18]) joining(listener, frame(t))
  play(listener, frame(110))
  play(listener, frame(110.05))
  assert.equal(heard.length, 2)
  assert.equal(musicSpace(listener, frame(110)), 1)
  for (const key of [0, notes.high[0][1], notes.reeds.length, whistleCue().job.traits.key]) {
    const samples = renderCrank(key)
    assert.ok(samples.every(Number.isFinite))
    assert.ok(samples.some((sample) => Math.abs(sample) > 0.1))
  }
})

test('the bench replays the same axle path after seeks and changes in bearing', () => {
  const preview = previewOrgan()
  const settings = { musicBox: 'solo', pullAcross: 0.2, hour: 9 }
  const first = preview(9, settings).sample.song.along
  preview(22, settings)
  assert.equal(preview(9, settings).sample.song.along, first)
  assert.ok(preview(9, { ...settings, pulley: true }).sample.song.along > first)
  assert.ok(preview(9, { ...settings, musicBox: 'pair' }).sample.song.along > first)
  assert.equal(preview(34, settings).sample.song.along, g.stage)
  const concert = { ...settings, performers: true, musicBox: 'market' }
  assert.equal(preview(2, concert).sample.watching.x, g.market.x - organKit.keysAtMarket.reachX)
  assert.deepEqual(preview(2, { ...concert, harmony: true }).sample.watching, { x: g.market.x, z: g.market.z + organKit.keysAtMarket.threshold })
})
