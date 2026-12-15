import test from 'node:test'
import assert from 'node:assert/strict'
import { player, setup, tokens } from './support/game-harness.mjs'
import { yard } from '../src/assets/geometry/yard.ts'
import { choose, dream, newBook, openingAt, openSail, readPetals, sails, validBook } from '../src/sailbloom.ts'
import { validGarden } from '../src/yard.ts'
import { calendarRate } from '../src/weather.ts'

test('ink and fold come from opposite flowers and their opening hours can surprise either designer', () => {
  const book = newBook()
  const seen = new Set()
  const a = sails[book.left], b = sails[book.right]
  for (let i = 0; i < 250; i++) {
    const next = dream(book, i)
    assert.ok((next.tint === a.tint && next.cut === b.cut) || (next.tint === b.tint && next.cut === a.cut))
    assert.ok([a.light, b.light].includes(next.light))
    assert.equal(dream(JSON.parse(JSON.stringify(book)), i), next)
    seen.add(next.id)
  }
  assert.equal(seen.size, 4)
})

test('the barrel keeps each distinct sail once and keeps opening over a rest at either pace', () => {
  for (const minutes of [8, 60]) {
    const book = newBook()
    let now = 0
    const press = (action, id) => choose(book, { page: book.page, action, id }, 0, now, minutes)
    for (let i = 0; i < 8; i++) {
      assert.ok(press('grow', book.left))
      const bud = book.bud.id
      assert.equal(press('right', 6), false)
      assert.equal(press('left', 5), false)
      assert.equal(press('show', book.right), false)
      assert.ok(validBook(book, now))
      now += 16 * calendarRate(minutes)
      assert.ok(Math.abs(openingAt(book, now) - 0.5) < 1e-8)
      assert.equal(openSail(book, now), false)
      now += 480
      assert.ok(openSail(book, now))
      assert.equal(openSail(book, now), false)
      assert.equal(book.show, bud)
      assert.ok(book.kept.includes(bud))
      assert.ok(validGarden({ pieces: [], flowers: book }, now))
    }
    assert.ok(press('right', book.show))
    assert.ok(press('show', book.left))
    assert.ok(press('grow', book.left))
    assert.equal(press('grow', book.left), false)
  }
})

test('a visit to the paint box lets two designers change the same barrel without overwriting an unseen choice', (t) => {
  const h = setup(t, { players: [player(0, yard.invitation), player(1, yard.invitation)] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  const send = (who, action, id, page) => who.request('sailbloom', { move: { action, id, page } })
  send(a, 'left', 6, 0)
  h.advance()
  assert.equal(a.state.greenLife.garden?.flowers, undefined)
  const at = { col: 2, row: 3, colour: 3, turn: 1 }
  a.request('arrange', { decision: { id: 'petals', version: 0, at } })
  send(a, 'left', 6, 0)
  send(b, 'right', 5, 0)
  h.advance()
  const book = () => a.state.greenLife.garden.flowers
  assert.equal(book().left, 6)
  assert.equal(book().right, 10)
  send(b, 'right', 5, 1)
  send(a, 'grow', 6, 2)
  send(b, 'grow', 6, 2)
  h.advance()
  assert.deepEqual(book(), b.state.greenLife.garden.flowers)
  assert.deepEqual([book().page, book().byLeft, book().byRight], [3, 0, 1])
  const id = book().bud.id
  a.close()
  b.request('arrange', { decision: { id: 'petals', version: 1, at: null } })
  h.advance()
  const saved = h.game.snapshotForSave()
  const fresh = setup(t, { saved })
  const other = fresh.join(tokens[1])
  assert.equal(other.state.greenLife.garden.flowers.bud.id, id)
  fresh.advance(1000)
  other.request('arrange', { decision: { id: 'petals', version: 2, at } })
  fresh.advance()
  const again = fresh.join(tokens[0])
  assert.deepEqual(again.state.greenLife.garden, other.state.greenLife.garden)
  assert.equal(again.state.greenLife.garden.flowers.show, id)
  assert.equal(again.state.greenLife.garden.pieces[0].version, 3)
})

test('unknown prints, guessed gifts, stale pages and impossible opening times cannot spoil the book', () => {
  for (const bad of [false, null, [], {}, { action: 'stash', id: 1, page: 0 }, { action: 'left', id: 12, page: 0 }, { action: 'grow', id: 1, page: -1 }]) assert.equal(readPetals(bad), undefined)
  const book = newBook()
  assert.equal(choose(book, { page: 0, id: 8, action: 'show' }, 0, 0), false)
  for (const bad of [null, [], { page: NaN }, { byLeft: 2 }, { kept: [0] }, { kept: [...book.kept, 6] }, { left: 11 }, { bud: { id: 1, start: 5, end: 4 } }, { bud: { id: 8, start: 7, end: 23 } }]) {
    assert.equal(validBook(bad ? { ...book, ...bad, ...(Array.isArray(bad) ? { kept: bad } : {}) } : bad, 5), false)
  }
})
