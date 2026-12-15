import assert from 'node:assert/strict'
import { test } from 'node:test'
import { firstWrap, threadCode, wrapFile, unpackWrap, readWrapFile } from '../src/wrap.ts'
import { readAppearance } from '../src/crew-appearance.ts'

test('wraps are a drawing and a small set of fabric choices, never an equipment grant', () => {
  const pattern = { ...firstWrap, badge: '300020001'.repeat(9), cut: 'pennant', fabric: 'satin' }
  const exportFile = wrapFile(pattern)
  assert.deepEqual(readWrapFile(JSON.parse(JSON.stringify(exportFile))), pattern)
  const code = threadCode(pattern)
  assert.deepEqual(unpackWrap(code), pattern)
  for (const invalid of ['', code + '1', '9' + code.slice(1), code.slice(1), {}, code.slice(0, -1) + '5']) assert.equal(unpackWrap(invalid), undefined)
  for (const change of [{ badge: '1' }, { badge: 'x'.repeat(81) }, { shirt: 'apron' }, { cut: 'toString' }, { mark: 'magenta' }]) {
    assert.equal(readWrapFile({ ...exportFile, design: { ...pattern, ...change } }), undefined)
  }
  assert.equal(readWrapFile({ ...exportFile, version: 2 }), undefined)
})

test('a malformed cloth design leaves an older look intact', () => {
  const prior = { uniform: 'blue', skin: 'sienna', hair: 'bun' }
  const code = threadCode(firstWrap)
  assert.deepEqual(readAppearance({ ...prior, wrap: code }), { ...prior, wrap: code })
  for (const wrap of [undefined, {}, code + '9', '9'.repeat(89), '123', false]) {
    assert.deepEqual(readAppearance({ ...prior, wrap }), prior)
  }
})
