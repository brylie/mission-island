import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clientRates } from '../src/client-rates.ts'
import { buildMarkRecord } from '../src/playtest-mark-record.ts'

test('client rates count frames and snapshots independently over actual elapsed time', () => {
  const meter = clientRates()
  assert.equal(meter.rendered(50), undefined)
  meter.received(100)
  for (let i = 1; i <= 30; i++) {
    meter.received(100 + i * 33)
    if (i % 2 === 0) assert.equal(meter.rendered(100 + i * 33), undefined)
  }
  assert.deepEqual(meter.rendered(1350), { renderFps: 13, worldUpdatesPerSecond: 24 })
  assert.deepEqual(meter.rendered(2350), { renderFps: 1, worldUpdatesPerSecond: 0 })
  meter.clear()
  assert.equal(meter.read(), undefined)
  assert.equal(meter.rendered(12000), undefined)
  meter.received(12000)
  assert.equal(meter.rendered(12001), undefined)
})

test('a saved mark includes the active detail even before a complete sample', () => {
  const island = { hour: 6, rain: 0, clock: 10 }
  const input = { origin: 'http://localhost', mode: 'development', weather: { hour: 6, rain: 0 }, clock: 10, layout: {} }
  for (const client of [{ graphicsTier: 'high' }, { graphicsTier: 'low', renderFps: 28, worldUpdatesPerSecond: 30 }]) {
    assert.deepEqual(buildMarkRecord({ ...input, client }).island, { ...island, ...client })
  }
})
