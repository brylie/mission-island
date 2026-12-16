import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import process from 'node:process'
import test from 'node:test'
import { ferryStages } from '../src/ferry-repair.ts'
import { jobs, secondIslandGoal } from '../src/jobs.ts'
import { careerUnlockXp, learnerVehicles, practiceStopXp } from '../src/learner-vehicles.ts'
import { crateDriverXp, haulerUnlockXp, oreContracts, qualifyingMetres } from '../src/ore-contracts.ts'
import { storyDraft } from '../src/storylines/authoring.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { queryStory } from '../src/storylines/query.ts'
import { rounds } from '../src/worlds/starter/residents/rounds.ts'

const graph = storyGraph()
const node = (id) => graph.nodes.find((n) => n.id === id)
const ids = (result) => result.nodes.map((n) => n.id)
const incoming = (id) => graph.edges.filter((edge) => edge.to === id)

test('story graph is deterministic, closed and JSON-safe', () => {
  const keys = new Set(ids(graph))
  assert.equal(keys.size, graph.nodes.length)
  assert.equal(JSON.stringify(graph), JSON.stringify(storyGraph()))
  assert.equal(JSON.stringify(graph), JSON.stringify(storyGraph(storyDraft())))
  for (const { from, to } of graph.edges) {
    assert.ok(keys.has(from), from)
    assert.ok(keys.has(to), to)
  }
  for (const row of graph.nodes) {
    assert.ok(row.title && row.starts && row.completion && row.source, row.id)
    assert.ok(!JSON.stringify(row).includes('undefined'), row.id)
  }
})

test('charter counts recurring board orders and distinct signatures alongside the required starter shift', () => {
  const charter = incoming('ferry:charter')
  const count = charter.filter((edge) => edge.mode === 'count')
  assert.ok(charter.some((edge) => edge.from === 'starter:fire' && edge.kind === 'requires'))
  assert.ok(count.every((edge) => edge.count === secondIslandGoal && edge.kind === 'contributes'))
  assert.deepEqual(count.filter((edge) => !edge.signature).map((edge) => edge.from).sort(), Object.keys(jobs).map((key) => 'order:' + key).sort())
  for (const { id, resident } of graph.nodes.filter((n) => n.kind === 'favor')) {
    assert.ok(count.some((edge) => edge.from === id && edge.signature === resident), id)
  }
  for (const key of Object.keys(rounds)) {
    assert.ok(count.some((edge) => edge.from === 'post:' + key && edge.signature === 'Post office'))
  }
  for (const { id, coins, crates } of ferryStages) {
    const { completion } = node('ferry:' + id)
    assert.ok(completion.includes(coins + ' crew coins') && completion.includes(crates + ' parts'))
  }
})

test('driver XP comes from qualifying crates including ferry timber and grants individual ore contracts', () => {
  const target = node('delivery:certified')
  assert.equal(target.scope, 'personal')
  assert.equal(target.xp.threshold, haulerUnlockXp)
  assert.ok(target.conditions[0].includes(qualifyingMetres + ' m'))
  assert.deepEqual(incoming(target.id).map((edge) => edge.from).sort(), ['ferry:timber', 'order:beach-gear', 'order:farm-supplies', 'starter:delivery'])
  for (const { from } of incoming(target.id)) assert.equal(node(from).xp.amount, crateDriverXp)
  const tickets = queryStory(graph, { id: target.id, direction: 'after' }).nodes.slice(1)
  assert.deepEqual(tickets.map((n) => n.id), oreContracts.map((order) => 'ore:' + order.id))
  assert.ok(tickets.every((n) => n.repeat && n.scope === 'personal'))
})

test('every learner stop keeps route order, lesson and coordinates while crew qualifications remain independent', () => {
  for (const [vehicle, { career, stops }] of Object.entries(learnerVehicles)) {
    const prefix = 'tour:' + vehicle
    const certificate = node(prefix + ':qualified')
    assert.deepEqual(certificate.xp, { track: career, threshold: careerUnlockXp })
    assert.equal(certificate.scope, 'personal')
    assert.match(certificate.rewards[0], /Future jobs/)
    let previous = prefix
    for (const { name, x, z, lesson } of stops) {
      const current = graph.nodes.find((n) => n.title === name && n.id.startsWith(prefix + ':'))
      assert.deepEqual(current.places, [{ name, x, z }])
      assert.deepEqual(current.xp, { track: career, amount: practiceStopXp })
      if (lesson) assert.ok(current.rewards.includes(lesson))
      assert.ok(incoming(current.id).some((edge) => edge.from === previous && edge.kind === 'requires'))
      previous = current.id
    }
  }
  assert.equal(node('produce:qualified').scope, 'crew')
  assert.deepEqual(ids(queryStory(graph, { id: 'produce:qualified', direction: 'both' })), ['produce:starter', 'produce:qualified', 'produce:harvest'])
  assert.deepEqual(ids(queryStory(graph, { id: 'aviation:free', direction: 'before' })), ['aviation:checkout', 'aviation:survey', 'aviation:free'])
})

test('alternative repairs, location search, branch filters and disconnected selections', () => {
  const alternatives = incoming('penny:launch')
  assert.equal(alternatives.length, 2)
  assert.ok(alternatives.every((edge) => edge.mode === 'any' && edge.group === 'repair'))
  assert.deepEqual(ids(queryStory(graph, { career: 'delivery', place: 'school', text: 'navigation' })), ['ore:compasses'])
  assert.deepEqual(queryStory(graph, { id: 'missing' }), { nodes: [], edges: [] })
  assert.ok(!ids(queryStory(graph, { id: 'penny:sail', direction: 'both' })).includes('penny:wood'))
  assert.equal(node('post:shipyard').repeat, false)
  assert.equal(node('post:tea').repeat, true)
  assert.equal(node('event:wildfire').repeat, true)
  assert.deepEqual(ids(queryStory(graph, { id: 'event:night-watch', direction: 'both' })), ['event:night-watch'])
})

test('cycles terminate, depth bounds hops and priority is separate from progression', () => {
  const loop = {
    nodes: ['a', 'b', 'c', 'd'].map((id) => ({ id, places: [] })),
    edges: [
      { from: 'a', to: 'b', kind: 'unlocks' },
      { from: 'b', to: 'c', kind: 'unlocks' },
      { from: 'c', to: 'a', kind: 'recovery' },
      { from: 'c', to: 'd', kind: 'priority' },
    ],
  }
  const query = { id: 'a', direction: 'after' }
  assert.deepEqual(ids(queryStory(loop, query)), ['a', 'b', 'c'])
  assert.deepEqual(ids(queryStory(loop, { ...query, depth: 1 })), ['a', 'b'])
  assert.deepEqual(ids(queryStory(loop, { ...query, depth: 0 })), ['a'])
})

function cli(args, input) {
  return spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/storylines.mjs', ...args], { encoding: 'utf8', input })
}

test('CLI previews a checked draft with the same query and rejects invalid imports and arguments', () => {
  const draft = storyDraft()
  const offer = draft.offers[0]
  offer.title = 'A changed title'
  const result = cli(['--draft', '-', '--resident', offer.resident, '--direction', 'after', '--depth', '1'], JSON.stringify(draft))
  assert.equal(result.status, 0, result.stderr)
  const expected = queryStory(storyGraph(draft), { resident: offer.resident, direction: 'after', depth: 1 })
  assert.equal(result.stdout.trim(), JSON.stringify(expected))
  assert.equal(JSON.parse(result.stdout).nodes.find((row) => row.id === offer.id).title, offer.title)
  const invalid = cli(['--draft', '-', '--check'], '{"version":0}')
  assert.equal(invalid.status, 1)
  assert.equal(invalid.stdout, '')
  assert.ok(JSON.parse(invalid.stderr).diagnostics.length)
  assert.equal(cli(['--direction', 'before', '--depth', '-2']).status, 1)
})

test('CLI emits canonical authoring JSON and accepts it back as a draft', () => {
  const source = cli(['--source'])
  assert.equal(source.status, 0, source.stderr)
  assert.deepEqual(JSON.parse(source.stdout), storyDraft())
  const normalized = cli(['--source', '--draft', '-'], JSON.stringify(storyDraft()))
  assert.equal(normalized.stdout, source.stdout)
  const check = cli(['--check'])
  assert.deepEqual(JSON.parse(check.stdout), { nodes: graph.nodes.length, edges: graph.edges.length, diagnostics: [] })
})

test('one Git file can be previewed alongside unchanged residents and queried as a compact outline', () => {
  const source = cli(['--source', '--resident', 'wren'])
  assert.equal(source.status, 0, source.stderr)
  assert.equal(source.stdout, readFileSync('src/worlds/starter/storylines/wren.json', 'utf8'))
  const file = JSON.parse(source.stdout)
  const offer = file.offers[0]
  offer.title = 'Wren’s revised title'
  const outline = cli(['--outline', '--draft', '-'], JSON.stringify(file))
  assert.equal(outline.status, 0, outline.stderr)
  const result = JSON.parse(outline.stdout)
  assert.deepEqual(ids(result), ids(graph))
  assert.equal(result.nodes.find((row) => row.id === offer.id).title, offer.title)
  assert.equal(result.nodes.find((row) => row.id === 'mara-supper').title, node('mara-supper').title)
  assert.equal(result.edges.length, graph.edges.length)
  assert.ok(outline.stdout.length < JSON.stringify(graph).length)
  offer.coins = -1
  const invalid = cli(['--check', '--draft', '-'], JSON.stringify(file))
  assert.equal(invalid.status, 1)
  assert.ok(JSON.parse(invalid.stderr).diagnostics.length)
})
