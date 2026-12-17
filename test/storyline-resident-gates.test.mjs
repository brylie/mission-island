import assert from 'node:assert/strict'
import test from 'node:test'
import { allowedSwim, finsFavor, maskFavor } from '../src/diving.ts'
import { conversationLines, openOffer } from '../src/residents/favors.ts'
import { breakPromise, initialResidents, keepFavor, trustedThreshold } from '../src/residents/trust.ts'
import { newStoryOffer, storyDraft, storyResidents, validateStoryDraft } from '../src/storylines/authoring.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { queryStory } from '../src/storylines/query.ts'
import { daySeconds } from '../src/weather.ts'

test('the graph includes each native condition and its predecessor exactly once', () => {
  const { nodes, edges } = storyGraph()
  for (const resident of storyResidents()) {
    for (const favor of resident.favors) {
      const node = nodes.find(({ id }) => id === favor.id)
      for (const { label } of favor.conditions ?? []) assert.ok(node.conditions.includes(label), favor.id)
      const required = [...(favor.requires ?? []), ...(favor.conditions ?? []).map(({ after, milestone }) => after ?? milestone)]
      for (const predecessor of required.filter(Boolean)) {
        const links = edges.filter(({ from, to, kind }) => from === predecessor && to === favor.id && kind === 'requires')
        assert.equal(links.length, 1, predecessor + ' → ' + favor.id)
      }
    }
  }
})

test('an authored choice gates the same conversation and edges', () => {
  const draft = storyDraft()
  const { gates } = draft.offers.find(({ id }) => id === 'ines-display')
  gates.all = ['mara-supper']
  gates.any = ['bram-staging', 'tove-silver']
  const { edges } = storyGraph(draft)
  const registry = storyResidents(draft)
  const ines = registry.find(({ id }) => id === 'ines')
  const state = { residents: initialResidents(registry) }
  const links = edges.filter(({ to }) => to === 'ines-display')
  assert.ok(links.some(({ from, kind }) => from === 'mara-supper' && kind === 'requires'))
  assert.deepEqual(links.filter(({ kind }) => kind === 'alternative').map(({ from }) => from), gates.any)
  assert.equal(openOffer(ines, state), undefined)
  state.residents.mara.kept.push('mara-supper')
  assert.equal(openOffer(ines, state), undefined)
  state.residents.tove.kept.push('tove-silver')
  assert.equal(openOffer(ines, state).id, 'ines-display')
})

test('a new recovery route works through a real breach and the same trust gate in the graph', () => {
  const draft = storyDraft()
  draft.offers.find(({ id }) => id === 'wren-pie').gates.trust = trustedThreshold
  assert.ok(validateStoryDraft(draft).some(({ id }) => id === 'wren-pie'))
  const extra = newStoryOffer('wren', 'wren-apples')
  draft.offers.push(extra)
  assert.deepEqual(validateStoryDraft(draft), [])
  const { nodes, edges } = storyGraph(draft)
  assert.equal(nodes.find(({ id }) => id === 'wren-pie').gates.trust, trustedThreshold)
  assert.ok(edges.some(({ from, to, group }) => from === extra.id && to === 'outcome:wren-rebuilt' && group === 'rebuild'))
  const registry = storyResidents(draft)
  const wren = registry.find(({ id }) => id === 'wren')
  const state = {
    residents: initialResidents(registry),
    crewCoins: 0,
    islandTime: daySeconds * 2,
    gateRepair: { stage: 'mended', mendedAt: 0 },
    materialsWork: { checkout: 'qualified' },
  }
  // Existing saves with a physically mended gate can still take the edging job.
  assert.equal(openOffer(wren, state).id, 'wren-edging')
  keepFavor(state, wren, wren.favors.find(({ id }) => id === 'wren-gate'))
  for (const expected of ['wren-edging', 'wren-bench-lunch', 'wren-swell', 'wren-soup', extra.id, 'wren-pie']) {
    const offer = openOffer(wren, state)
    assert.equal(offer.id, expected)
    if (offer.report) {
      state.residents.wren.active = offer.id
      breakPromise(state, wren, offer)
    }
    keepFavor(state, wren, offer)
  }
  assert.equal(state.residents.wren.forgiven, 1)
})

test('Before includes the only trust credit but excludes same-level and downstream favors', () => {
  const draft = storyDraft()
  const id = 'ines-display'
  draft.offers.find((offer) => offer.id === id).gates.trust = 1
  const later = newStoryOffer('ines', 'ines-later')
  later.gates.all = [id]
  const peer = newStoryOffer('ines', 'ines-peer')
  peer.gates.trust = 1
  draft.offers.push(later, peer)
  const registry = storyResidents(draft)
  const ines = registry.find((resident) => resident.id === 'ines')
  const state = { residents: initialResidents(registry), crewCoins: 0 }
  assert.equal(openOffer(ines, state), undefined)
  const graph = storyGraph(draft)
  const credits = (to) => graph.edges.filter((edge) => edge.to === to && edge.group === 'trust').map(({ from }) => from)
  const concert = ines.favors.find((favor) => favor.id === 'ines-goldfinch')
  assert.deepEqual(credits(id), [concert.id])
  assert.deepEqual(credits(peer.id), [concert.id])
  assert.ok(queryStory(graph, { id, direction: 'before' }).nodes.some((node) => node.id === concert.id))
  keepFavor(state, ines, concert)
  assert.equal(openOffer(ines, state).id, id)
  assert.deepEqual(credits('wren-swell'), ['wren-gate', 'wren-edging', 'wren-bench-lunch'])
})

for (const chorusFirst of [false, true]) {
  test('Tove explains the latest loan and the crew can use it with chorus ' + (chorusFirst ? 'first' : 'last'), () => {
    const draft = storyDraft()
    const chorus = 'tove-chorus'
    if (chorusFirst) draft.offers.find(({ id }) => id === maskFavor).gates.all = [chorus]
    const registry = storyResidents(draft)
    const tove = registry.find(({ id }) => id === 'tove')
    const state = { residents: initialResidents(registry), crewCoins: 0 }
    const { nodes } = storyGraph(draft)
    const study = (id, guidance, swim) => {
      const offer = openOffer(tove, state)
      assert.equal(offer.id, id)
      keepFavor(state, tove, offer)
      assert.match(conversationLines(tove, state).join(' '), guidance)
      assert.equal(allowedSwim(state, { mask: 'dive' }, false).mask, swim)
      if (id !== chorus) assert.match(nodes.find((node) => node.id === id).rewards.join(' '), guidance)
    }
    if (chorusFirst) study(chorus, /frog/, undefined)
    study(maskFavor, /snorkel mask/, 'glide')
    study(finsFavor, /fins/, 'dive')
    if (!chorusFirst) study(chorus, /frog/, 'dive')
  })
}
