import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGame } from '../server/game.ts'
import { yard } from '../src/assets/geometry/yard.ts'
import { solidTop } from '../src/gate-repair.ts'
import { firstGreen } from '../src/green-life.ts'
import { walkingHeight } from '../src/terrain.ts'
import { catalogue, layout } from '../src/yard.ts'
import { changeProblem, yardSolids } from '../src/yard-space.ts'
import { tokens } from './support/game-harness.mjs'

const bench = { id: 'rail', version: 0, at: { col: 4, row: 9, turn: 0, colour: 0 } }
const seat = layout(catalogue(bench.id), bench.at)

function trial() {
  let state
  const messages = []
  const game = createGame({
    playtest: { checkpoint: 'farm-delivery', seats: 2, revision: 1 },
    prepare(s) {
      state = s
      state.greenLife = firstGreen()
    },
  })
  const a = game.join(tokens[0], (msg) => messages.push(msg))
  const b = game.join(tokens[1], () => {})
  game.tick()
  Object.assign(state.players[1], yard.invitation)
  const place = () => b.dispatch({ type: 'arrange', decision: bench })
  const park = () => a.dispatch({ type: 'interact', choice: { action: 'park-basket' } })
  return { state, place, park, messages }
}

test('the market basket and yard furniture leave room for each other in either order', () => {
  const { state, place, park } = trial()
  state.basket = { parked: { x: seat.x, z: seat.z }, goods: { ...state.farmstead.rack } }
  assert.match(changeProblem(state, bench), /basket/)
  place()
  assert.equal(state.greenLife.garden?.pieces.length ?? 0, 0)
  state.basket = { carrier: 0, goods: { ...state.farmstead.rack } }
  place()
  assert.equal(state.greenLife.garden.pieces.length, 1)
  const carrier = state.players[0]
  Object.assign(carrier, { x: seat.x, z: seat.z - 0.87, heading: 0 })
  carrier.y = walkingHeight(carrier)
  park()
  assert.ok(state.basket.parked)
  assert.equal(solidTop(yardSolids(state), state.basket.parked, 0.49), -Infinity)
})

test('when there is nowhere level to park, the carrier keeps the basket and sees how to retry', () => {
  const { state, park, messages } = trial()
  state.basket = { carrier: 0, goods: { ...state.farmstead.rack } }
  const carrier = state.players[0]
  carrier.y += 1
  park()
  assert.equal(state.basket.carrier, 0)
  assert.match(messages.at(-1).text, /open ground/)
  carrier.y -= 1
  park()
  assert.ok(state.basket.parked)
})
