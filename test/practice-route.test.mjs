import assert from 'node:assert/strict'
import test from 'node:test'
import { learnerVehicles, practiceStopRadiusM } from '../src/learner-vehicles.ts'
import { practiceRouteView } from '../src/practice-route.ts'
import { distance } from '../src/world.ts'

for (const { park, stops, name } of Object.values(learnerVehicles)) {
  test(`${name} reaches every ring along connected samples`, () => {
    let pose = park
    for (const stop of stops) {
      const { road } = practiceRouteView(pose, stop)
      assert.ok(distance(road[0], pose) <= practiceStopRadiusM)
      assert.ok(distance(road.at(-1), stop) <= practiceStopRadiusM, stop.name)
      for (let i = 1; i < road.length; i++) {
        assert.ok(distance(road[i - 1], road[i]) < practiceStopRadiusM)
        assert.ok(road[i].metres <= road[i - 1].metres)
      }
      pose = { ...stop, heading: 0 }
      assert.equal(practiceRouteView(pose, stop).cue, 'Stop in the ring')
    }
  })
}

test('the descent follows the spur, fire road and trailhead even after a wrong turn', () => {
  const { stops } = learnerVehicles.pickup
  const [, , , trailhead, culvert, turnoff, creek, , , , summit, base] = stops
  const from = (point) => practiceRouteView({ ...point, heading: 0 }, base).road
  for (const start of [summit, creek]) {
    const road = from(start)
    assert.equal(from(start), road)
    let last = -1
    for (const via of [turnoff, culvert, trailhead]) {
      const at = road.findIndex((point) => distance(point, via) < 2)
      assert.ok(at > last, via.name)
      last = at
    }
  }
})

test('a reversed heading gives a turn-around cue on the same road', () => {
  const { stops } = learnerVehicles.pickup
  const [, , , , culvert, turnoff] = stops
  const pose = { ...culvert, heading: 0 }
  const { road } = practiceRouteView(pose, turnoff)
  pose.heading = Math.atan2(pose.x - road[7].x, pose.z - road[7].z)
  assert.match(practiceRouteView(pose, turnoff).cue, /Turn around/)
  pose.heading += Math.PI
  assert.doesNotMatch(practiceRouteView(pose, turnoff).cue, /Turn around/)
})
