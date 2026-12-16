import assert from 'node:assert/strict'
import test from 'node:test'
import { restoreSkiff, stepSkiff } from '../server/skiff.ts'
import { skiffStart } from '../src/world.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { platforms } from '../src/assets/geometry/curiosity.ts'
import { atWalk } from '../src/curiosity-sites.ts'
import { interactions } from '../src/interaction-options.ts'
import { crateHalfSize } from '../src/simulation/cargo.ts'
import { groundHeight, walkingHeight } from '../src/terrain.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

test('the skiff stops at the arch and exposed piles but a parallel passage stays open', () => {
  for (const [site, x, z, obstacle] of [['arch', -10, -0.9, -platforms.tide.support], ['landing', -9, -3.09, platforms.landing.posts[3][0]]]) {
    const at = (u, v) => ({ ...atWalk(site, [u, v]), heading: Math.PI / 2 })
    assert.deepEqual(restoreSkiff(at(obstacle, z)), { ...skiffStart, speed: 0 })
    for (const hz of [30, 60]) {
      for (const off of [0, -6]) {
        const boat = restoreSkiff(at(x, z + off))
        assert.equal(boat.x, at(x, z).x)
        for (let i = 0; i < hz * 5; i++) stepSkiff(boat, [{ x: 0, z: 1 }], 1 / hz)
        if (off) assert.ok(boat.x > at(0, z).x + 3, site + ' seaward')
        else {
          assert.ok(boat.x < at(obstacle, z).x - 1.5 && boat.x > at(x, z).x + 1, site)
          assert.deepEqual(restoreSkiff({ x: boat.x, z: boat.z, heading: boat.heading }), { ...boat, speed: 0 })
          const stopped = boat.x
          for (let i = 0; i < hz; i++) stepSkiff(boat, [{ x: 0, z: -1 }], 1 / hz)
          assert.ok(boat.x < stopped - 0.5)
        }
      }
    }
  }
})

test('a delivery crate put down on the boards survives a reload and remains within reach', (t) => {
  for (const [site, offset] of [['house', [0.6, -0.75]], ['house', [-4.3, 0]], ['camp', [0, -0.85]], ['landing', [0, -1.08]]]) {
    const p = atWalk(site, offset)
    const who = player(0, p, { y: walkingHeight(p), heading: offset[1] === 0 ? Math.PI / 2 : 0 })
    const h = setup(t, { players: [who], arrange(save) {
      save.world.items[0].holder = 0
    } })
    const a = h.join(tokens[0])
    h.advance()
    a.request('interact', { choice: { action: 'put-down' } })
    const settled = (crew) => {
      const item = crew.state.items[0]
      assert.equal(item.holder, null)
      const floor = walkingHeight(item)
      assert.ok(Math.abs(item.y - floor - crateHalfSize) < 0.035, JSON.stringify({ site, floor, item }))
      assert.ok(interactions(crew.state, crew.player).some((o) => o.action === 'pick-up' && o.subject === 0), site)
    }
    h.advance(120)
    settled(a)
    const fresh = setup(t, { saved: h.game.snapshotForSave() })
    const b = fresh.join(tokens[0])
    fresh.advance(120)
    settled(b)
    b.request('interact', { choice: { action: 'pick-up', subject: 0 } })
    fresh.advance()
    assert.equal(b.state.items[0].holder, 0)
  }
})

test('an earlier walk save clears the wind rail once and leaves the crew on the old deck alone', (t) => {
  const centre = atWalk('birds')
  const h = setup(t, { players: [player(0, centre), player(1, atWalk('house'), { y: platforms.house.level })] })
  const save = h.game.snapshotForSave()
  assert.equal(save.windRail, true)
  delete save.windRail
  Object.assign(save.crew[0].player, { ...centre, y: groundHeight(centre) })
  const next = prepareJuniperSave(save)
  const p = next.crew[0].player
  assert.ok(Math.hypot(p.x - centre.x, p.z - centre.z) > 0.5)
  assert.equal(p.y, walkingHeight(p))
  assert.deepEqual(next.crew[1].player, save.crew[1].player)
  assert.equal(prepareJuniperSave(next), next)
})

test('old saves move off a new cabin wall once, current saves keep a player on deck', (t) => {
  const camp = atWalk('camp', [platforms.camp.left, 0])
  const h = setup(t, { players: [player(0, atWalk('house'), { y: platforms.house.level })] })
  const save = h.game.snapshotForSave()
  assert.equal(save.walkSites, true)
  assert.equal(prepareJuniperSave(save), save)
  delete save.walkSites
  Object.assign(save.crew[0].player, { ...camp, y: groundHeight(camp) })
  const next = prepareJuniperSave(save)
  const p = next.crew[0].player
  assert.ok(Math.hypot(p.x - camp.x, p.z - camp.z) > platforms.camp.wall)
  assert.equal(p.y, walkingHeight(p))
  assert.equal(prepareJuniperSave(next), next)
})
