import { test } from 'node:test'
import assert from 'node:assert/strict'
import { berths } from '../src/boat-loft.ts'
import { campBeds } from '../src/curiosity-sites.ts'
import { blankets } from '../src/sky-fold.ts'
import { crewLegClothing, cut, patternHip } from '../src/assets/geometry/crew-clothing.ts'
import { crewHeadFit } from '../src/assets/geometry/crew-face.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { campArt } from '../src/assets/geometry/bivouac.ts'
import { fold, foldArt } from '../src/assets/geometry/sky-fold.ts'
import { shin, soles, thigh } from '../src/assets/crew-stride.ts'
import { platforms } from '../src/assets/geometry/curiosity.ts'
import { bindRestInput } from '../src/rest-input.ts'
import { blanketView, fitSleeper, restFrame, restPlace, settlingCrew } from '../src/rest.ts'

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
      const ankleY = pose.hip + thigh * Math.sin(pose.lift) - shin * Math.sin(pose.knee - pose.lift)
      if (beds === blankets) {
        const [quiltEnd] = foldArt.cover.duvet.at(-1)
        assert.ok(ankle + cut.ankle < quiltEnd, 'boot stays on top of the duvet')
        assert.ok(Math.abs(ankleY - soles.boot.heel - fold.cushion.top) < 0.001)
      }
      if (beds === campBeds) {
        assert.ok(Math.abs(ankleY - soles.boot.heel - bed.h - 2 * campArt.roll) < 0.001, 'heels rest on the raised roll')
        assert.ok(Math.abs(ankle + cut.ankle / 2 - campArt.head) < 0.001)
      }
      assert.ok(Math.abs(pose.knee - pose.lift + pose.ankle) < 0.001, 'toes point up')
    }
  }
})

test('the first camper keeps their chosen blanket when both use the same side', () => {
  for (const beds of [blankets, campBeds]) {
    for (const first of [0, 1]) {
      for (const side of [0, 1]) {
        const players = [0, 1].map((id) => ({ id, ...beds[side], connected: true, sleeping: id === first }))
        const joined = settlingCrew({ players })
        assert.equal(restPlace(joined, joined.players[first]).z, beds[side].z)
        assert.equal(restPlace(joined, joined.players[1 - first]).z, beds[1 - side].z)
        assert.equal(players[1 - first].sleeping, false)
        assert.equal(players[1 - first].z, beds[side].z)
      }
    }
  }
})

test('the resting camera looks across each roll from below the roof and leaves the loft alone', () => {
  for (const beds of [campBeds, blankets, berths]) {
    for (const [id, at] of beds.entries()) {
      const player = { ...at, id, connected: true, sleeping: true }
      const bed = restPlace({ players: [player] }, player)
      const view = blanketView(bed, 1.6)
      if (beds === berths) assert.equal(view, undefined)
      else {
        const roof = beds === campBeds ? platforms.camp.eaves : fold.brow.bottom - fold.deck.top
        assert.ok(view.y < roof && view.y > view.targetY)
        assert.ok(view.z > beds[0].z && view.z < beds[1].z)
        assert.ok(Math.abs(view.x - at.x) < at.w / 2)
        assert.ok(view.targetY > bed.top)
      }
    }
  }
})

test('a single E or primary press dismisses the blink without acting twice', () => {
  const host = new globalThis.EventTarget()
  let sleeping = true, presses = 0
  bindRestInput(host, () => {
    const active = sleeping
    sleeping = false
    return active
  })
  const press = (type, options = {}) => host.dispatchEvent(Object.assign(new globalThis.Event(type, { cancelable: true }), options))
  host.addEventListener('keydown', () => presses++)
  assert.equal(press('keydown', { code: 'KeyE' }), false)
  assert.equal(presses, 0)
  assert.equal(press('keydown', { code: 'KeyE' }), true)
  assert.equal(presses, 1)
  sleeping = true
  assert.equal(press('keydown', { code: 'KeyE', metaKey: true }), true)
  assert.ok(sleeping)
  assert.equal(press('pointerdown'), false)
  sleeping = true
  assert.equal(press('keydown', { code: 'KeyW' }), true)
  assert.ok(!sleeping)
})

test('waking with a dialog or editor focused keeps the first character and click', () => {
  for (const selector of ['dialog[open]', 'input', 'textarea', 'select', 'contenteditable']) {
    const host = new globalThis.EventTarget()
    host.isContentEditable = selector === 'contenteditable'
    host.closest = (selectors) => selectors.split(', ').includes(selector) ? host : null
    let sleeping = false
    bindRestInput(host, () => {
      const active = sleeping
      sleeping = false
      return active
    })
    for (const [type, code] of [['keydown', 'KeyE'], ['keydown', 'Space'], ['pointerdown'], ['mousedown']]) {
      sleeping = true
      let delivered = false
      host.addEventListener(type, () => {
        delivered = true
      }, { once: true })
      const event = Object.assign(new globalThis.Event(type, { cancelable: true }), { code })
      assert.ok(host.dispatchEvent(event))
      assert.ok(delivered && !sleeping)
    }
  }
})

test('the reclining torso and head follow the quilt and pillow across heights and builds', () => {
  for (const beds of [blankets, campBeds]) {
    const player = { ...beds[0], id: 0, sleeping: true, connected: true }
    const bed = restPlace({ players: [player] }, player)
    for (const height of Object.values(salon.stature)) {
      for (const chest of Object.values(salon.chest)) {
        const depth = cut.depth * chest
        const pose = fitSleeper(bed, height, depth)
        const neck = (crewHeadFit.position[1] - patternHip) * height
        const head = pose.hip + (neck + 0.127) * Math.sin(pose.tilt) + depth * crewHeadFit.position[2] * Math.cos(pose.tilt)
        const pillow = beds === blankets ? 0.49 : bed.h + campArt.pillow[1]
        assert.ok(Math.abs(head - 0.116 - pillow) < 0.01)
        const back = pose.hip + (0.777 - patternHip) * height * Math.sin(pose.tilt) - depth * 0.196 * Math.cos(pose.tilt)
        assert.ok(Math.abs(back - bed.top) < 0.02)
      }
    }
  }
})
