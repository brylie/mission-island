import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseStoryDraft, serializeStoryDraft, storyDraft } from '../src/storylines/authoring.ts'
import { remarkAdvisories } from '../src/storylines/remark-advice.ts'

const line = { id: 'mara-late', resident: 'mara', text: 'Still awake?' }

test('a late-night line gets advice without blocking a draft round trip', () => {
  const draft = storyDraft()
  assert.deepEqual(draft.remarks.flatMap(remarkAdvisories), [])
  const late = { ...line, hours: [22, 4], stop: ['home'] }
  draft.remarks.push(late)
  const [warning] = remarkAdvisories(late)
  assert.equal(warning.id, late.id)
  assert.equal(warning.severity, 'warning')
  assert.match(warning.message, /outdoors/)
  assert.deepEqual(parseStoryDraft(serializeStoryDraft(draft)).draft, draft)
})

test('hours can wrap, end exclusively and admit short walks within the hour', () => {
  assert.deepEqual(remarkAdvisories({ ...line, hours: [22, 7], stop: ['walking'] }), [])
  assert.equal(remarkAdvisories({ ...line, hours: [22, 6], stop: ['walking'] }).length, 1)
  assert.deepEqual(remarkAdvisories({ ...line, hours: [18, 4], stop: ['home'] }), [])
  assert.equal(remarkAdvisories({ ...line, hours: [12, 13], stop: ['home'] }).length, 1)
  assert.deepEqual(remarkAdvisories({ ...line, hours: [12, 13], stop: ['home', 'work'] }), [])
})

test('wronged or wary needs a reportable favor, including for shared lines', () => {
  const wary = { ...line, standing: ['wronged', 'wary'] }
  assert.match(remarkAdvisories(wary)[0].message, /steady/)
  assert.deepEqual(remarkAdvisories({ ...wary, standing: ['steady', 'wary'] }), [])
  assert.deepEqual(remarkAdvisories({ ...wary, resident: 'wren' }), [])
  assert.deepEqual(remarkAdvisories({ ...wary, resident: 'island' }), [])
})
