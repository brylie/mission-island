import test from 'node:test'
import assert from 'node:assert/strict'
import { player, setup, tokens } from './support/game-harness.mjs'
import { yard, yardStock } from '../src/assets/geometry/yard.ts'
import { firstGreen } from '../src/green-life.ts'
import { gathering } from '../src/assets/geometry/green-life.ts'
import { defaultInteraction } from '../src/interaction-options.ts'
import { solidTop } from '../src/gate-repair.ts'
import { arrangements, catalogue, layout, readDecision, span, validGarden, yardCentre } from '../src/yard.ts'
import { changeProblem, openLawn, yardSolids } from '../src/yard-space.ts'
import { gardenSounds, auditionPiece } from '../src/audio/garden.ts'
import { recipeRate } from '../src/audio/dsp.ts'
import { renderJob } from '../src/audio/recipes.ts'
import { visibleArm } from '../src/camera-clearance.ts'
import { bench } from '../src/mill-hall.ts'
import { cushionFor, cushionTop } from '../src/sitting.ts'
import { validGreenLife } from '../server/green-life.ts'

const spot = (col, row, turn = 0, colour = 0) => ({ col, row, turn, colour })
const seat = { id: 'rail', version: 0, at: spot(4, 9) }
const lamp = { id: 'glow', version: 0, at: spot(8, 8) }
const lay = (who, decision) => who.request('arrange', { decision })
function outing(t, point = yard.invitation, saved, change) {
  const h = setup(t, {
    saved,
    players: [player(0, point), player(1, point)],
    arrange(save) {
      for (const { player: p } of save.crew) Object.assign(p, { x: point.x + (p.id ? 0.43 : -0.43), z: point.z, y: 0 })
      change?.(save)
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  return { h, a, b }
}

test('two designers can work side by side. A stale change to the same seat cannot replace the first', (t) => {
  const { h, a, b } = outing(t)
  assert.equal(defaultInteraction(a.state, a.player).action, 'plan-yard')
  a.request('interact')
  lay(a, seat)
  lay(b, lamp)
  lay(b, { ...seat, at: spot(0, 3) })
  h.advance()
  assert.ok(a.messages.some((m) => m.type === 'plan-yard'))
  assert.ok(b.messages.some((m) => m.type === 'yard-result' && !m.saved))
  const garden = a.state.greenLife.garden
  assert.deepEqual(garden, b.state.greenLife.garden)
  assert.deepEqual(garden.pieces.map(({ by, version }) => [by, version]), [[0, 1], [1, 1]])
  const places = arrangements(garden)
  assert.deepEqual(places.map((p) => p.col), [4, 8])
  assert.equal(solidTop(yardSolids(a.state), places[0], 0), cushionTop)
  const { h: reload, a: first, b: second } = outing(t, yard.invitation, h.game.snapshotForSave())
  assert.deepEqual(first.state.greenLife.garden, garden)
  lay(second, { ...seat, version: 1, at: spot(2, 6, 1, 3) })
  lay(first, { ...lamp, version: 1, at: null })
  reload.advance()
  assert.deepEqual(arrangements(first.state.greenLife.garden).map((p) => [p.id, p.turn, p.colour]), [['rail', 1, 3]])
  assert.equal(solidTop(yardSolids(first.state), places[1], 0), -Infinity)
})

test('the workshop spends only once and keeps purchased pieces after packing and changing hosts', (t) => {
  const stall = { x: gathering.stall.x, z: gathering.stall.z - 1.4 }
  const { h, a, b } = outing(t, stall, undefined, (save) => {
    delete save.world.greenLife
    save.crewCoins = 3
  })
  const spinner = { id: 'wind', at: spot(3, 5), version: 1 }
  const choice = { action: 'buy-piece', subject: yardStock.findIndex((s) => s.id === spinner.id) }
  for (const who of [a, b, a]) who.request('interact', { choice })
  lay(b, spinner)
  h.advance()
  assert.equal(a.state.crewCoins, 2)
  assert.equal(a.state.greenLife.garden.pieces[0].at, null)
  const home = outing(t, yard.invitation, h.game.snapshotForSave())
  lay(home.b, spinner)
  lay(home.a, { ...spinner, at: null, version: 2 })
  home.h.advance()
  assert.equal(home.a.state.greenLife.garden.pieces[0].version, 3)
  const again = outing(t, yard.invitation, home.h.game.snapshotForSave())
  assert.deepEqual(again.a.state.greenLife.garden.pieces[0].packed, spinner.at)
  lay(again.a, { ...spinner, version: 3 })
  again.h.advance()
  assert.deepEqual(again.a.state.greenLife.garden.pieces[0].at, spinner.at)
  assert.equal(again.a.state.crewCoins, 2)
})

test('the runner slides under the bench, while feet, delivery crates and other furniture keep their space', (t) => {
  const { h, a, b } = outing(t)
  lay(a, seat)
  lay(b, { id: 'runner', version: 0, at: spot(3, 7) })
  lay(b, { ...lamp, at: seat.at })
  lay(b, { ...lamp, id: 'house' })
  lay(a, { ...lamp, id: 'maps' })
  h.advance()
  assert.equal(a.state.greenLife.garden.pieces.length, 2)
  assert.equal(yardSolids(a.state).length, 2)
  const at = layout(catalogue('glow'), lamp.at)
  for (const key of ['players', 'items']) {
    const view = globalThis.structuredClone(a.state)
    Object.assign(view[key][0], { x: at.x, z: at.z, delivered: false, holder: null })
    assert.ok(changeProblem(view, lamp))
  }
  assert.ok(changeProblem({ ...a.state, truck: { ...a.state.truck, ...at } }, lamp))
  const atop = { ...a.state, players: [{ ...a.player, ...arrangements(a.state.greenLife.garden)[0] }] }
  assert.ok(changeProblem(atop, { ...seat, version: 1, at: null }))
  assert.ok(changeProblem({ ...a.state, players: [{ ...a.player, ...yardCentre }] }, { ...seat, version: 1, at: spot(4, 7) }))
})

test('all four directions stay inside the plot. A ring of solid seats needs a gap', () => {
  for (const item of yardStock) {
    for (let turn = 0; turn < 4; turn++) {
      const { cols, rows } = span(item, turn)
      const move = { id: item.id, version: 1, at: spot(yard.columns - cols, yard.rows - rows, turn) }
      assert.deepEqual(readDecision(move), move)
      for (const bad of [{ col: -1 }, { row: move.at.row + 1 }, { turn: 4 }, { colour: NaN }, { row: 1.5 }]) {
        assert.equal(readDecision({ ...move, at: { ...move.at, ...bad } }), undefined)
      }
    }
  }
  const ring = [spot(3, 3), spot(3, 7), spot(1, 4, 1), spot(7, 4, 1)].map((s) => layout(catalogue('rail'), s))
  assert.equal(openLawn(ring), false)
  assert.equal(openLawn(ring.slice(1)), true)
  const piece = { ...seat, version: 1, by: 1 }
  assert.ok(validGarden({ pieces: [piece] }))
  assert.ok(!validGarden({ pieces: [piece, piece] }))
  assert.ok(!validGarden({ pieces: [piece, { ...piece, id: 'glow' }] }))
  assert.ok(!validGreenLife({ rooms: [], repairs: [], garden: { pieces: [{ ...piece, at: spot(12, 4) }] } }, 0))
})

test('two cushions, no eviction, leave by moving or E and release on a lost connection or reload', (t) => {
  const centre = layout(catalogue('rail'), seat.at)
  const { h, a, b } = outing(t, { x: centre.x, z: centre.z + 0.94 }, undefined, (save) => {
    save.world.greenLife = firstGreen()
    save.world.greenLife.garden = { pieces: [{ ...seat, version: 1, by: 1 }] }
  })
  const choice = defaultInteraction(a.state, a.player)
  assert.equal(choice.action, 'sit-down')
  const ask = { action: choice.action, subject: choice.subject }
  a.request('interact', { choice: ask })
  b.request('interact', { choice: ask })
  h.advance()
  assert.equal(a.player.sitting, choice.subject)
  assert.equal(b.player.sitting, undefined)
  lay(b, { id: 'rail', version: 1, at: null })
  b.request('interact')
  h.advance()
  assert.equal(b.messages.some((m) => m.type === 'yard-result' && m.text.includes('sitting')), true)
  assert.notEqual(b.player.sitting, undefined)
  assert.notEqual(a.player.sitting, b.player.sitting)
  const saved = h.game.snapshotForSave()
  assert.ok(saved.crew.every((p) => p.player.sitting === undefined))
  a.request('interact')
  h.input(b, { z: 1 })
  h.advance()
  assert.equal(a.player.sitting, undefined)
  assert.equal(b.player.sitting, undefined)
  a.request('interact')
  h.advance()
  assert.notEqual(a.player.sitting, undefined)
  a.close()
  h.advance()
  assert.ok(b.state.players.every((p) => p.sitting === undefined))
})

test('the two pads by the old counting desk face the musician and have independent places', (t) => {
  const centre = { x: bench.x - 0.53, z: bench.z - 0.83 }
  const { h, a, b } = outing(t, centre, undefined, (save) => {
    for (const { player } of save.crew) player.y = 11.88
  })
  for (const who of [a, b]) who.request('interact')
  h.advance()
  assert.deepEqual([a.player.sitting, b.player.sitting], [0, 1])
  for (const actor of [a, b]) {
    const spot = cushionFor(actor.state, actor.player.sitting)
    assert.equal(spot.heading, 0)
    assert.ok(spot.z > centre.z)
  }
})

test('the crew hear each change once, in place, with a playable sample rate. Rejoining, a clock skip or distance stays quiet', () => {
  const heard = []
  const engine = { play: (cue, { position }) => heard.push({ cue, position }) }
  const hear = gardenSounds(engine)
  const place = layout(catalogue('rail'), seat.at)
  const lampPost = layout(catalogue(lamp.id), lamp.at)
  const piece = { ...seat, by: 1, version: 1 }
  const view = (islandTime, pieces, sitting) => ({ islandTime, players: [{ id: 1, sitting }], greenLife: { garden: { pieces } } })
  hear(place, view(0, [piece]))
  hear(place, view(0.1, [piece], 2))
  hear(place, view(0.2, [piece], 2))
  assert.equal(heard.length, 1)
  assert.equal(heard[0].cue.job.traits.kind, 'settle')
  const light = { ...lamp, by: 1, version: 1 }
  hear(place, view(0.3, [piece, light]))
  hear(place, view(50, [piece, { ...light, version: 2 }]))
  hear(bench, view(50.1, [piece, { ...light, version: 3 }]))
  assert.equal(heard.length, 2)
  assert.equal(heard[1].position.x, lampPost.x)
  assert.equal(heard[1].position.z, lampPost.z)
  const study = auditionPiece(engine)
  for (const id of ['cup', 'cup', 'runner']) study(place, { pieces: [{ ...piece, id }] })
  assert.equal(heard.length, 4)
  for (const { cue } of heard) {
    assert.equal(cue.rate, recipeRate)
    const out = renderJob(cue.job)
    assert.ok(out.every(Number.isFinite) && out.some((sample) => Math.abs(sample) > 0.1))
  }
})

test('the approach and a sideways look from the bench clear the porch and shed roofs', () => {
  const eye = { x: -45.93, y: 2.03, z: 10.1 }
  assert.ok(visibleArm(eye, { x: -51.6, y: 3.91, z: 9.94 }) < 0.83)
  assert.equal(visibleArm(eye, { x: -49.3, y: 2.4, z: 10.1 }), 1)
  const walk = { x: -48.52, y: 2.05, z: 2.61 }
  assert.ok(visibleArm(walk, { x: -51.7, y: 3.92, z: -2.05 }) < 0.78)
})

test('after a reservation expires a returning designer steps clear of the lamp placed while away', (t) => {
  const change = { ...lamp, at: spot(5, 6) }
  const old = layout(catalogue('glow'), change.at)
  const h = setup(t, { players: [player(0, yard.invitation), player(1, { x: old.x, z: old.z })] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  b.close()
  h.elapse(13000)
  lay(a, change)
  h.advance()
  assert.equal(solidTop(yardSolids(a.state), old, 0), old.h)
  const again = h.join(tokens[1])
  assert.equal(solidTop(yardSolids(again.state), again.player, 0), -Infinity)
  const start = again.player.x
  h.hold(again, 15, { x: 1 })
  assert.ok(again.player.x > start)
})

test('a lamp by the driver door leaves the rear step as a way out', (t) => {
  const change = { ...lamp, at: spot(5, 6) }
  const old = layout(catalogue('glow'), change.at)
  const truck = { x: old.x + 2.1, z: old.z - 0.9, heading: 0 }
  const h = setup(t, {
    players: [player(0, yard.invitation), player(1, truck, { seat: 'driver' })],
    arrange(save) { Object.assign(save.world.truck, truck) },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  lay(a, change)
  h.advance()
  assert.equal(solidTop(yardSolids(a.state), old, 0), old.h)
  assert.equal(b.player.seat, 'driver')
  b.request('seat')
  h.advance()
  assert.equal(b.player.seat, null)
  assert.ok(b.player.z < truck.z)
  assert.equal(solidTop(yardSolids(b.state), b.player, 0), -Infinity)
})

test('carried gear stays reachable if a lamp fills the space in front of a hand', (t) => {
  const change = { ...lamp, at: spot(5, 6), by: 1, version: 1 }
  const old = layout(catalogue('glow'), change.at)
  const h = setup(t, {
    players: [player(0, { x: old.x + 0.49, z: old.z - 0.69 })],
    arrange(save) {
      save.world.greenLife.garden = { pieces: [change] }
      save.world.items.find((item) => item.kind === 'extinguisher').holder = 0
    },
  })
  const a = h.join(tokens[0])
  const tool = a.state.items.find((item) => item.holder === 0)
  assert.equal(solidTop(yardSolids(a.state), tool, 0), old.h)
  a.request('interact')
  h.advance()
  const dropped = a.state.items[tool.id]
  assert.equal(dropped.holder, null)
  assert.equal(solidTop(yardSolids(a.state), dropped, 0), -Infinity)
  assert.equal(dropped.x, a.player.x)
})

test('tea needs a leg gap in either order. The cushion supports feet below the rail', (t) => {
  const { h, a, b } = outing(t)
  const bench = { ...seat, at: spot(4, 7) }
  const cup = { id: 'cup', version: 0, at: spot(5, 9) }
  lay(a, bench)
  h.advance()
  assert.match(changeProblem(a.state, cup), /front of the seat/)
  assert.equal(changeProblem(a.state, { ...cup, at: spot(5, 10) }), undefined)
  assert.equal(changeProblem(a.state, { id: 'runner', version: 0, at: spot(3, 8) }), undefined)
  const front = layout(catalogue('rail'), bench.at)
  const solids = yardSolids(a.state)
  assert.equal(solidTop(solids, { x: front.x, z: front.z - 0.29 }, 0), front.h)
  assert.equal(solidTop(solids, { x: front.x, z: front.z + 0.07 }, 0.18), cushionTop)
  lay(b, { ...bench, version: 1, at: null })
  lay(a, cup)
  h.advance()
  assert.match(changeProblem(b.state, { ...bench, version: 2 }), /front of the seat/)
})
