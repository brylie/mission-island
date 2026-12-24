import test from 'node:test'
import assert from 'node:assert/strict'
import { player, setup, tokens } from './support/game-harness.mjs'
import { gathering, houseStock, joinerRoute } from '../src/assets/geometry/green-life.ts'
import { rooms } from '../src/garden-sites.ts'
import { firstGreen, succession } from '../src/green-life.ts'
import { listing } from '../src/workshop.ts'
import { validGreenLife } from '../server/green-life.ts'
import { currentDrawing, nextRound } from '../src/island-post.ts'
import { ferryStages, initialFerryRepair } from '../src/ferry-repair.ts'
import { daySeconds } from '../src/weather.ts'
import { walkingHeight } from '../src/terrain.ts'
import { defaultInteraction } from '../src/interaction-options.ts'
import { kit } from '../src/worlds/starter/residents/kit.ts'
import { blankRecord } from '../src/residents/trust.ts'

const near = (target, z = -1.32) => ({ x: target.x, z: target.z + z })
const act = (client, action, subject) => client.request('interact', { choice: { action, subject } })
function at(t, point, arrange = () => {}, saved) {
  const h = setup(t, {
    saved,
    players: [player(0, point), player(1, point)],
    arrange(save) {
      for (const { player: p } of save.crew) Object.assign(p, point, { x: point.x + (p.id ? 0.43 : -0.43), y: walkingHeight(point) })
      arrange(save)
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  return { h, a, b }
}

test('Green purchases recheck the bank, cottage and range. Guests can play but cannot duplicate a phrase', (t) => {
  const { h, a, b } = at(t, near(gathering.stall), (save) => {
    delete save.world.greenLife
    save.crewCoins = 18
  })
  const buy = (client) => act(client, 'choose-finish', houseStock.findIndex(({ id }) => id === 'piano'))
  assert.equal(defaultInteraction(a.state, a.player).action, 'green-shop')
  buy(a)
  buy(a)
  buy(b)
  h.advance()
  assert.equal(a.state.crewCoins, 0)
  assert.deepEqual(b.state.greenLife.rooms.map((room) => room.owned), [['piano'], []])
  const returned = at(t, near(rooms[0].piano, 1.12), (save) => {
    save.crewCoins = 18
  }, h.game.snapshotForSave())
  buy(returned.b)
  act(returned.b, 'play-piano', 0)
  returned.h.advance()
  const played = returned.a.state.music[0]
  act(returned.a, 'play-piano', 0)
  returned.h.advance()
  assert.deepEqual(returned.b.state.music[0], played)
  assert.equal(returned.b.state.crewCoins, 18)
  assert.equal(returned.h.game.snapshotForSave().world.music, undefined)
})

test('Kit swaps finishes at dawn, preserving purchases and both free starting finishes across a save', (t) => {
  const spot = near(gathering.stall)
  const first = at(t, spot, (save) => {
    save.islandTime = 0
    save.crewCoins = 9
  })
  const choose = (client, id) => act(client, 'choose-finish', listing(houseStock.findIndex((item) => item.id === id), client.state.islandTime))
  choose(first.a, 'rose')
  choose(first.b, 'chess')
  choose(first.a, 'piano')
  choose(first.a, 'spruce')
  choose(first.a, 'skipper')
  first.h.advance()
  assert.equal(first.a.state.crewCoins, 5)
  assert.deepEqual(first.a.state.greenLife.rooms[0], { owned: ['spruce', 'skipper'], wall: 'spruce', floor: 'skipper' })
  const next = at(t, spot, (save) => {
    save.islandTime += daySeconds
  }, first.h.game.snapshotForSave())
  choose(next.b, 'spruce')
  choose(next.b, 'skipper')
  choose(next.b, 'rose')
  choose(next.b, 'chess')
  choose(next.a, 'cream')
  choose(next.a, 'pine')
  next.h.advance()
  const rooms = next.b.state.greenLife.rooms
  assert.deepEqual(rooms[1], { owned: ['rose', 'chess'], wall: 'rose', floor: 'chess' })
  assert.equal(rooms[0].wall, 'cream')
  assert.equal(rooms[0].floor, 'pine')
  choose(next.a, 'spruce')
  choose(next.a, 'skipper')
  next.h.advance()
  assert.deepEqual(next.a.state.greenLife.rooms[0], first.a.state.greenLife.rooms[0])
  assert.equal(next.a.state.crewCoins, 0)
})

test('A storm brings one loose branch, not one per player, and untouched wood offers early cover', (t) => {
  const { h, a, b } = at(t, near(gathering.blowdown, 1.15))
  act(a, 'take-bough', 0)
  act(b, 'take-bough', 0)
  h.advance()
  assert.equal(a.state.greenLife.gathered, 0)
  assert.equal(a.player.materials.timber, 1)
  assert.ok(!b.player.materials?.timber)
  assert.ok(succession(3 * daySeconds).shelter)
  assert.ok(!succession(3 * daySeconds, 0).shelter)
  assert.ok(succession(6 * daySeconds, 0).sapling)
  assert.ok(succession(8 * daySeconds, 0).branch)
  assert.equal(succession(40 * daySeconds, 4).epoch, 4)
  const { h: after, a: first, b: second } = at(t, near(gathering.bench), (save) => {
    save.crew[1].player.materials = { timber: 1, stone: 0 }
  }, h.game.snapshotForSave())
  act(first, 'mend-settle', 0)
  act(second, 'mend-settle', 0)
  after.advance()
  assert.equal(second.player.materials.timber, 1)
  act(second, 'mend-settle', 1)
  after.advance()
  assert.deepEqual(first.state.greenLife.repairs, [0, 1])
  assert.ok(validGreenLife(after.game.snapshotForSave().world.greenLife, first.state.islandTime))
})

test('Kit leaves ferry timber alone and receives ordinary cargo only once', (t) => {
  const carrying = (save) => {
    save.world.mission = 'complete'
    save.world.residents.kit = { ...blankRecord(), active: kit.favors[0].id }
    Object.assign(save.world.items[0], { holder: 1, delivered: false })
  }
  const { h, a, b } = at(t, joinerRoute.drop, carrying)
  act(b, 'put-down')
  act(b, 'put-down')
  h.advance()
  assert.deepEqual(a.state.residents.kit.kept, ['kit-sail'])
  const hauling = at(t, joinerRoute.drop, (save) => {
    carrying(save)
    save.world.ferryRepair.haul = 1
  })
  act(hauling.b, 'put-down')
  hauling.h.advance()
  assert.deepEqual(hauling.a.state.residents.kit.kept, [])
})

test('The green accepts legacy absence but rejects future events, duplicate ownership and unpaid finishes', () => {
  assert.ok(validGreenLife(undefined, 0))
  const life = firstGreen()
  assert.ok(validGreenLife(life, 0))
  assert.ok(!validGreenLife({ ...life, gathered: 1 }, 0))
  life.rooms[1].wall = 'rose'
  assert.ok(!validGreenLife(life, 0))
  life.rooms[1].owned.push('rose')
  assert.ok(validGreenLife(life, 0))
  life.rooms[1].owned.push('rose')
  assert.ok(!validGreenLife(life, 0))
})

test('both crew slots can walk up to the librarian, fire stand and letter pocket separately', (t) => {
  for (const [spot, expected] of [[{ x: 35, z: 16.85 }, 'talk'], [{ x: 32.5, z: 16.85 }, 'pick-up'], [{ x: 37.23, z: 17.45 }, 'start-round']]) {
    const { a, b } = at(t, spot, (save) => {
      save.islandTime = 80
      save.world.mission = 'complete'
    })
    for (const { state, player } of [a, b]) {
      const choice = defaultInteraction(state, player)
      assert.equal(choice?.action, expected, JSON.stringify(choice))
      if (expected === 'talk') assert.equal(choice.name, 'Tove')
    }
  }
})

test('the weather book crosses a save and a second pair of hands, with one payment and no replay', (t) => {
  const post = { x: 37.23, z: 17.45 }
  const clock = at(t, post, (save) => {
    save.islandTime = 80
    save.world.mission = 'complete'
  })
  const bank = clock.a.state.crewCoins
  const visit = (group, id, action) => {
    const visitor = group[id]
    const choice = defaultInteraction(visitor.state, visitor.player)
    assert.equal(choice?.action, action, JSON.stringify(choice))
    const { subject, favor } = choice
    visitor.request('interact', { choice: { action, subject, favor } })
    group[id === 'a' ? 'b' : 'a'].request('interact', { choice: { action, subject, favor } })
    group.h.advance()
    const saved = group.h.game.snapshotForSave()
    assert.ok(validGreenLife(saved.world.greenLife, saved.islandTime))
    return saved
  }
  const opened = visit(clock, 'a', 'start-round')
  opened.islandTime += daySeconds
  const keeper = at(t, { x: 69.8, z: 53.55 }, undefined, opened)
  const reply = visit(keeper, 'b', 'carry-letter')
  const school = at(t, { x: 20.11, z: 46.1 }, undefined, reply)
  const carried = visit(school, 'a', 'carry-letter')
  assert.deepEqual(carried.world.greenLife.post.active.collected, [1, 0])
  assert.equal(currentDrawing(carried.world.greenLife.post), 'weather')
  const returned = at(t, post, undefined, carried)
  const final = visit(returned, 'b', 'carry-letter')
  assert.equal(final.crewCoins, bank + 6)
  assert.equal(final.world.greenLife.post.count, 1)
  assert.notEqual(defaultInteraction(returned.a.state, returned.a.player)?.action, 'start-round')
})

test('daily callers hear every story both before and after the crossing opens', () => {
  for (const restored of [false, true]) {
    const post = { count: 0 }
    const routes = new Set()
    const state = { ferryRepair: { stage: restored ? ferryStages.length : 0 }, greenLife: { post } }
    for (let day = 0; day < 12; day++) {
      state.islandTime = day * daySeconds
      const letter = nextRound(state)
      assert.ok(letter && post.last !== letter)
      routes.add(letter)
      Object.assign(post, { last: letter, count: post.count + 1, completedDay: day })
      assert.equal(nextRound(state), undefined)
    }
    assert.deepEqual(routes, new Set(['tea', 'garden', 'sail', 'weather', ...(restored ? ['reunion'] : [])]))
  }
})

test('the post gives change when only two coins are needed at this stage', (t) => {
  const clock = at(t, { x: 37.23, z: 17.45 }, (save) => {
    const { ferryRepair } = initialFerryRepair()
    ferryRepair.ledger[0].coins[0] = ferryStages[0].coins - 2
    const greenLife = { ...firstGreen(), post: { count: 0, active: { id: 'weather', collected: [0, 1] } } }
    Object.assign(save.world, { mission: 'complete', jobs: { active: null, completed: 4 }, greenLife, ferryRepair })
  })
  const bank = clock.a.state.crewCoins
  const { action, subject, favor } = defaultInteraction(clock.b.state, clock.b.player)
  assert.equal(action, 'carry-letter')
  clock.b.request('interact', { choice: { action, subject, favor } })
  clock.h.advance()
  const save = clock.h.game.snapshotForSave()
  assert.equal(save.crewCoins, bank + 4)
  assert.equal(save.world.ferryRepair.ledger[0].post, 2)
  assert.equal(save.world.ferryRepair.ledger[0].coins[1], 2)
})

test('the drawing changes at handoff and stays when the next post round starts', () => {
  assert.equal(currentDrawing(), undefined)
  const book = { count: 1, last: 'tea', active: { id: 'garden', collected: [1] } }
  assert.equal(currentDrawing(book), 'tea')
  book.active.collected.push(0)
  assert.equal(currentDrawing(book), 'garden')
  assert.equal(currentDrawing({ count: 2, last: 'garden' }), 'garden')
})
