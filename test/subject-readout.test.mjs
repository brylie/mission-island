import assert from 'node:assert/strict'
import test from 'node:test'
import { showSubjectReadout } from '../src/workbench/subject-readout.ts'

test('only the current crew readout follows the narrow viewport', (t) => {
  const narrow = { matches: true }
  const field = { parentElement: { id: 'viewport' } }
  const elements = {
    'subject-field': field,
    'subject-readout': {},
    'subject-observations': {},
    'asset-description': { after(node) { node.parentElement = { id: 'sidebar' } } },
    'biome-field': { before(node) { node.parentElement = { id: 'viewport' } } },
  }
  globalThis.document = { getElementById: (id) => elements[id] }
  globalThis.matchMedia = t.mock.fn(() => narrow)
  t.after(() => {
    delete globalThis.document
    delete globalThis.matchMedia
  })
  showSubjectReadout({ id: 'crew', readout: 'Sunbeam' })
  assert.equal(field.parentElement.id, 'sidebar')
  narrow.matches = false
  narrow.onchange()
  assert.equal(field.parentElement.id, 'viewport')
  showSubjectReadout({ id: 'crew', readout: 'Sunbeam' })
  assert.equal(globalThis.matchMedia.mock.callCount(), 1)
  narrow.matches = true
  narrow.onchange()
  assert.equal(field.parentElement.id, 'sidebar')
  showSubjectReadout({ id: 'boat' })
  assert.equal(field.parentElement.id, 'viewport')
  assert.equal(narrow.onchange, null)
  assert.equal(field.hidden, true)
})
