import assert from 'node:assert/strict'
import test from 'node:test'
import { bindPreviewNotice } from '../src/mark-shortcut.ts'

test('checkpoint preview explains M once without intercepting text, shortcuts or other dialogs', (t) => {
  globalThis.HTMLElement = class extends globalThis.EventTarget {
    matches() { return this.editing }
  }
  const keys = new globalThis.HTMLElement()
  const row = { hidden: true, querySelector: () => ({}) }
  const notices = []
  globalThis.window = keys
  globalThis.document = {
    body: { append: (notice) => notices.push(notice) },
    createElement: () => ({ setAttribute() {} }),
    getElementById: () => row,
  }
  t.after(() => {
    delete globalThis.window
    delete globalThis.HTMLElement
    delete globalThis.document
  })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let ready = false
  const press = (props = {}) => keys.dispatchEvent(Object.assign(new globalThis.Event('keydown', { cancelable: true }), { code: 'KeyM' }, props))
  bindPreviewNotice(() => ready)
  bindPreviewNotice(() => ready)
  assert.equal(row.hidden, false)
  assert.equal(notices.length, 1)
  assert.ok(press())
  ready = true
  keys.editing = true
  assert.ok(press())
  keys.editing = false
  for (const props of [{ repeat: true }, { isComposing: true }, { ctrlKey: true }, { altKey: true }, { metaKey: true }, { code: 'KeyV' }]) assert.ok(press(props))
  assert.equal(notices[0].textContent, undefined)
  assert.equal(press(), false)
  assert.match(notices[0].textContent, /Marking unavailable in this preview.*screenshot/)
  t.mock.timers.runAll()
  assert.equal(notices[0].textContent, '')
})
