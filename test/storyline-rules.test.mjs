import { URL } from 'node:url'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createResidents } from '../server/residents.ts'
import { isResidentRecords } from '../server/resident-save.ts'
import { jobs } from '../src/jobs.ts'
import { activeFavor, favorLine, openOffer, residentFavorGuide } from '../src/residents/favors.ts'
import { secondsAtIslandHour } from '../src/residents/schedule.ts'
import { initialResidents } from '../src/residents/trust.ts'
import { joinStoryFiles, newStoryOffer, parseStoryDraft, splitStoryFiles, storyFilenames, previewOffer, serializeStoryDraft, storyDraft, storyResidents, validateStoryDraft } from '../src/storylines/authoring.ts'
import { residentGraph } from '../src/storylines/residents.ts'
import { starterResidents } from '../src/worlds/starter/residents.ts'

function row(draft, id) {
  return draft.offers.find((entry) => entry.id === id)
}

function stateAt(hour) {
  return { residents: initialResidents(starterResidents), islandTime: secondsAtIslandHour(hour), crewCoins: 0 }
}

test('the projection follows every registered objective and preserves direct world grants', () => {
  const draft = storyDraft()
  assert.deepEqual(validateStoryDraft(draft), [])
  const { nodes, edges } = residentGraph(draft)
  const registry = storyResidents(draft)
  for (const [index, resident] of starterResidents.entries()) {
    const person = nodes.find(({ id }) => id === 'resident:' + resident.id)
    assert.equal(person.schedule.departs, resident.schedule.departs)
    for (const favor of resident.favors) {
      const match = nodes.find(({ id }) => id === favor.id)
      assert.equal(match.title, favor.title)
      assert.equal(match.coins, favor.coins)
      assert.equal(match.resident, resident.id)
      if ('custom' in favor.kind) assert.ok(registry[index].favors.includes(favor))
      assert.equal(match.editable, Boolean(row(draft, favor.id)))
    }
  }
  for (const [key, job] of Object.entries(jobs)) {
    const order = nodes.find(({ id }) => id === 'order:' + key)
    assert.ok(order.repeat)
    assert.equal(order.coins, job.coins)
  }
  assert.ok(edges.every(({ from, to }) => [from, to].every((key) => nodes.some(({ id }) => key === id))))
  assert.ok(edges.some(({ from, to, kind }) => from === 'wren-pie' && to === 'wren-soup' && kind === 'priority'))
  assert.ok(!edges.some(({ from, to, kind }) => from === 'wren-pie' && to === 'wren-soup' && kind === 'requires'))
})

test('round trip a new offer through preview, host acceptance, hand-in outside the window and crew trust', () => {
  const draft = storyDraft()
  const extra = newStoryOffer('mara', 'mara-seaside')
  extra.gates = { all: ['mara-supper'], any: ['ines-display', 'kit-sail'], trust: 1, stop: 'work', from: 10, until: 14 }
  extra.coins = 11
  draft.offers.push(extra)
  const parsed = parseStoryDraft(serializeStoryDraft(draft))
  assert.deepEqual(parsed.draft, draft)
  const registry = storyResidents(parsed.draft)
  const subject = registry.findIndex(({ id }) => id === 'mara')
  const mara = registry[subject]
  const sample = { hour: 12, trust: 1, kept: ['mara-supper'] }
  const state = stateAt(sample.hour)
  Object.assign(state.residents.mara, { trust: 1, kept: ['mara-supper'] })
  assert.equal(openOffer(mara, state), undefined)
  assert.equal(previewOffer(extra, sample).eligible, false)
  sample.kept.push('ines-display')
  state.residents.ines.kept.push('ines-display')
  assert.deepEqual(previewOffer(extra, sample), { eligible: true, reasons: [], stop: 'work' })
  assert.equal(openOffer(mara, state).id, extra.id)
  assert.equal(favorLine(mara, state), extra.offer)
  for (const hour of [9, 14]) {
    state.islandTime = secondsAtIslandHour(hour)
    assert.equal(openOffer(mara, state), undefined)
    assert.equal(previewOffer(extra, { ...sample, hour }).eligible, false)
  }
  state.islandTime = secondsAtIslandHour(12)
  const member = { player: { id: 1, goods: { fish: 2 } } }
  const { interactions } = createResidents(state, registry, {}, () => {})
  interactions['accept-favor'](member, subject)
  state.islandTime = secondsAtIslandHour(17)
  assert.equal(activeFavor(mara, state).id, extra.id)
  interactions['hand-over'](member, subject)
  interactions['hand-over'](member, subject)
  assert.equal(state.crewCoins, extra.coins)
  assert.equal(member.player.goods.fish, 1)
  assert.equal(state.residents.mara.trust, 2)
  assert.deepEqual(state.residents.mara.kept, ['mara-supper', extra.id])
  assert.equal(starterResidents[subject].favors.some(({ id }) => id === extra.id), false)
  const { edges } = residentGraph(parsed.draft)
  assert.equal(edges.filter((edge) => edge.to === extra.id && edge.mode === 'any').length, 2)
})

test('changing offer copy and reward reaches the host and the save keeps its native id', () => {
  const draft = storyDraft()
  const supper = row(draft, 'mara-supper')
  supper.coins = 19
  supper.offer = '“Could you help?”'
  const registry = storyResidents(parseStoryDraft(serializeStoryDraft(draft)).draft)
  const state = stateAt(12)
  const subject = registry.findIndex(({ id }) => id === supper.resident)
  assert.equal(favorLine(registry[subject], state), supper.offer)
  const member = { player: { id: 1, goods: { carrots: 2 } } }
  const { interactions } = createResidents(state, registry, {}, () => {})
  interactions['accept-favor'](member, subject)
  interactions['hand-over'](member, subject)
  assert.equal(state.crewCoins, 19)
  assert.ok(isResidentRecords(state.residents, state.islandTime))
})

test('deferring the first study skips underwater work until the crew has the mask', () => {
  const draft = storyDraft()
  row(draft, 'tove-silver').gates.until = 9
  row(draft, 'tove-chorus').next = 'Visit the reeds.'
  const tove = storyResidents(draft).find(({ id }) => id === 'tove')
  const state = { ...stateAt(12), journal: { entries: {} } }
  const found = openOffer(tove, state)
  assert.equal(found.id, 'tove-chorus')
  assert.equal(residentFavorGuide(tove, found, state, {}).next, 'Visit the reeds.')
})

test('invalid inputs never compile, including cycles through native events and impossible trust recovery', () => {
  const edits = [
    (d) => { d.version = 2 },
    (d) => { d.offers = [] },
    (d) => { d.offers[0] = null },
    (d) => { d.offers[0].coins = -1 },
    (d) => { d.offers[0].coins = Infinity },
    (d) => { d.offers[0].gates.all = ['mara-supper'] },
    (d) => { d.offers[0].gates.all = ['unknown'] },
    (d) => { d.offers[0].gates.stop = 'indoors' },
    (d) => { d.offers[0].gates.until = 4 },
    (d) => { d.offers[0].gates.trust = 3 },
    (d) => { d.offers[0].gates.when = 'always' },
    (d) => { d.offers[0].resident = 'bram' },
    (d) => { d.offers[0].id = '__proto__' },
    (d) => { d.offers[0].title = ' '.repeat(5) },
    (d) => { d.offers.reverse() },
    (d) => { d.offers.push(newStoryOffer('mara', 'mara-penny')) },
    (d) => { d.offers.push(newStoryOffer('mara', 'mara-new'), newStoryOffer('mara', 'mara-new')) },
    (d) => { row(d, 'tove-silver').gates.any = ['tove-windfish'] },
    (d) => { row(d, 'wren-soup').gates.trust = 3 },
    (d) => {
      row(d, 'ines-display').gates.all = ['kit-sail']
      row(d, 'kit-sail').gates.all = ['ines-display']
    },
  ]
  for (const edit of edits) {
    const draft = storyDraft()
    edit(draft)
    assert.ok(validateStoryDraft(draft).length, String(edit))
    assert.equal(parseStoryDraft(JSON.stringify(draft)).draft, undefined)
    assert.throws(() => storyResidents(draft))
    assert.throws(() => serializeStoryDraft(draft))
  }
  assert.equal(parseStoryDraft('{').draft, undefined)
})

test('resident files round trip byte for byte and edited owners keep independent priorities', () => {
  const files = Object.fromEntries(storyFilenames.map((name) => [name, readFileSync(new URL('../src/worlds/starter/storylines/' + name, import.meta.url), 'utf8')]))
  const draft = joinStoryFiles(files)
  assert.deepEqual(draft, storyDraft())
  assert.deepEqual(splitStoryFiles(draft), files)
  const one = newStoryOffer('kit', 'kit-lunch')
  const two = newStoryOffer('mara', 'mara-fish')
  const three = newStoryOffer('kit', 'kit-supper')
  three.gates.all.push(two.id)
  draft.offers.push(one, two, three)
  const edited = splitStoryFiles(draft)
  assert.deepEqual(Object.keys(edited).filter((name) => edited[name] !== files[name]), ['mara.json', 'kit.json'])
  const restored = joinStoryFiles(edited)
  assert.deepEqual(splitStoryFiles(restored), edited)
  const kit = storyResidents(restored).find(({ id }) => id === 'kit')
  assert.deepEqual(kit.favors.slice(-2).map(({ id }) => id), [one.id, three.id])
  assert.throws(() => joinStoryFiles({ ...edited, 'mara.json': files['mara.json'] }), /Unknown prerequisite/)
  assert.throws(() => joinStoryFiles({ ...edited, 'mara.json': edited['kit.json'] }), /Invalid resident/)
  assert.throws(() => joinStoryFiles({ ...files, '../kit.json': '{}' }))
})

test('a later edit cannot remove or retarget published goods favors before a restart', () => {
  const published = storyDraft()
  published.offers.push(newStoryOffer('kit', 'kit-lunch'), newStoryOffer('kit', 'kit-supper'))
  const update = joinStoryFiles(splitStoryFiles(published))
  row(update, 'kit-supper').coins = 18
  assert.deepEqual(validateStoryDraft(update, published), [])
  assert.ok(validateStoryDraft(storyDraft(), published).length)
  row(update, 'kit-supper').goods = 'carrots'
  assert.ok(validateStoryDraft(update, published).length)
  row(update, 'kit-supper').goods = 'fish'
  update.offers.splice(-2, 2, ...update.offers.slice(-2).reverse())
  assert.ok(validateStoryDraft(update, published).length)
})
