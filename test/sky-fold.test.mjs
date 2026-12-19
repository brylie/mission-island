import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { layouts } from '../server/juniper-layout.ts'
import { fold, foldArt } from '../src/assets/geometry/sky-fold.ts'
import { canGrow } from '../src/assets/floor-community.ts'
import { afterNight, atFold, emptyStage, lanternStage, rockerLift, steppingOn, underFold, validStage } from '../src/sky-fold.ts'
import { kit } from '../src/worlds/starter/residents/kit.ts'
import { conversationLines } from '../src/residents/favors.ts'
import { treeArm } from '../src/tree-arm.ts'
import { hearSail } from '../src/audio/westfell.ts'
import { westFooting, westPosts, westShrub, westWear } from '../src/west-track.ts'
import { daySeconds, eveningHour } from '../src/weather.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { standingPlants } from '../src/highwood-standing.ts'
import { walkingHeight } from '../src/terrain.ts'
import { defaultInteraction } from '../src/interaction-options.ts'
import { validGreenLife } from '../server/green-life.ts'
import { setup, player, tokens } from './support/game-harness.mjs'

const stud = (i) => atFold({ x: fold.planks[i].centre, z: fold.planks[i].z })
const byBed = (i) => atFold({ x: fold.bed.x, z: i ? 0.66 : -0.66 })
const walker = (id, p) => player(id, p, { y: walkingHeight(p) })
const act = (who, action) => who.request('interact', { choice: { action } })

test('the deck stays clear under both walkers and both can reach their blankets', () => {
  assert.deepEqual(standingPlants().filter(underFold), [])
  assert.ok(canOccupyGround(fold.review, 0.28, 0))
  for (const i of [0, 1]) {
    assert.equal(steppingOn(stud(i)), i)
    for (const point of [byBed(i), stud(i)]) {
      assert.ok(canOccupyGround(point, 0.27, 0))
      assert.equal(canGrow(point), false)
      assert.equal(walkingHeight(point), walkingHeight(fold))
    }
    for (let x = -1; x <= 2.8; x += 0.13) assert.ok(canOccupyGround(atFold({ x, z: 0 }), 0.3, 0))
  }
})

test('the hull and sail sit still for a moment, then keep the two artists over a restart', (t) => {
  const h = setup(t, { players: [walker(0, stud(1)), walker(1, stud(0))] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance(10)
  assert.equal(a.state.greenLife.fold.joined, undefined)
  assert.deepEqual(a.state.greenLife.fold.artist, [1, 0])
  h.advance(70)
  const show = b.state.greenLife.fold
  assert.ok(show.joined > 0)
  assert.deepEqual(show, a.state.greenLife.fold)
  assert.equal(afterNight(show, b.state.islandTime), false)
  const save = h.game.snapshotForSave()
  assert.deepEqual(save.world.greenLife.fold, show)
  const next = setup(t, { saved: save })
  const c = next.join(tokens[1])
  next.advance(50)
  assert.deepEqual(c.state.greenLife.fold, show)
  assert.equal(c.state.crewCoins, b.state.crewCoins)
})

test('a solo walker can leave the light behind, even after the other side disconnects', (t) => {
  const h = setup(t, { players: [walker(0, stud(0)), walker(1, byBed(1))] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance(38)
  const parked = b.state.greenLife.fold
  assert.ok(Math.abs(parked.image[0]) < 0.03)
  assert.equal(parked.joined, undefined)
  b.close()
  h.hold(a, 9, { z: 1 })
  h.hold(a, 1, { x: 1, z: 0 })
  h.hold(a, 58)
  assert.equal(steppingOn(a.player), 1)
  assert.ok(a.state.greenLife.fold.joined)
  assert.deepEqual(a.state.greenLife.fold.artist, [0, 0])
  assert.deepEqual(h.join(tokens[1]).state.greenLife.fold, a.state.greenLife.fold)
})

test('the island skips only by agreement and changes the picture on the next dawn', (t) => {
  const h = setup(t, {
    players: [walker(0, byBed(0)), walker(1, byBed(1))],
    arrange(save) {
      save.islandTime = daySeconds * 0.7
      save.world.greenLife.fold = { image: [0, 0], artist: [0, 1], joined: daySeconds * 0.5 }
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  assert.equal(defaultInteraction(a.state, a.player)?.action, 'sleep')
  act(a, 'sleep')
  h.advance(3)
  assert.ok(b.state.players[0].sleeping)
  assert.equal(afterNight(a.state.greenLife.fold, a.state.islandTime), false)
  act(b, 'sleep')
  h.advance(4)
  assert.ok(a.state.weather.hour >= 6 && a.state.weather.hour < 7)
  assert.equal(afterNight(b.state.greenLife.fold, b.state.islandTime), true)
  assert.equal(defaultInteraction(b.state, b.player)?.action, 'wait-for-dusk')
  assert.ok(canOccupyGround(a.player, 0.26, 0))
})

test('old saves keep their freedom, and a passing or airborne step cannot finish a picture', () => {
  assert.ok(validStage(undefined, 0))
  assert.ok(validGreenLife(undefined, 0))
  const state = { greenLife: {}, players: [walker(0, stud(0)), walker(1, stud(1))], islandTime: 450 }
  state.players[0].grounded = false
  const visit = lanternStage()
  for (let i = 0; i < 75; i++) visit(state, 1 / 30)
  assert.deepEqual(state.greenLife.fold.artist, [null, 1])
  assert.ok(validStage(state.greenLife.fold, 450))
  state.players[0].grounded = true
  for (let i = 0; i < 5; i++) visit(state, 1 / 30)
  state.players[0].z += 4
  state.players[1].z += 4
  for (let i = 0; i < 75; i++) visit(state, 1 / 30)
  assert.equal(state.greenLife.fold.joined, undefined)
  for (const change of [{ artist: [0, 3] }, { joined: 80 }, { image: [] }, { image: [null, 0] }, { image: [1, Infinity] }]) {
    assert.equal(validStage({ ...emptyStage(), ...change }, 100), false)
  }
})

test('the golden-hour pause needs new consent before the crew wake at dawn', (t) => {
  const h = setup(t, { players: [walker(0, byBed(0)), walker(1, byBed(1))] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  act(a, 'wait-for-dusk')
  h.advance(5)
  assert.ok(a.player.sleeping)
  assert.ok(!b.player.sleeping)
  act(b, 'wait-for-dusk')
  h.advance(6)
  assert.ok(b.state.weather.hour >= eveningHour && b.state.weather.hour < 18)
  assert.ok(!b.player.sleeping && !a.player.sleeping)
  assert.equal(defaultInteraction(b.state, b.player)?.action, 'sleep')
  act(b, 'sleep')
  h.advance(9)
  assert.ok(b.player.sleeping && !a.player.sleeping)
  act(a, 'sleep')
  h.advance(4)
  assert.ok(a.state.weather.hour >= 6 && a.state.weather.hour < 7)
  assert.equal(a.state.islandTime, b.state.islandTime)
  assert.ok(!b.player.sleeping && !a.player.sleeping)
})

test('the lip keeps a jumping head beneath the shelf without limiting a jump outside', (t) => {
  const h = setup(t, { players: [walker(0, byBed(1)), walker(1, fold.review)] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  a.request('jump')
  b.request('jump')
  let under = 0, out = 0
  for (let i = 0; i < 36; i++) {
    h.advance(1)
    under = Math.max(under, a.player.y - walkingHeight(a.player))
    out = Math.max(out, b.player.y - walkingHeight(b.player))
  }
  assert.ok(under > 0 && under < 0.45)
  assert.ok(out > 1)
  assert.ok(a.player.grounded && b.player.grounded)
})

test('the old footpath stays open on both shoulders and the marks sit off the tread', () => {
  assert.equal(westPosts.length, 7)
  for (const [i, p] of westPosts.entries()) {
    assert.ok(canOccupyGround(p, 0.23, 0))
    if (i) assert.ok(Math.hypot(p.x - westPosts[i - 1].x, p.z - westPosts[i - 1].z) > 35)
  }
  for (const [k, end] of westFooting.entries()) {
    if (!k) continue
    const a = westFooting[k - 1]
    const len = Math.hypot(end.x - a.x, end.z - a.z)
    const dx = (end.x - a.x) / len, dz = (end.z - a.z) / len
    for (let d = 0; d < len; d += 0.4) {
      const p = { x: a.x + dx * d, z: a.z + dz * d }
      assert.ok(canOccupyGround(p, 0.5, 0), 'clear for two walkers at ' + JSON.stringify(p))
      assert.ok(westWear(p, 0.5) < 0.65)
    }
  }
  assert.equal(westWear(fold, 0.5), 1)
})

test('the same board chimes on approach but stays quiet on reconnect or a clock skip', () => {
  const heard = []
  const listen = hearSail({ state: () => 'running', play: (event, spatial) => heard.push([event.job.traits.kind, spatial.position]) })
  const here = { ...fold, y: walkingHeight(fold) + 1.5 }
  const stage = emptyStage()
  listen(here, 1, stage)
  stage.image[0] = 0
  listen(here, 1.07, stage)
  stage.image[1] = 0
  listen(here, 1.25, stage)
  stage.joined = 1.46
  listen(here, 1.46, stage)
  listen(here, 1.58, stage)
  assert.deepEqual(heard.map(([kind]) => kind), ['catch', 'catch', 'crossing'])
  assert.ok(heard[0][1].z < fold.z && heard[1][1].z > fold.z)
  listen(here, 13, emptyStage())
  listen(here, 50, stage)
  listen({ ...here, x: 0 }, 51, stage)
  listen(here, 51.05, stage)
  assert.equal(heard.length, 3)
})

test('turning round on the way above the creek keeps a trunk behind the follow camera', () => {
  const view = { x: -686.2, z: 349.29 }
  const eye = { ...view, y: walkingHeight(view) + 2.05 }
  const end = { x: eye.x - 5.61, z: eye.z + 0.28, y: eye.y + 1.86 }
  const setting = treeArm(eye, end, 1)
  assert.ok(setting > 0 && setting < 0.68, String(setting))
  assert.equal(treeArm(eye, end, 0.12), 0.12)
  const high = { ...eye, y: eye.y + 35 }
  assert.equal(treeArm(high, { ...end, y: high.y }, 1), 1)
})

test('Kit remembers the shared shape after a night and still has other neighbourhood stories', (t) => {
  const h = setup(t, { players: [walker(0, stud(0)), walker(1, stud(1))] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  assert.match(conversationLines(kit, b.state)[1], /painted posts/)
  h.advance(75)
  const day = a.state.islandTime
  const talk = (days, state = a.state) => conversationLines(kit, { ...state, islandTime: day + days * daySeconds })
  assert.match(talk(0)[0], /Two of you/)
  assert.match(talk(0)[1], /Sleep up there/)
  assert.match(talk(1, b.state)[1], /two birds/)
  assert.match(talk(2, { ...b.state, greenLife: { ...b.state.greenLife, lantern: { passenger: 'landed' } } })[0], /Button/)
  assert.match(talk(3)[1], /two birds/)
  const solo = { ...a.state, greenLife: { fold: { image: [0, 0], artist: [0, 0], joined: day } } }
  assert.match(talk(1, solo)[0], /both shadows/)
})

test('one camper may wait at golden hour while the other is still walking in', (t) => {
  const h = setup(t, {
    players: [walker(0, byBed(0)), walker(1, fold.review)],
    arrange(save) { save.islandTime = daySeconds * 0.48 },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  assert.equal(defaultInteraction(a.state, a.player)?.action, 'sleep')
  act(a, 'sleep')
  h.advance(8)
  assert.ok(a.player.sleeping && !b.player.sleeping)
  assert.ok(b.state.weather.hour >= eveningHour && b.state.weather.hour < 18)
})

test('shrubby growth leaves a low passage without moving the forest', () => {
  const shrub = Object.freeze({ ...westFooting[1], scale: 1 })
  assert.ok(westShrub(shrub).scale < 0.4)
  assert.equal(shrub.scale, 1)
  const far = { ...shrub, z: shrub.z - 5 }
  assert.equal(westShrub(far), far)
})

test('the shoe sees the same rocker fall as the printed image', () => {
  const show = emptyStage()
  const state = { islandTime: 0, greenLife: { fold: show } }
  const p = atFold(fold.planks[0])
  assert.ok(Math.abs(rockerLift(p, state) - foldArt.rim) < 1e-8)
  assert.ok(rockerLift({ ...p, x: p.x + 0.55 }, state) < foldArt.rim)
  assert.ok(rockerLift({ ...p, x: p.x - 0.55 }, state) > foldArt.rim)
  show.joined = 0
  state.islandTime = 2
  assert.equal(rockerLift({ ...p, x: p.x + 0.55 }, state), foldArt.rim)
  assert.equal(rockerLift(byBed(0), state), 0)
})

test('old Westfell saves make room for the shelter only once, keeping a load together', (t) => {
  const save = setup(t, { players: [player(0)] }).game.snapshotForSave()
  assert.ok(layouts.every((key) => save[key]))
  delete save.westFold
  const rock = atFold(fold.rear)
  Object.assign(save.crew[0].player, { x: rock.x, z: rock.z })
  Object.assign(save.world.truck, { x: rock.x, z: rock.z })
  const box = save.world.items.find((item) => item.kind === 'crate' && !item.delivered)
  Object.assign(box, { x: rock.x, z: rock.z + 0.4, onBed: true })
  const next = prepareJuniperSave(save)
  assert.ok(next.westFold)
  const truck = next.world.truck
  assert.ok(canOccupyGround(truck, 3.3, 0))
  assert.ok(canOccupyGround(next.crew[0].player, 0.36, 0))
  const parcel = next.world.items.find((item) => item.id === box.id)
  assert.equal(parcel.x, truck.x)
  assert.ok(Math.abs(parcel.z - truck.z - 0.4) < 1e-6)
  assert.equal(prepareJuniperSave(next), next)
  assert.equal(save.crew[0].player.x, rock.x)
})

test('the cloth stops a walker in either aisle before the rear rock', () => {
  for (const z of [-0.66, 0.66]) {
    assert.ok(!canOccupyGround(atFold({ x: fold.screen.x, z }), 0.18, 0))
    assert.ok(canOccupyGround(atFold({ x: fold.screen.x + 0.4, z }), 0.18, 0))
  }
})

test('tiny corrections either side of the catch still chime on re-entry', () => {
  const heard = []
  const listen = hearSail({ state: () => 'running', play: (event) => heard.push(event.job.traits.kind) })
  const here = { ...fold, y: walkingHeight(fold) + 1.5 }
  const stage = emptyStage()
  for (const [time, turn] of [[1, 0.44], [1.12, 0.46], [1.4, 0.46], [1.65, 0.44], [1.76, 0.44]]) {
    stage.image[0] = turn
    listen(here, time, stage)
  }
  assert.deepEqual(heard, ['catch'])
})
