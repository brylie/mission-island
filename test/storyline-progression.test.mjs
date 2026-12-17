import assert from 'node:assert/strict'
import test from 'node:test'
import { createDrivingPractice } from '../server/driving-practice.ts'
import { createFarmOrders } from '../server/farm-orders.ts'
import { createFreight } from '../server/freight.ts'
import { availableJobs } from '../server/job-choice.ts'
import { createOrders } from '../server/orders.ts'
import { nextOuting } from '../src/aviation.ts'
import { farmInteractions, farmOrders, restoreFarmWork } from '../src/farm-orders.ts'
import { jobBoard, jobs } from '../src/jobs.ts'
import { freshPracticeTour } from '../src/learner-vehicles.ts'
import { qualifyingMetres } from '../src/ore-contracts.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { produceCounter } from '../src/worlds/starter/farm-order-sites.ts'

const { nodes, edges } = storyGraph()
const node = (id) => nodes.find((entry) => entry.id === id)
const after = (from, kind) => edges.filter((edge) => edge.from === from && edge.kind === kind).map(({ to }) => to)

test('starter deliveries pay the driver and the crew separately, then the final mission opens the advertised board', () => {
  const mission = node('starter:delivery')
  const certification = node(after(mission.id, 'contributes')[0])
  const driver = { id: 0, deliveryXp: certification.xp.threshold - mission.xp.amount }
  const helper = { id: 1, grounded: true, x: jobBoard.x, z: jobBoard.z }
  const crate = { id: 0, kind: 'crate', onBed: true, holder: null }
  const state = { mission: 'delivery', crewCoins: 0, items: [crate], jobs: {}, farmWork: {}, ferryRepair: { haul: 0 } }
  const freight = createFreight({ profiles: () => [driver, helper], profile: () => driver }, state, () => 0)
  const orders = createOrders(state, {}, () => {}, freight.creditCrate)
  const board = () => freight.act('driver', { action: 'board', revision: 0 })
  freight.recordDrive(driver, state.items, qualifyingMetres)
  assert.match(board(), /certification/)
  orders.deliverCrate(crate, helper.id)
  assert.equal(driver.deliveryXp, certification.xp.threshold)
  assert.equal(helper.deliveryXp, undefined)
  assert.equal(board(), undefined)
  const fire = 'starter:' + state.mission
  assert.deepEqual(after(mission.id, 'unlocks'), [fire])
  assert.deepEqual(availableJobs(state, helper), [])
  orders.completeFire()
  const unlocked = after(fire, 'requires').filter((id) => node(id).kind === 'order')
  assert.deepEqual(availableJobs(state, helper).map((id) => 'order:' + id), unlocked)
  state.ferryRepair.haul++
  for (const id of Object.keys(jobs)) {
    const order = node('order:' + id)
    assert.equal(availableJobs(state, helper).includes(id), !order.xp)
    assert.equal(after(order.id, 'contributes').includes(certification.id), Boolean(order.xp))
  }
})

test('personal tractor qualification leaves the produce order locked until the crew delivers', () => {
  const first = node(after('tour:tractor', 'requires')[0])
  const certificate = node(after(first.id, 'contributes')[0])
  assert.ok(first.editable)
  assert.equal(first.source, node('tour:tractor').source)
  const driver = { id: 0, drivingXp: { farming: certificate.xp.threshold - first.xp.amount } }
  const state = {
    practice: { tractor: 0 },
    vehicles: { tractor: { ...first.places[0], speed: 0 } },
    practiceTours: { tractor: freshPracticeTour('tractor') },
    crewCoins: 0,
    farmWork: restoreFarmWork(),
  }
  createDrivingPractice(state, () => {}).tick({ tractor: driver })
  assert.deepEqual(state.practiceTours.tractor.qualified, [driver.id])
  assert.equal(state.farmWork.barrow, null)
  const member = { player: { ...produceCounter, id: 1, grounded: true, goods: { carrots: farmOrders.starter.quantity } } }
  const actions = () => farmInteractions(state.farmWork, member.player, false).map(({ action }) => action)
  assert.deepEqual(actions(), ['accept-produce'])
  const { interactions } = createFarmOrders(state, () => {}, () => 0)
  interactions['accept-produce'](member)
  const order = 'produce:' + state.farmWork.progress.stage
  interactions['deliver-produce'](member)
  assert.equal(state.crewCoins, node(order).coins)
  const qualified = 'produce:' + state.farmWork.progress.stage
  assert.deepEqual(after(order, 'unlocks'), [qualified])
  assert.ok(state.farmWork.barrow)
  assert.ok(actions().includes('accept-barrow-order'))
  interactions['accept-barrow-order'](member)
  assert.deepEqual(after(qualified, 'requires'), ['produce:' + state.farmWork.progress.stage])
})

test('each crew landing changes the rack loan along its unlock edge', () => {
  const progress = { qualified: false, surveyed: false }
  for (const result of ['qualified', 'surveyed']) {
    const outing = 'aviation:' + nextOuting(progress)
    progress[result] = true
    assert.deepEqual(after(outing, 'unlocks'), ['aviation:' + nextOuting(progress)])
  }
  assert.ok(node('aviation:' + nextOuting(progress)).repeat)
})
