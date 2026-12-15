import assert from 'node:assert/strict'
import test from 'node:test'
import { rollingSound } from '../src/audio/rolling-sound.ts'
import { countryBuffer } from '../src/audio/countryside-recipes.ts'
import { compactTractorSpec } from '../src/assets/geometry/compact-tractor.ts'
import { flatbedGroundDrive } from '../src/vehicles/flatbed.ts'
import { groundHeight } from '../src/terrain.ts'
import { roadSurfaceModel } from '../src/assets/geometry/route-profiles.ts'
import { tyreSurface, pairContact } from '../src/tyre-surface.ts'
import { starterRoads } from '../src/worlds/starter/layout/roads.ts'
import { sampleRoad } from '../src/road-shape.ts'
import { starterFords } from '../src/worlds/starter/layout/fords.ts'
import { distance } from '../src/world.ts'

test('only the wet strip splashes as tyres cross the graded west track', () => {
  const { at, road, lengthM } = starterFords[0]
  const points = sampleRoad(starterRoads.find((r) => r.id === road), 0.1).filter((p) => distance(p, at) < lengthM)
  const kinds = points.map((p) => tyreSurface(p, 0, 0).kind)
  assert.ok(kinds.includes('ford'))
  assert.deepEqual([...new Set(kinds)], ['track', 'ford'])
  assert.equal(kinds.at(-1), 'track')
  const roadHeight = groundHeight(points[0]) + roadSurfaceModel.lift
  assert.ok(tyreSurface(points[0], 0, 0).ground >= roadHeight)
  const roadPoint = { x: -40, z: -11 }
  assert.equal(tyreSurface(roadPoint, 0, 0).kind, 'road')
  assert.equal(tyreSurface(roadPoint, 1, 0).kind, 'sheet')
})

test('rolling clusters follow the road surface and quieten at rest', () => {
  const heard = []
  const roll = rollingSound({ state: () => 'running', play: (cue, opt) => heard.push([cue, opt]) })
  const at = { x: 8, y: 1.6, z: -3 }
  const go = (kind, speed = 9) => roll(kind, 'pickup', speed, at, 1 / 60)
  go('road')
  go('sheet', 0)
  assert.equal(heard.length, 0)
  go('track')
  go('ford')
  assert.equal(heard.length, 2, 'wet edge can interrupt a dry crunch')
  for (let i = 0; i < 60; i++) go('ford')
  assert.ok(heard.length > 2 && heard.length <= 6)
  for (let i = 0; i < 60; i++) go('road')
  go('sheet')
  assert.deepEqual([...new Set(heard.map(([cue]) => cue.job.traits.name))], ['scrunch', 'bow', 'wash'])
  for (const [cue, opt] of heard) {
    assert.equal(opt.position, at)
    const audio = countryBuffer(cue.job.traits.name, cue.job.seed)
    assert.ok(audio.every((v) => Number.isFinite(v) && Math.abs(v) <= 1))
    assert.ok(audio.some((v) => Math.abs(v) > 0.1))
  }
})

test('the first axle in water splashes while the other is still dry, including under braking', () => {
  const frontPoint = { x: -428.162, z: 234.19 }
  const wheels = flatbedGroundDrive.wheels
  const truck = {
    heading: -Math.PI / 2,
    pitch: 0,
    roll: 0,
    speed: 6,
    y: 1,
    braking: false,
    x: frontPoint.x + wheels.axles[1],
    z: frontPoint.z - wheels.halfTrack,
  }
  assert.equal(tyreSurface({ x: truck.x - wheels.axles[0], z: frontPoint.z }, 0, 0).kind, 'track')
  const sampled = pairContact('flatbed', truck, 1, 0, 0)
  assert.equal(sampled.kind, 'ford')
  assert.equal(sampled.point.x, frontPoint.x)
  assert.deepEqual(pairContact('flatbed', { ...truck, braking: true }, 1, 0, 0), sampled)
  truck.x = frontPoint.x + wheels.axles[0]
  assert.equal(pairContact('flatbed', truck, 1, 0, 0).kind, 'ford')
  assert.equal(pairContact('flatbed', { ...truck, braking: true }, 1, 0, 0).kind, 'ford')
  const tractor = { ...truck, x: -40, z: -11, heading: 0, speed: -2 }
  assert.equal(pairContact('tractor', tractor, -1, 0, 0).point.x, tractor.x - compactTractorSpec.frontTire.halfTrack)
})
