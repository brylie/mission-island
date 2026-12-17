import { addEvents } from '../src/storylines/events.ts'
import { source } from '../src/storylines/source.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createMailboat } from '../server/penny-post.ts'
import { loft } from '../src/assets/geometry/boat-loft.ts'
import { penny } from '../src/assets/geometry/penny-post.ts'
import { onCabin } from '../src/boat-loft.ts'
import { ferrySignatures } from '../src/ferry-charter.ts'
import { emptyLedger, ferryStages, fitting } from '../src/ferry-repair.ts'
import { nextRound } from '../src/island-post.ts'
import { secondIslandGoal } from '../src/jobs.ts'
import { mailOptions } from '../src/penny-post.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { nextDawn } from '../src/weather.ts'
import { yardDrop } from '../src/worlds/starter/ferry-terminal.ts'

const { nodes, edges } = storyGraph()
const node = (id) => nodes.find((row) => row.id === id)
const incoming = (to) => edges.filter((edge) => edge.to === to)

test('each advertised repair accepts the hull and unlocks a voyage, then Mara, Kit and the priority print round', () => {
  for (const { from } of incoming('penny:launch')) {
    const player = { id: 0, grounded: true, materials: { timber: 1 }, ...node(from).places[0] }
    const state = { greenLife: { penny: { runs: 0, loan: 0 } }, islandTime: 0, ferryRepair: { stage: 0 } }
    const kept = []
    const host = createMailboat(state, () => {}, (_, favor) => kept.push(favor.id))
    const actions = () => mailOptions(state, player).map(({ action }) => action)
    assert.deepEqual(actions(), [])
    host.interactions['lift-mailboat']({ player })
    const [repair] = actions()
    host.interactions[repair]({ player })
    assert.equal('penny:' + state.greenLife.penny.repair.kind, from)
    Object.assign(player, penny.start)
    assert.deepEqual(actions(), ['send-mailboat'])
    host.interactions['send-mailboat']({ player })
    host.fisher({ player })
    assert.deepEqual(kept, [])
    host.interactions['catch-mailboat']({ player })
    host.fisher({ player })
    assert.ok(incoming(kept[0]).some((edge) => edge.from === 'penny:launch'))
    state.islandTime = nextDawn(state.islandTime)
    host.builder({ player })
    const priority = 'post:' + nextRound(state)
    assert.equal(node(priority).repeat, false)
    assert.ok(incoming(priority).some((edge) => edge.from === kept[1]))
    state.greenLife.post = { stamped: true, count: 1 }
    assert.notEqual('post:' + nextRound(state), priority)
  }
})

test('Button waits for dawn and the charter counts each eligible signer once', () => {
  const lantern = { rung: loft.marks.length, first: 0 }
  assert.equal(onCabin(lantern, 0), false)
  assert.equal(onCabin(lantern, nextDawn(0)), true)
  assert.equal(incoming('loft:button')[0].from, 'loft:crossing')
  const residents = { mara: { kept: ['a', 'b'] }, visitor: { kept: ['a'] } }
  const state = { residents, greenLife: { lantern, post: { count: 2 } }, aviation: { qualified: true } }
  assert.deepEqual(ferrySignatures(state), ['Mara', 'Post office', 'Windstone gliders'])
  lantern.passenger = 'landed'
  assert.deepEqual(ferrySignatures(state), ['Mara', 'Post office', 'Windstone gliders', 'Button’s paw print'])
  const graph = { nodes: [node('resident:ines'), { kind: 'favor', id: 'visitor-work', resident: 'visitor' }], edges: [] }
  addEvents(graph, source.scenes.goldfinch)
  assert.ok(!graph.edges.some(({ from }) => from === 'visitor-work'))
  const keys = new Set(incoming('ferry:charter').map(({ signature }) => signature))
  for (const key of ['mara', 'Post office', 'Windstone', 'Button']) assert.ok(keys.has(key))
  assert.ok(!keys.has('visitor'))
})

test('stone fitting and the restored postal route follow the same ferry stages as the graph', () => {
  const state = { mission: 'complete', jobs: { completed: secondIslandGoal }, items: [], ferryRepair: { haul: 0, ledger: ferryStages.map(() => emptyLedger()) } }
  const player = { ...yardDrop, grounded: true, materials: { stone: 1 } }
  for (const [stage, { id }] of ferryStages.entries()) {
    state.ferryRepair.stage = stage
    const accepts = node('ferry:' + id).conditions.includes('Fit timber or stone.')
    assert.equal(fitting(state, player)?.material === 'stone', accepts)
  }
  const before = nextRound(state)
  state.ferryRepair.stage++
  const restored = nextRound(state)
  assert.notEqual(before, restored)
  assert.ok(incoming('post:' + restored).some((edge) => edge.from === 'ferry:' + ferryStages.at(-1).id))
})

test('wildfire watch shows the awake lookout, ignition window and drizzle tolerance', () => {
  const conditions = node('event:wildfire').conditions.join(' ')
  assert.match(conditions, /At least one connected crewmate is awake/)
  assert.match(conditions, /08:00 .*before 17:00/)
  assert.match(conditions, /2 dry hours.*Light drizzle.*0\.3/)
})
