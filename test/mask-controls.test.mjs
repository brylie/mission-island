import test from 'node:test'
import assert from 'node:assert/strict'
import { finsFavor, maskFavor } from '../src/diving.ts'
import { maskControls, maskReadout } from '../src/mask-controls.ts'

const crew = () => ({ residents: { tove: { kept: [maskFavor] } }, journal: { entries: {} } })

test('either player can record the kelp before accepting, and the mask follows the shared note and loan', () => {
  const state = crew()
  const depth = maskControls()
  const notices = []
  for (const key of ['ShiftLeft', 'Space']) {
    depth.press(key, state, (text) => notices.push(text))
    assert.equal(depth.command(state), 'glide')
    depth.release(key)
  }
  assert.equal(notices.length, 2)
  assert.match(notices[0], /Tove’s fins.*E record kelp.*show Tove/)
  assert.match(maskReadout(state), /WASD swim.*Arrows look.*V mask off/)
  assert.doesNotMatch(maskReadout(state, false, true), /E record/)
  state.journal.entries['sight:kelp'] = { first: { by: 1 } }
  assert.match(maskReadout(state), /agree to help Tove.*show the kelp note/)
  state.residents.tove.active = finsFavor
  assert.match(maskReadout(state), /Show Tove the kelp note/)
  state.residents.tove.kept.push(finsFavor)
  assert.match(maskReadout(state), /Shift to dive.*Space to rise.*V surface/)
})

test('depth keys balance, V ascends without a held key, Shift cancels and leaving clears motion', () => {
  const state = crew()
  state.residents.tove.kept.push(finsFavor)
  const depth = maskControls()
  const press = (code) => depth.press(code, state, assert.fail)
  assert.equal(depth.command(state), 'hold')
  press('ShiftLeft')
  press('ShiftRight')
  depth.release('ShiftLeft')
  assert.equal(depth.command(state), 'dive')
  press('Space')
  assert.equal(depth.command(state), 'hold')
  depth.release('ShiftRight')
  assert.equal(depth.command(state), 'glide')
  depth.release('Space')
  assert.equal(depth.command(state), 'hold')
  assert.equal(depth.surface(0), false)
  assert.equal(depth.surface(2), true)
  assert.equal(depth.command(state), 'glide')
  press('ShiftLeft')
  assert.equal(depth.surfacing, false)
  assert.equal(depth.command(state), 'dive')
  depth.reset()
  assert.equal(depth.command(state), 'hold')
  assert.equal(depth.blockRepeat('ShiftLeft', true), true)
  assert.equal(depth.blockRepeat('ShiftLeft', false), false)
  assert.equal(depth.release('ShiftLeft'), false)
})
