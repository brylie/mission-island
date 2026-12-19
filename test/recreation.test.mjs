import test from 'node:test'
import assert from 'node:assert/strict'
import { tokens, player, setup } from './support/game-harness.mjs'
import { pitches, hoop, stake } from '../src/playgrounds.ts'
import { actionHint } from '../src/actions.ts'
import { grounds, playPieces, summerKit } from '../src/assets/geometry/recreation.ts'
import { carriedPiece, newPlayground } from '../src/recreation.ts'
import { defaultInteraction } from '../src/interaction-options.ts'
import { stepPlay, toss } from '../src/simulation/playground.ts'
import { distance } from '../src/world.ts'

function at(t, site, mate) {
  const pitch = pitches[site]
  const players = [player(0, pitch), ...(mate ? [player(1, mate)] : [])]
  const h = setup(t, { players })
  const a = h.join(tokens[0]), b = mate && h.join(tokens[1])
  h.advance(5)
  return { ...h, a, b }
}

function take(h, a, action = 'take-piece') {
  const option = defaultInteraction(a.state, a.player)
  assert.equal(option?.action, action, JSON.stringify(option))
  a.request('interact', { choice: { action, subject: option.subject } })
  h.advance()
  return option.subject
}

function launch(h, client, aim, ticks) {
  client.request('primary', { phase: 'start' })
  h.hold(client, ticks)
  client.request('primary', { phase: 'release', aim })
  client.request('primary', { phase: 'release', aim })
  h.advance()
}

test('a real release can swish, glance off the board or miss, scored once on the way down', (t) => {
  const h = at(t, 'hoops'), { a } = h
  for (const [ticks, baskets, bank] of [[17, 1, false], [25, 2, true], [31, 2, true]]) {
    const id = take(h, a)
    assert.equal(carriedPiece(a.state, a.player).id, id)
    const before = a.state.play.baskets
    launch(h, a, 0, ticks)
    assert.equal(a.state.play.baskets, before)
    h.advanceUntil(() => a.state.play.pieces[id].asleep, 250)
    assert.equal(a.state.play.baskets, baskets)
    assert.equal(Boolean(a.state.play.pieces[id].bank), bank)
    assert.equal(a.state.play.pieces[id].asleep, true)
    if (ticks < 31) take(h, a, 'return-set')
  }
  assert.equal(a.messages.filter((m) => m.type === 'green-news' && m.text.includes('together')).length, 2)
  assert.equal(h.game.snapshotForSave().world.play, undefined)
})

test('shoot while rising to gather, then drive down through the rim before counting two', (t) => {
  const h = at(t, 'hoops'), { a } = h
  const id = take(h, a)
  h.hold(a, 17, { z: 1 })
  assert.ok(distance(a.player, hoop) < 1.5)
  a.request('jump')
  a.request('primary', { phase: 'start' })
  h.hold(a, 2)
  assert.equal(carriedPiece(a.state, a.player)?.shot, 'Dunk')
  assert.equal(a.player.charge, null)
  h.advanceUntil(() => !carriedPiece(a.state, a.player), 10)
  const ball = a.state.play.pieces[id]
  assert.ok(ball.y > hoop.y && ball.vy < 0)
  assert.equal(a.state.play.points, 0)
  a.request('primary', { phase: 'release', aim: Math.PI })
  h.advance(15)
  assert.equal(a.state.play.points, 2)
  assert.ok(a.messages.some((m) => m.text?.includes('Dunk! +2')))
})

test('jump to meet a tap pass at the rim for an alley-oop without another input', (t) => {
  const h = at(t, 'hoops', { x: hoop.x, z: hoop.z - 1.1 }), { a, b } = h
  const id = take(h, a)
  h.hold(a, 6, { z: 1 })
  h.input(a)
  assert.match(actionHint(b.state, b.player)[1], /alley-oop/)
  b.request('jump')
  launch(h, a, 0, 0)
  h.advance(20)
  assert.equal(b.state.play.pieces[id].shot, 'Alley-oop')
  assert.equal(b.state.play.pieces[id].thrownBy, b.player.id)
  assert.equal(b.state.play.points, 2)
  assert.deepEqual(a.state.play, b.state.play)
  for (const seat of [a, b]) assert.ok(seat.messages.some((m) => m.text?.includes('Alley-oop! +2')))
})

test('a grounded receiver at the rim can catch and tap it back', (t) => {
  const h = at(t, 'hoops', { x: hoop.x, z: hoop.z - 1.1 }), { a, b } = h
  const id = take(h, a)
  h.hold(a, 6, { z: 1 })
  h.input(a)
  launch(h, a, 0, 0)
  h.advance(16)
  assert.equal(carriedPiece(b.state, b.player)?.id, id)
  launch(h, b, Math.PI, 0)
  h.advance(16)
  assert.equal(carriedPiece(a.state, a.player)?.id, id)
  assert.equal(a.state.play.points, 0)
})

test('the painted arc is worth two, stepping beyond it earns three even with the hand inside', () => {
  const game = newPlayground()
  for (const [extra, points] of [[0, 2], [0.1, 5]]) {
    const at = { x: hoop.x, z: hoop.z - summerKit.art.radius - extra }
    toss(game.pieces[0], player(0, at), 0, 0.56)
    stepPlay(game, 2)
    assert.equal(game.points, points)
  }
})

test('a moving release near the basket lays it up, a jump outside the arc earns three', (t) => {
  for (const [style, points] of [['Layup', 2], ['Jump shot', 3], ['Set shot', 3]]) {
    const h = at(t, 'hoops'), { a } = h
    const id = take(h, a)
    a.request('primary', { phase: 'start' })
    if (style === 'Jump shot') a.request('jump')
    h.hold(a, 14, { z: style === 'Layup' ? 1 : 0 })
    a.request('primary', { phase: 'release', aim: 0.13 })
    h.advance(2)
    assert.equal(a.state.play.pieces[id].shot, style)
    h.advance(45)
    assert.equal(a.state.play.points, points, style)
  }
})

test('a tap passes to the other seat, simultaneous stale pickup cannot steal it, disconnect frees a charged ball', (t) => {
  const { x, z } = pitches.hoops
  const h = at(t, 'hoops', { x: x + 2.58, z })
  const { a, b } = h
  const id = take(h, a)
  launch(h, a, Math.PI / 2, 0)
  h.advance(16)
  assert.equal(carriedPiece(b.state, b.player)?.id, id)
  a.request('interact', { choice: { action: 'take-piece', subject: id } })
  h.advance()
  assert.equal(a.state.play.pieces[id].owner, b.player.id)
  launch(h, b, -Math.PI / 2, 0)
  h.advance(16)
  assert.equal(carriedPiece(a.state, a.player)?.id, id)
  a.request('primary', { phase: 'start' })
  h.hold(a, 6)
  a.close()
  h.advance()
  assert.equal(b.state.play.pieces[id].owner, undefined)
  const back = h.join(tokens[0])
  assert.equal(back.player.charge, null)
  assert.equal(take(h, back), id)
  launch(h, back, 0, 17)
  h.advance(45)
  assert.equal(b.state.play.baskets, 1)
  assert.deepEqual(b.state.play, back.state.play)
})

test('a ringer rests around the peg and can be retrieved for another try', (t) => {
  const h = at(t, 'shoes'), { a } = h
  const id = take(h, a)
  launch(h, a, 0, 17)
  h.advance(76)
  const result = a.state.play.pieces[id]
  assert.equal(distance(result, stake) < playPieces[id].r, true)
  assert.equal(a.state.play.ringers, 1)
  assert.ok(result.asleep)
  take(h, a)
  launch(h, a, 0.39, 17)
  h.advance(65)
  assert.equal(a.state.play.ringers, 1)
})

test('sand takes a low bounce, a high serve crosses and a stray ball returns', (t) => {
  const h = at(t, 'beach'), { a } = h
  const id = take(h, a)
  launch(h, a, Math.PI / 2, 4)
  h.advanceUntil(() => a.state.play.pieces[id].asleep, 170)
  assert.ok(a.state.play.pieces[id].x < grounds.beach.x)
  const act = defaultInteraction(a.state, a.player)
  if (act.action === 'return-set') take(h, a, act.action)
  take(h, a)
  launch(h, a, Math.PI / 2, 30)
  h.advance(33)
  assert.ok(a.state.play.pieces[id].x > grounds.beach.x)
  h.advance(170)
  assert.equal(a.state.play.pieces[id].x, newPlayground().pieces[id].x)
})

test('bocce reports where a roll finishes, including a moved pallino', (t) => {
  const h = at(t, 'bowls'), { a } = h
  const id = take(h, a)
  assert.equal(playPieces[id].tint, 'red')
  launch(h, a, Math.PI / 2, 31)
  h.advance(170)
  const target = a.state.play.pieces.find((p) => playPieces[p.id].name === 'Pallino')
  assert.ok(a.messages.some((m) => m.type === 'green-news' && m.text.startsWith('Coral closest')))
  assert.ok(target.x > newPlayground().pieces[target.id].x)
})

test('no basket from the underside or on a second crossing by an already scored ball', () => {
  const game = newPlayground()
  const ball = game.pieces[0]
  toss(ball, player(0, pitches.hoops), 0, 0.54)
  Object.assign(ball, hoop, { vy: 1, vz: 0 })
  stepPlay(game, 0.02)
  assert.equal(game.baskets, 0)
  stepPlay(game, 0.33)
  assert.equal(game.baskets, 1)
  Object.assign(ball, hoop, { y: hoop.y + 0.1, vy: -1 })
  stepPlay(game, 0.33)
  assert.equal(game.baskets, 1)
})

test('one player preparing Blue still hears the other player’s Coral finish', (t) => {
  const h = at(t, 'bowls', pitches.bowls), { a, b } = h
  assert.equal(playPieces[take(h, a)].tint, 'red')
  assert.equal(playPieces[take(h, b)].tint, 'blue')
  launch(h, a, Math.PI / 2, 31)
  h.advance(170)
  assert.ok(carriedPiece(b.state, b.player))
  for (const seat of [a, b]) assert.equal(seat.messages.filter((m) => m.type === 'green-news' && m.text.startsWith('Coral closest')).length, 1)
})

test('Workbench seek and continuous shots agree with host timing near the rim', async () => {
  const { previewCourt } = await import('../src/workbench/free-play.ts')
  const { tickSeconds } = await import('../server/game.ts')
  const { walkingHeight } = await import('../src/terrain.ts')
  for (const effort of [59, 71]) {
    const values = { pitch: 'hoops', direction: 2, effort }
    const host = newPlayground()
    toss(host.pieces[0], { ...pitches.hoops, id: 0, y: walkingHeight(pitches.hoops) }, Math.PI / 90, effort / 100)
    for (let tick = 0; tick < Math.floor(6.7 / tickSeconds); tick++) stepPlay(host, tickSeconds)
    const preview = previewCourt()
    assert.deepEqual(preview(8, values).game, host)
    for (const speed of [30, 60, 120]) {
      for (let i = 0; i < speed * 8; i++) preview(i / speed, values)
      assert.deepEqual(preview(8, values).game, host)
    }
  }
})

test('bocce starts and releases inside the square, then returns both colours to the racks', (t) => {
  const h = at(t, 'bowls'), { a } = h
  const bowls = (game) => game.pieces.filter((p) => playPieces[p.id].site === 'bowls')
  const rack = newPlayground()
  for (const p of bowls(rack)) {
    const item = playPieces[p.id]
    if (item.name === 'Pallino') assert.equal(p.z, grounds.bowls.z)
    else assert.ok(Math.abs(p.z - grounds.bowls.z) - item.r > grounds.bowls.d / 2)
  }
  const id = take(h, a)
  a.request('primary', { phase: 'start' })
  h.hold(a, 12, { x: 1 })
  assert.ok(a.player.charge)
  assert.match(defaultInteraction(a.state, a.player).label, /behind the line/)
  a.request('primary', { phase: 'release', aim: Math.PI / 2 })
  h.hold(a, 1)
  assert.equal(carriedPiece(a.state, a.player).id, id)
  a.request('primary', { phase: 'start' })
  h.hold(a, 2)
  assert.equal(a.player.charge, null)
  h.hold(a, 12, { x: -1 })
  launch(h, a, Math.PI / 2, 31)
  h.advance(170)
  assert.equal(a.state.play.pieces[id].thrownBy, a.player.id)
  h.hold(a, 10, { x: 1 })
  take(h, a, 'return-set')
  assert.deepEqual(bowls(a.state.play), bowls(rack))
})

test('bocce skips a spare left on the lane but a previously rolled bowl can be knocked', () => {
  for (const played of [false, true]) {
    const game = newPlayground()
    const coral = game.pieces.find((p) => playPieces[p.id].name === 'Coral')
    const blue = game.pieces.find((p) => playPieces[p.id].name === 'Blue')
    Object.assign(blue, { x: grounds.bowls.x, z: grounds.bowls.z })
    if (played) blue.thrownBy = 1
    toss(coral, player(0, pitches.bowls), Math.PI / 2, 1)
    stepPlay(game, 2)
    assert.equal(blue.x > grounds.bowls.x, played)
  }
})
