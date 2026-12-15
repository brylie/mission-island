import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readdirSync } from 'node:fs'
import { URL } from 'node:url'
import { actionHint } from '../src/actions.ts'
import { Buffer } from 'node:buffer'
import { maxSocketPayloadBytes } from '../src/protocol.ts'
import { firstWrap, threadCode } from '../src/wrap.ts'
import { frameFile, readFrameFile, opticalDefaults } from '../src/frames.ts'
import { daySeconds } from '../src/weather.ts'
import { clothingCatalog, onRail, fitting } from '../src/clothing-catalog.ts'
import { appearanceParts, skinTones, uniforms, anglerCost } from '../src/crew-appearance.ts'
import { clothingCounter } from '../src/farm.ts'
import { lockerSolids } from '../src/oilskin-locker.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { homeInteractions } from '../src/interactions/home.ts'
import { canOccupyGround, stepPlayerOnTerrain } from '../src/simulation/movement.ts'
import { walkingHeight } from '../src/terrain.ts'
import { crateHalfSize } from '../src/simulation/cargo.ts'
import { marketCover } from '../src/outfitter-site.ts'
import { crewHomes, jumpSpeed } from '../src/world.ts'
import { stockedPieces } from '../src/wardrobe-stock.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

function atWardrobe(id) {
  const { x, z } = crewHomes[id].wardrobe
  return player(id, { x, z: z - 0.55 })
}

test('players find their own wardrobe, see applied pieces, and recover them after a rejoin and restart', (t) => {
  const h = setup(t, { players: [atWardrobe(0), atWardrobe(1)] })
  const a = h.join(tokens[0])
  const b = h.join(tokens[1])
  for (const client of [a, b]) {
    assert.deepEqual(actionHint(client.state, client.player), ['E', 'Open your wardrobe'])
    client.request('interact')
    assert.equal(client.messages.at(-1).type, 'open-wardrobe')
  }
  const first = { ...readFrameFile(frameFile({ ...opticalDefaults, glasses: 'wing', lens: 'teal' })), face: 'long', build: 'broad', iris: 'sea', whiskers: 'beard', ears: 'large', uniform: 'default', skin: 'warm', shirt: 'blue', hat: 'none', hair: 'coils', hairColor: 'black' }
  const second = { uniform: 'default', skin: 'deep', hair: 'bun', hat: 'amber', trousers: 'sand-shorts', shoes: 'brown', eyes: 'narrow' }
  a.request('appearance', { appearance: { ...first, shoes: 'constructor', trousers: 42 } })
  b.request('appearance', { appearance: second })
  h.advance()
  assert.deepEqual(b.state.players[0].appearance, first)
  assert.deepEqual(a.state.players[1].appearance, second)
  a.close()
  assert.deepEqual(h.join(tokens[0]).player.appearance, first)

  const restarted = setup(t, { saved: h.game.snapshotForSave() })
  assert.deepEqual(restarted.join(tokens[1]).player.appearance, second)
  assert.deepEqual(restarted.join(tokens[0]).player.appearance, first)
})

test('work outfits respect shared qualifications while keeping the wearer’s personal and everyday choices', (t) => {
  const h = setup(t, { players: [atWardrobe(0), atWardrobe(1)] })
  const a = h.join(tokens[0])
  const everyday = { uniform: 'default', skin: 'deep', hair: 'short', nose: 'small', mouth: 'wide', shirt: 'blue', shoes: 'brown' }
  a.request('appearance', { appearance: { ...everyday, uniform: 'courier' } })
  a.request('appearance', { appearance: { ...everyday, uniform: 'rescue' } })
  h.advance()
  assert.deepEqual(a.player.appearance, everyday)

  const delivered = setup(t, { saved: h.game.snapshotForSave(), arrange: (save) => {
    save.world.mission = 'fire'
  } })
  const courier = delivered.join(tokens[0])
  courier.request('appearance', { appearance: { ...everyday, uniform: 'courier' } })
  courier.request('appearance', { appearance: { ...everyday, uniform: 'rescue' } })
  delivered.advance()
  assert.deepEqual(courier.player.appearance, { ...everyday, uniform: 'courier' })

  const qualified = setup(t, { saved: delivered.game.snapshotForSave(), arrange: (save) => {
    save.world.mission = 'complete'
  } })
  const left = qualified.join(tokens[0])
  const right = qualified.join(tokens[1])
  assert.equal(left.player.appearance.uniform, 'courier')
  for (const client of [left, right]) client.request('appearance', { appearance: { ...everyday, uniform: 'rescue' } })
  qualified.advance()
  assert.ok(left.state.players.every((entry) => entry.appearance.uniform === 'rescue'))
  left.request('appearance', { appearance: everyday })
  qualified.advance()
  assert.deepEqual(left.player.appearance, everyday)
  assert.deepEqual(right.player.appearance, { ...everyday, uniform: 'rescue' })
})

test('a returning profile keeps its default palette when the other slot is the only one available', (t) => {
  const h = setup(t)
  const first = h.join(tokens[0])
  const second = h.join(tokens[1])
  first.close()
  h.elapse(12_100)
  assert.equal(h.join(tokens[2]).player.id, 0)
  second.close()
  h.elapse(12_100)
  const returning = h.join(tokens[0])
  assert.equal(returning.player.id, 1)
  assert.equal(returning.player.appearanceBase, 0)
})

test('the last three crew coins buy one outfit for one player even when both purchase before the next tick', (t) => {
  const point = { x: clothingCounter.x, z: clothingCounter.z + 0.85 }
  const h = setup(t, { players: [player(0, point), player(1, point)], arrange: (save) => {
    save.crewCoins = anglerCost
  } })
  const a = h.join(tokens[0])
  const b = h.join(tokens[1])
  for (const client of [a, b]) {
    assert.deepEqual(actionHint(client.state, client.player), ['E', 'Browse the clothing counter'])
    client.request('interact')
    assert.equal(client.messages.at(-1).type, 'open-clothing-counter')
  }
  a.request('buy-angler')
  b.request('buy-angler')
  a.request('buy-angler')
  h.advance()
  const results = (client) => client.messages.filter((message) => message.type === 'angler-purchase').map((message) => message.result)
  assert.deepEqual(results(a), ['bought', 'already-owned'])
  assert.deepEqual(results(b), ['insufficient-funds'])
  assert.equal(a.player.ownsAngler, true)
  assert.equal(b.player.ownsAngler, false)
  assert.equal(a.state.crewCoins, 0)
  assert.equal(b.state.crewCoins, 0)

  const restarted = setup(t, { saved: h.game.snapshotForSave() })
  const buyer = restarted.join(tokens[0])
  const equip = (uniform) => {
    buyer.request('appearance', { appearance: { uniform, skin: 'warm' } })
    restarted.advance()
    assert.equal(buyer.player.appearance.uniform, uniform)
    assert.equal(buyer.state.crewCoins, 0)
  }
  equip('angler')
  equip('default')
  equip('angler')
})

test('purchasing from outside the counter leaves purchases and crew coins untouched', (t) => {
  const h = setup(t, { arrange: (save) => {
    save.crewCoins = anglerCost
  } })
  const a = h.join(tokens[0])
  a.request('buy-angler')
  h.advance()
  assert.equal(a.messages.at(-1).result, 'away')
  assert.equal(a.player.ownsAngler, false)
  assert.equal(a.state.crewCoins, anglerCost)
})

test('individual purchases unlock only the buyer’s matching piece and keep the rest of their outfit', (t) => {
  const point = { x: clothingCounter.x, z: clothingCounter.z + 0.82 }
  const h = setup(t, { players: [player(0, point), player(1, point)], arrange: (save) => {
    save.crewCoins = 3
  } })
  const a = h.join(tokens[0])
  const b = h.join(tokens[1])
  const pieces = { uniform: 'default', skin: 'warm', hat: 'amber', trousers: 'slate-shorts', shoes: 'brown' }
  a.request('appearance', { appearance: { ...pieces, shirt: 'coral' } })
  a.request('buy-clothing', { item: 'constructor' })
  h.advance()
  assert.deepEqual(a.player.appearance, pieces)
  assert.equal(a.state.crewCoins, 3)
  assert.equal(a.player.ownedClothes, undefined)

  a.request('buy-clothing', { item: 'coral-shirt' })
  assert.deepEqual(a.messages.at(-1), { type: 'clothing-purchase', item: 'coral-shirt', result: 'bought' })
  a.request('buy-clothing', { item: 'coral-shirt' })
  assert.equal(a.messages.at(-1).result, 'already-owned')
  b.request('buy-clothing', { item: 'lagoon-swimsuit' })
  a.request('buy-clothing', { item: 'lagoon-swimsuit' })
  assert.equal(a.messages.at(-1).result, 'insufficient-funds')
  a.request('appearance', { appearance: { ...pieces, shirt: 'coral' } })
  a.request('appearance', { appearance: { ...pieces, shirt: 'lagoon' } })
  b.request('appearance', { appearance: { ...pieces, shirt: 'lagoon', hat: 'none', shoes: 'bare' } })
  h.advance()
  assert.equal(a.state.crewCoins, 0)
  assert.equal(b.state.crewCoins, 0)
  assert.deepEqual(a.player.ownedClothes, ['coral-shirt'])
  assert.deepEqual(b.player.ownedClothes, ['lagoon-swimsuit'])
  assert.deepEqual(b.state.players[0].appearance, { ...pieces, shirt: 'coral' })
  assert.deepEqual(a.state.players[1].appearance, { ...pieces, shirt: 'lagoon', hat: 'none', shoes: 'bare' })

  const restarted = setup(t, { saved: h.game.snapshotForSave() })
  const swimmer = restarted.join(tokens[1])
  assert.deepEqual(swimmer.player.ownedClothes, ['lagoon-swimsuit'])
  swimmer.request('appearance', { appearance: { ...pieces, shirt: 'blue' } })
  restarted.advance()
  assert.equal(swimmer.player.appearance.trousers, 'slate-shorts')
  assert.equal(swimmer.player.appearance.shirt, 'blue')
  assert.equal(swimmer.state.crewCoins, 0)
})

test('each mix-and-match counter piece has its own shop portrait', () => {
  const rack = new URL('../src/assets/clothing/', import.meta.url)
  const images = readdirSync(rack).filter((file) => file.endsWith('.webp')).sort()
  const expected = Object.values(stockedPieces).flatMap((group) => Object.keys(group).map((id) => id + '.webp'))
  assert.deepEqual(images, expected.sort())
})

test('the Seabrook collection prices, unlocks, and restores all forty pieces independently', (t) => {
  const point = { x: clothingCounter.x, z: clothingCounter.z + 0.82 }
  const h = setup(t, { players: [player(0, point), player(1, point)], arrange: (save) => {
    save.crewCoins = 150
  } })
  const buyer = h.join(tokens[0])
  const observer = h.join(tokens[1])
  const collection = Object.values(stockedPieces).flatMap(Object.keys)
  for (const rack of Object.values(stockedPieces)) assert.equal(Object.keys(rack).length, 10)
  assert.equal(new Set(collection).size, 40)
  let remaining = 150
  for (const id of collection) {
    const { price, slot, choice } = clothingCatalog[id]
    const appearance = { uniform: 'default', skin: 'deep', [slot]: choice }
    observer.request('appearance', { appearance })
    buyer.request('buy-clothing', { item: id })
    buyer.request('buy-clothing', { item: id })
    assert.equal(buyer.messages.at(-1).result, 'already-owned')
    buyer.request('appearance', { appearance })
    h.advance()
    remaining -= price
    assert.equal(buyer.state.crewCoins, remaining)
    assert.equal(observer.state.crewCoins, remaining)
    assert.equal(buyer.player.appearance[slot], choice)
    assert.equal(observer.player.appearance[slot], undefined)
  }
  assert.deepEqual(buyer.player.ownedClothes, collection)
  assert.equal(observer.player.ownedClothes, undefined)
  const restarted = setup(t, { saved: h.game.snapshotForSave() })
  const returning = restarted.join(tokens[0])
  assert.deepEqual(returning.player.ownedClothes, collection)
  assert.equal(returning.state.crewCoins, remaining)
})

test('both crew stop in front of their locker and a former overlap moves once', (t) => {
  const starter = setup(t, { players: [atWardrobe(0), atWardrobe(1)] }).game.snapshotForSave()
  assert.equal(starter.lockers, true)
  delete starter.lockers
  for (const [id, solid] of lockerSolids.entries()) {
    const { x, z } = solid
    const walker = { player: player(id, { x, z: -8.46 }), verticalSpeed: 0 }
    for (let frame = 0; frame < 60; frame++) {
      stepPlayerOnTerrain(walker, [], { x: 0, z: 1 }, false, 1 / 30, () => -Infinity)
    }
    assert.ok(walker.player.z < z - solid.d / 2 && walker.player.z > -8.4)
    assert.equal(walker.player.y, 0)
    assert.equal(homeInteractions({ weather: { hour: 10 } }, walker.player).find(({ action }) => action === 'open-wardrobe')?.key, 'E')
    assert.ok(!canOccupyGround({ x, z: -7.08 }, 0.4, 0))
    starter.crew[id].player = player(id, { x, z: -7.08 })
  }
  const safe = prepareJuniperSave(starter)
  assert.equal(safe.lockers, true)
  assert.ok(safe.crew.every(({ player }) => canOccupyGround(player, 0.4, 0)))
  assert.equal(prepareJuniperSave(safe), safe)
  assert.ok(starter.crew.every(({ player }) => player.z === -7.08))
})

test('the dressed clothing stand keeps jumps out of the stock and a former landing restores on the street', (t) => {
  const cases = [{ x: 40.79, y: 0.54 }, { x: 41.45, y: 1.05 }]
  const save = setup(t, { players: cases.map(({ x, y }, id) => player(id, { x, y, z: 5.85 })) }).game.snapshotForSave()
  for (const [id, { x, y }] of cases.entries()) {
    const saved = save.crew[id].player
    Object.assign(saved, { x, z: 5.85, y, grounded: true })
  }
  delete save.outfitter
  const reloaded = setup(t, { saved: save })
  for (const [id, { x }] of cases.entries()) {
    const walker = { player: player(id, { x, z: 7.18 }), verticalSpeed: 0 }
    for (let frame = 0; frame < 60; frame++) {
      if (frame === 12) {
        walker.player.grounded = false
        walker.verticalSpeed = jumpSpeed
      }
      stepPlayerOnTerrain(walker, [], { x: 0, z: walker.player.z > 5.86 ? -1 : 0 }, false, 1 / 30, () => -Infinity)
      assert.ok(walker.player.z >= marketCover.z + marketCover.d / 2)
    }
    assert.ok(walker.player.grounded)
    assert.ok(walker.player.z < 6.75)
    assert.equal(homeInteractions({ weather: { hour: 10 } }, walker.player).find(({ action }) => action === 'open-clothing-counter')?.key, 'E')
    const restored = reloaded.join(tokens[id]).player
    assert.ok(canOccupyGround(restored, 0.18, 0))
    assert.ok(Math.hypot(restored.x - x, restored.z - 5.85) <= 2.01)
    assert.equal(restored.y, walkingHeight(restored))
  }
})

test('a load on the former market cases moves as a stack before physics and stays within reach after restart', (t) => {
  const previous = setup(t, { players: [player(0)] }).game.snapshotForSave()
  assert.equal(previous.outfitter, true)
  delete previous.outfitter
  // The top crate appears first in the save. The support still has to move first.
  const load = previous.world.items.filter((item) => item.kind === 'crate').slice(0, 2).reverse()
  assert.equal(load.length, 2)
  for (const [k, item] of load.entries()) {
    Object.assign(item, { x: 41.45, y: 1.05 + crateHalfSize * (1 + k * 2), z: 5.91, holder: null, delivered: false, onBed: false })
  }
  const position = (save, k) => save.world.items.find((item) => item.id === load[k].id)
  const moved = prepareJuniperSave(previous)
  const bottom = position(moved, 0), top = position(moved, 1)
  assert.ok(canOccupyGround(bottom, 0.65, 0))
  assert.ok(Math.hypot(bottom.x - load[0].x, bottom.z - load[0].z) < 3)
  assert.equal(bottom.x, top.x)
  assert.equal(bottom.z, top.z)
  assert.equal(load[0].z, 5.91)
  const h = setup(t, { saved: previous })
  h.join(tokens[0])
  h.advance(80)
  const settled = h.game.snapshotForSave()
  assert.equal(prepareJuniperSave(settled), settled)
  for (const k of [0, 1]) {
    const item = position(settled, k)
    assert.ok(Math.hypot(item.x - bottom.x, item.z - bottom.z) < 0.15)
    assert.ok(item.y < 2.1)
  }
})

test('optician files round trip by value and reject incomplete or unknown fittings before use', () => {
  const design = { ...opticalDefaults, glasses: 'mono', enamel: 'gold', bridge: 'low' }
  const file = frameFile({ ...design, uniform: 'rescue' })
  assert.deepEqual(readFrameFile(JSON.parse(JSON.stringify(file))), design)
  for (const invalid of [null, {}, { ...file, version: 2 }, { ...file, design: { ...design, enamel: 'constructor' } }, { ...file, design: { ...design, extra: true } }, { ...file, design: { ...design, glasses: 'none' } }]) {
    assert.equal(readFrameFile(invalid), undefined)
  }
})

test('the most verbose dressed appearance fits the real socket limit', () => {
  const longest = (options) => Object.keys(options).sort((a, b) => b.length - a.length)[0]
  const appearance = { uniform: longest(uniforms), skin: longest(skinTones), wrap: threadCode(firstWrap) }
  for (const [part, { choices }] of Object.entries(appearanceParts)) appearance[part] = longest(choices)
  const size = Buffer.byteLength(JSON.stringify({ type: 'appearance', appearance }))
  assert.ok(size <= maxSocketPayloadBytes, String(size))
})

test('the work rail returns, fitting is free and two shoppers cannot spend the same coins', (t) => {
  const point = { x: clothingCounter.x, z: clothingCounter.z + 0.82 }
  const h = setup(t, { players: [player(0, point), player(1, point)], arrange: (save) => {
    save.crewCoins = 2
  } })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  const today = a.state.islandTime
  const items = ['oilskin', 'fieldcoat', 'apron', 'signal']
  const chosen = items.find((id) => onRail(id, today) && clothingCatalog[id].price === 2)
  const later = items.find((id) => !onRail(id, today))
  for (const item of items)assert.ok([0, 1, 2, 3].some((day) => onRail(item, today + day * daySeconds)))
  const look = { uniform: 'rescue', skin: 'ivory', glasses: 'square', shirt: 'lagoon', stature: 'tall', build: 'lean', hair: 'waves', wrap: threadCode(firstWrap) }
  const draft = fitting(look, chosen)
  assert.equal(look.shirt, 'lagoon')
  assert.equal(draft.glasses, 'square')
  assert.equal(draft.uniform, 'default')
  assert.equal(fitting(look, 'rail-denim').shirt, undefined)
  a.request('buy-clothing', { item: later })
  assert.equal(a.messages.at(-1).result, 'rotated')
  a.request('buy-clothing', { item: chosen })
  b.request('buy-clothing', { item: chosen })
  a.request('buy-clothing', { item: chosen })
  assert.equal(b.messages.at(-1).result, 'insufficient-funds')
  assert.equal(a.messages.at(-1).result, 'already-owned')
  for (const client of [a, b])client.request('appearance', { appearance: draft })
  h.advance()
  assert.equal(a.player.appearance.shirt, chosen)
  assert.equal(b.player.appearance.shirt, undefined)
  assert.equal(a.state.crewCoins, 0)
  const saved = h.game.snapshotForSave()
  const offDay = [1, 2, 3].find((day) => !onRail(chosen, today + day * daySeconds))
  assert.ok(offDay)
  saved.islandTime = today + offDay * daySeconds
  const next = setup(t, { saved })
  const returned = next.join(tokens[0])
  assert.deepEqual(returned.player.appearance, draft)
  assert.ok(returned.player.ownedClothes.includes(chosen))
  assert.equal(next.join(tokens[1]).player.appearance.shirt, undefined)
})
