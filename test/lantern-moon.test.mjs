import { URL } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { almanacLength, berthAlmanac, islandNight, lanternMoon, moonName } from '../src/lantern-moon.ts'
import { daySeconds } from '../src/weather.ts'
import { landscapeLink, readLandscapeView } from '../src/playtest-link.ts'
import { player, setup, tokens } from './support/game-harness.mjs'
import { lanternWater as pond } from '../src/assets/geometry/lantern-site.ts'

test('the calendar has a dark night with no residual light and later returns to rose', () => {
  for (const hour of [0, 5, 6, 9, 12, 17.45, 18, 19.2, 22.58]) {
    const dark = lanternMoon(4, hour, 0)
    assert.deepEqual([dark.lit, dark.strength, dark.light], [0, 0, 0])
  }
  assert.equal(berthAlmanac(7 * daySeconds), 'Rose Moon tomorrow')
  assert.equal(berthAlmanac(3 * daySeconds), 'Starlight tomorrow')
  assert.equal(moonName(8), 'Rose Moon')
  const pearl = lanternMoon(0, 20, 0), rose = lanternMoon(8, 20, 0)
  assert.equal(pearl.lit, 1)
  assert.ok(rose.light > 0 && rose.tint[0] > pearl.tint[0])
  assert.deepEqual(rose, lanternMoon(8 + almanacLength, 20, 0))
  assert.ok(lanternMoon(8, 20, 1).light < rose.light)
  assert.equal(lanternMoon(0, 13, 0).strength, 0)
  assert.equal(lanternMoon(0, 17.45, 0).light, 0)
  assert.ok(lanternMoon(6, 18, 0).y > 0.8)
  assert.ok(lanternMoon(2, 22, 0).y < 0 && lanternMoon(2, 5, 0).y > 0.8)
  for (let night = 0; night < almanacLength; night++) {
    const dusk = (night + 0.5) * daySeconds
    assert.equal(islandNight(dusk), islandNight(dusk + daySeconds * 0.49))
    const { x, y, z } = lanternMoon(night, 23.999999, 0)
    const next = lanternMoon(night, 0, 0)
    assert.ok(Math.hypot(next.x - x, next.y - y, next.z - z) < 0.000001)
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 0.000001)
  }
})

test('the same sky can be inspected through a Workbench link without affecting saves', () => {
  const view = { focus: [-432, 264], camera: { target: [-432, 4, 264], alpha: -1.3, beta: 1.1, radius: 6, fov: 0.8 }, hour: 21, rain: 0, islandNight: 9, time: 0, grid: false, wireframe: false }
  const link = new URL(landscapeLink('http://localhost/', view))
  assert.deepEqual(readLandscapeView(link.searchParams), view)
  for (const input of ['0', '8.5', '17', '1e100', 'hi']) {
    link.searchParams.set('moon', input)
    assert.equal(readLandscapeView(link.searchParams), undefined)
  }
})

test('a current swimming crew and its shared evening survive a host restart at both speeds', (t) => {
  for (const minutes of [8, 60]) {
    const h = setup(t, {
      players: [player(0, { x: pond.x, z: pond.z }), player(1, { x: pond.x + 2, z: pond.z })],
      arrange(save) {
        save.islandTime = daySeconds * 8 + 300
        save.dayMinutes = minutes
        save.mill = true
      },
    })
    const a = h.join(tokens[0]), b = h.join(tokens[1])
    h.advance(5)
    assert.ok(a.player.swimming && b.player.swimming)
    assert.equal(moonName(islandNight(a.state.islandTime)), 'Rose Moon')
    assert.deepEqual(a.state.weather, b.state.weather)
    const other = setup(t, { saved: h.game.snapshotForSave() })
    const c = other.join(tokens[0])
    other.advance(5)
    assert.ok(c.player.swimming)
    assert.equal(moonName(islandNight(c.state.islandTime)), 'Rose Moon')
  }
})
