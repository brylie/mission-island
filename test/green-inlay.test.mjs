import assert from 'node:assert/strict'
import test from 'node:test'
import { gathering, greenModel, houseStock, joinerRoute } from '../src/assets/geometry/green-life.ts'
import { windRose } from '../src/assets/geometry/wind-rose.ts'
import { printRoom } from '../src/assets/geometry/print-room.ts'
import { printShop } from '../src/assets/geometry/penny-post.ts'
import { groundSurface } from '../src/audio/surface.ts'
import { canGrow } from '../src/assets/floor-community.ts'
import { setup, player, tokens } from './support/game-harness.mjs'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { crateHalfSize } from '../src/simulation/cargo.ts'
import { jumpSpeed } from '../src/world.ts'
import { walkingHeight } from '../src/terrain.ts'
import { canOccupyGround, stepPlayerOnTerrain } from '../src/simulation/movement.ts'
import { routeContactHeight } from '../src/route-contact.ts'
import { roseHeight } from '../src/green-crossing.ts'

test('the inlay joins both halves of the green with a walkable stone crossing', () => {
  for (let i = 0; i < 32; i++) {
    for (const fraction of [0, 0.3, 0.81, 0.99]) {
      const length = windRose.radius * fraction
      const x = windRose.x + length * Math.cos(i * Math.PI / 16)
      const z = windRose.z + length * Math.sin(i * Math.PI / 16)
      const p = { x, z }
      assert.equal(canGrow(p), false)
      assert.equal(groundSurface(p), 'pavement')
      assert.equal(routeContactHeight(p), roseHeight)
      assert.ok(canOccupyGround(p, 0.4, 0))
    }
  }
})

test('the booth keeps the workshop, printed proof and cargo square separate', () => {
  const { stall } = gathering
  const { board, printed, backing, boat, rail } = printRoom
  assert.ok(joinerRoute.drop.x - stall.x > stall.w / 2 + greenModel.stall.target.width / 2)
  assert.ok(stall.x - joinerRoute.workshop.x > stall.w / 2 + 0.4)
  assert.ok(canOccupyGround(joinerRoute.workshop, 0.4, 0))
  assert.ok(canOccupyGround(joinerRoute.drop, 0.4, 0))
  assert.ok(houseStock.slice(0, board.n).every((item) => ['wall', 'floor'].includes(item.category)))
  const [width, height, depth] = printShop.woodcut.frame
  assert.ok(printed.x + width / 2 < backing.w / 2)
  assert.ok(printed.x - width / 2 > board.left + board.pitch * board.n)
  assert.ok(printed.y + height / 2 < rail.y - rail.height / 2)
  assert.ok(printed.z + depth / 2 <= backing.z - backing.d / 2)
  for (const [along, , , beam] of printShop.hull) {
    assert.ok(Math.abs(boat.x + along * boat.scale) < rail.w / 2)
    assert.ok(Math.abs(boat.z) + beam * boat.scale < stall.d / 2)
  }
})

test('Kit braces the posts and the little mast clears the header and striped awning', () => {
  const { boat, rail, pennants } = printRoom
  const { height, post, stock, edge, tilt, brace, lip, cloth } = greenModel.stall
  assert.ok(Math.abs(edge - Math.sin(tilt) * brace / 2) < post / 2)
  assert.ok(Math.abs(edge - Math.cos(tilt) * brace / 2) < post / 2)
  assert.ok(stock < post)
  const bottom = Math.min(...printShop.hull.map((row) => row[2]))
  const mast = rail.y + rail.height / 2 + boat.foot + boat.scale * (printShop.mastY + printShop.mast[2] / 2 - bottom)
  assert.ok(mast < height - post / 2)
  assert.ok(mast < height + lip + boat.z * Math.tan(cloth.tilt) - cloth.thickness)
  assert.ok(mast < pennants.y - pennants.slack)
})

test('a running jump stops at the workshop instead of landing inside the shelf', () => {
  for (const x of [53.34, 53.8, 54.47]) {
    const actor = { player: player(0, { x, z: 47.78 }), verticalSpeed: 0 }
    for (let frame = 0; frame < 60; frame++) {
      if (frame === 7) {
        actor.player.grounded = false
        actor.verticalSpeed = jumpSpeed
      }
      stepPlayerOnTerrain(actor, [], { x: 0, z: 1 }, false, 1 / 30, () => -Infinity)
      assert.ok(actor.player.z < gathering.stall.z - gathering.stall.d / 2)
    }
    assert.ok(actor.player.grounded)
    assert.equal(actor.player.y, walkingHeight(actor.player))
  }
})

test('an earlier landing and stacked cargo at the stall survive the change to a full-height stand', (t) => {
  const { x, z, h } = gathering.stall
  const old = setup(t, { players: [player(0)] }).game.snapshotForSave()
  assert.equal(old.printStand, true)
  delete old.printStand
  Object.assign(old.crew[0].player, { x: x + 1, z, y: h, grounded: true })
  const stack = old.world.items.filter((item) => item.kind === 'crate').slice(0, 2).reverse()
  for (const [k, item] of stack.entries()) {
    Object.assign(item, { x: x - 1, z, y: h + crateHalfSize * (1 + 2 * k), holder: null, delivered: false, onBed: false })
  }
  const fresh = prepareJuniperSave(old)
  assert.equal(fresh.printStand, true)
  assert.equal(prepareJuniperSave(fresh), fresh)
  const [base, lid] = stack.map(({ id }) => fresh.world.items.find((i) => i.id === id))
  assert.equal(base.x, lid.x)
  assert.equal(base.z, lid.z)
  assert.ok(canOccupyGround(base, 0.65, 0))
  assert.equal(stack[0].z, z)
  const game = setup(t, { saved: old })
  const walker = game.join(tokens[0]).player
  assert.ok(canOccupyGround(walker, 0.18, 0))
  assert.equal(walker.y, walkingHeight(walker))
  assert.ok(Math.hypot(walker.x - x - 1, walker.z - z) < 3)
  game.advance(80)
  for (const { id } of stack) {
    const item = game.game.snapshotForSave().world.items.find((i) => i.id === id)
    assert.ok(Math.hypot(item.x - base.x, item.z - base.z) < 0.15)
    assert.ok(item.y < 2.1)
  }
})
