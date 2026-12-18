import { test } from 'node:test'
import assert from 'node:assert/strict'
import { berths } from '../src/boat-loft.ts'
import { campBeds } from '../src/curiosity-sites.ts'
import { blankets } from '../src/sky-fold.ts'
import { crewLegClothing, cut, patternHip } from '../src/assets/geometry/crew-clothing.ts'
import { crewHeadFit } from '../src/assets/geometry/crew-face.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { fold } from '../src/assets/geometry/sky-fold.ts'
import { shin, thigh } from '../src/assets/crew-stride.ts'
import { fitSleeper, restFrame, restPlace } from '../src/rest.ts'

test('feet face away from the pillow and paired campers use distinct rolls', () => {
  for (const beds of [berths, campBeds, blankets]) {
    const players = beds.map((bed, id) => ({ id, connected: true, sleeping: true, ...(beds === berths ? bed : beds[0]) }))
    const [one, two] = players.map((player) => restPlace({ players }, player))
    assert.equal(one.heading, beds === berths ? Math.PI : Math.PI / 2)
    assert.deepEqual([one.x, one.z], [beds[0].x, beds[0].z])
    assert.deepEqual([two.x, two.z], [beds[1].x, beds[1].z])
    players[0].sleeping = false
    if (beds !== berths) assert.equal(restPlace({ players }, players[1]).z, beds[0].z)
  }
  assert.equal(restPlace({ players: [] }, { id: 0, x: 0, z: 0 }), undefined)
})

test('the clock changes in darkness, then the second blink only partially closes', () => {
  for (const reduced of [true, false]) {
    let last = restFrame(0, reduced)
    let dips = 0, opening = false
    for (let ms = 1; ms < 3000 && !last.done; ms++) {
      const frame = restFrame(ms, reduced)
      if (last.before && !frame.before) assert.equal(frame.closed, 1)
      if (!frame.before && frame.closed > last.closed && opening) {
        assert.ok(last.closed < 0.5)
        dips++
        opening = false
      }
      if (frame.closed < last.closed) opening = true
      assert.ok(frame.closed >= 0 && frame.closed <= 1)
      last = frame
    }
    assert.ok(last.done && last.closed < 0.001)
    assert.equal(dips, reduced ? 0 : 1)
  }
})

test('short and tall crew can rest between the print or headboard and the foot of the cot', () => {
  for (const beds of [berths, campBeds, blankets]) {
    const player = { ...beds[0], id: 0, sleeping: true, connected: true }
    const bed = restPlace({ players: [player] }, player)
    for (const height of Object.values(salon.stature)) {
      const pose = fitSleeper(bed, height)
      const foot = beds === berths ? bed.d / 2 : bed.w / 2
      const head = beds === blankets ? fold.screen.x - fold.bed.x : -foot
      const hip = beds === berths ? bed.z - pose.z : pose.x - bed.x
      const neck = hip - (crewHeadFit.position[1] - patternHip) * height
      assert.ok(neck - 0.35 > head, 'space for the head and hair')
      const ankle = hip + crewLegClothing.pivot.z + thigh * Math.cos(pose.lift) + shin * Math.cos(pose.knee - pose.lift)
      assert.ok(ankle + cut.ankle < foot, 'sole stays on the blanket')
      assert.ok(Math.abs(thigh * Math.sin(pose.lift) - shin * Math.sin(pose.knee - pose.lift)) < 0.001, 'ankle rests level with hip')
      assert.ok(Math.abs(pose.knee - pose.lift + pose.ankle) < 0.001, 'toes point up')
    }
  }
})
