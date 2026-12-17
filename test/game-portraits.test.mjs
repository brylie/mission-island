import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { islandSaveFile } from '../server/save.ts'
import { everydayPortrait, readAppearance } from '../src/crew-appearance.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const custom = { uniform: 'default', skin: 'olive', details: 'dusting', brows: 'full', eyes: 'lifted', mouth: 'bow', face: 'angular', ears: 'swept', nose: 'straight', hair: 'waves', hairColor: 'silver', iris: 'amber' }
const legacy = { uniform: 'blue', skin: 'deep', eyes: 'narrow', mouth: 'quiet', face: 'long', ears: 'small', nose: 'high' }

test('a wardrobe favourite round-trips the chosen features and excludes preview controls', () => {
  const draft = readAppearance({ ...custom, expression: 'wink', view: 'quarter', sunGlare: 1 })
  const favourite = JSON.stringify(draft)
  assert.deepEqual(JSON.parse(favourite), custom)
  assert.deepEqual(readAppearance(JSON.parse(favourite)), custom)
  assert.deepEqual(readAppearance({ ...legacy, brows: 'toString', expression: 'talk' }), legacy)
})

test('two players see each other’s chosen features and keep them through a disk restart', (t) => {
  const h = setup(t)
  const first = h.join(tokens[0]), second = h.join(tokens[1])
  first.request('appearance', { appearance: { ...custom, expression: 'wink', talking: true } })
  second.request('appearance', { appearance: { ...legacy, brows: 'constructor', hair: 7, unknown: true } })
  h.advance()
  assert.deepEqual(second.state.players.find((p) => p.id === first.player.id).appearance, custom)
  assert.deepEqual(first.state.players.find((p) => p.id === second.player.id).appearance, legacy)

  const root = mkdtempSync(join(tmpdir(), 'mission-island-portraits-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const file = islandSaveFile(root, 5173)
  file.write(h.game.snapshotForSave())
  const saved = file.load()
  assert.deepEqual(saved.crew.find(({ token }) => token === tokens[0]).player.appearance, custom)
  assert.deepEqual(saved.crew.find(({ token }) => token === tokens[1]).player.appearance, legacy)
  const restarted = setup(t, { saved })
  assert.deepEqual(restarted.join(tokens[1]).player.appearance, legacy)
  assert.deepEqual(restarted.join(tokens[0]).player.appearance, custom)
})

test('restoring profiles drops unknown choices before broadcasting and keeps absent brows unset', (t) => {
  const obsolete = { ...legacy, brows: 'retired', details: 'missing', hair: false, expression: 'blink', facePaint: 'old' }
  const h = setup(t, { players: [player(0, undefined, { appearance: obsolete }), player(1, undefined, { appearance: legacy })] })
  const viewer = h.join(tokens[1])
  assert.deepEqual(viewer.player.appearance, legacy)
  assert.deepEqual(viewer.state.players.find((p) => p.id === 0).appearance, legacy)
  const returning = h.join(tokens[0])
  assert.deepEqual(returning.player.appearance, legacy)
  assert.equal(everydayPortrait(returning.player.appearance, 0).brows, 'natural')
  assert.equal(everydayPortrait(viewer.player.appearance, 1).brows, 'arch')
})
