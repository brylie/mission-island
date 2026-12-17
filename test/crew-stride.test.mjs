import test from 'node:test'
import assert from 'node:assert/strict'
import { stridePose, footPlant, soleSpacing, soles, thigh, shin } from '../src/assets/crew-stride.ts'
import { crewHipHeight, crewLegClothing } from '../src/assets/geometry/crew-clothing.ts'
import { deckTop } from '../src/ferry-repair.ts'
import { routeContactHeight } from '../src/route-contact.ts'
import { walkingStride, crewSwing, strideCycleMetres } from '../src/island-render-pose.ts'
import { countFootfalls } from '../src/audio/gait.ts'
import { shoesAt, attentionTo } from '../src/crew-floor.ts'

const tau = Math.PI * 2
const n = 400
const slope = (grade) => (side, z) => grade * z
const offset = crewLegClothing.pivot.z
function shoe(pose, i, toe, sole = soles.boot) {
  const { hip, knee, ankle } = pose.feet[i]
  const pitch = hip + knee + ankle
  return {
    z: offset - Math.sin(hip) * thigh - Math.sin(hip + knee) * shin - sole.height * Math.sin(pitch) + toe * Math.cos(pitch),
    y: crewHipHeight + pose.bob - Math.cos(hip) * thigh - Math.cos(hip + knee) * shin - sole.height * Math.cos(pitch) - toe * Math.sin(pitch),
  }
}

test('the heel, whole sole and toe take turns supporting the body without sliding on inclines', () => {
  for (const pace of [0, 0.3, 1.3, 2.65, 4, 8, 11, 12.4]) for (const grade of [0, 0.16, -0.21]) {
    const stride = crewSwing(pace), span = strideCycleMetres(stride)
    const floor = slope(grade)
    const last = [null, null]
    let strikes = 0
    for (let k = 0; k <= n; k++) {
      const cycle = k / n
      const pose = stridePose(cycle, stride, span, floor)
      for (let i = 0; i < 2; i++) {
        const { contact, knee } = pose.feet[i]
        assert.ok(knee >= 0 && knee < tau / 3)
        if (!contact) {
          last[i] = null
          continue
        }
        const heel = shoe(pose, i, -soles.boot.heel)
        const toe = shoe(pose, i, soles.boot.toe)
        const back = heel.y - floor(0, heel.z), front = toe.y - floor(0, toe.z)
        assert.ok(Math.abs(Math.min(back, front)) < 0.00001)
        // Recover the same world print from whichever end carries the load.
        const unit = 1 / Math.hypot(1, grade)
        const center = front < back ? toe.z - soles.boot.toe * unit : heel.z + soles.boot.heel * unit
        const at = center + cycle * (pace ? span : 0)
        if (last[i] !== null) assert.ok(Math.abs(at - last[i]) < 0.00001)
        else if (k) {
          assert.equal(countFootfalls((k - 1) / n, cycle), 1)
          strikes++
        }
        last[i] = at
      }
    }
    assert.equal(strikes, 2)
  }
})

test('balance under a load is lower, both boots still touch, and a stopped step settles', () => {
  for (const phase of [0, 0.093, 0.37, 0.63, 0.95]) {
    const rest = stridePose(phase, 0, strideCycleMetres(0))
    const pull = stridePose(phase, 0, strideCycleMetres(0), undefined, 0.079)
    assert.ok(rest.bob - pull.bob > 0.07)
    for (const i of [0, 1]) {
      assert.ok(Math.abs(shoe(pull, i, 0).y) < 0.00001)
      assert.equal(pull.feet[i].z + 0, 0)
    }
  }
})

test('the heel arrives first, releases over the toe and follows the folding shin before landing', () => {
  const pitch = ({ hip, knee, ankle }) => hip + knee + ankle
  function trail(pace) {
    const stride = crewSwing(pace), span = strideCycleMetres(stride)
    const foot = (phase) => stridePose(phase, stride, span).feet[0]
    assert.ok(pitch(foot(0)) < 0 && pitch(foot(0.94)) < 0)
    const push = foot(0.095)
    assert.ok(push.contact && pitch(push) > 0)
    for (const phase of [0.35, 0.4, 0.45, 0.5]) {
      const lifted = foot(phase)
      assert.ok(!lifted.contact && lifted.knee > 1)
      assert.ok(pitch(lifted) > 0.8 && Math.abs(lifted.ankle) < 0.1)
    }
    return shoe(stridePose(0.4, stride, span), 0, -soles.boot.heel).y
  }
  assert.ok(trail(12.4) > trail(8) + 0.07)
})

test('creeping, loaded and sprinting feet clear the rounded rim, then settle even on a grade', () => {
  for (const sole of Object.values(soles)) for (const grade of [0, -0.21, 0.16]) {
    const floor = slope(grade)
    for (const pace of [0, 0.3, 1.3, 4, 6.5, 8, 12.4]) {
      const stride = crewSwing(pace), span = strideCycleMetres(stride)
      let last
      for (let k = 0; k <= n; k++) {
        const pose = stridePose(k / n, stride, span, floor, pace === 6.5 ? 0.078 : 0, sole)
        const foot = pose.feet[0]
        if (last) {
          assert.ok(Math.abs(last.knee - foot.knee) < 0.06)
          assert.ok(Math.abs(last.ankle - foot.ankle) < 0.05)
        }
        if (!pace) assert.ok(Math.abs(foot.hip + foot.knee + foot.ankle + Math.atan(grade)) < 1e-6)
        for (const rim of [sole, sole.rim]) for (const end of [-rim.heel, rim.toe]) {
          const point = shoe(pose, 0, end, rim)
          assert.ok(point.y >= floor(0, point.z) - 1e-6)
        }
        last = foot
      }
    }
  }
})

test('a crewmate gets a glance on either side, but cannot pull a neck around behind', () => {
  const root = { position: { x: 8, z: 2 }, rotation: { y: Math.PI / 2 } }
  assert.ok(attentionTo(root, { x: 9, z: 1 }) > 0)
  assert.ok(attentionTo(root, { x: 9, z: 3 }) < 0)
  assert.equal(attentionTo(root, { x: 6, z: 2 }), 0)
  assert.equal(attentionTo(root, { x: 32, z: 13 }), 0)
  assert.equal(attentionTo(root, undefined), 0)
})

test('the first print on each side stays with the rendered sole between frames', () => {
  for (const speed of [0.8, 2.5, 6, 9.5]) {
    const stride = crewSwing(speed)
    const span = strideCycleMetres(stride)
    for (const cycle of [0.51, 1.03, 1.545, 2.01]) {
      const print = footPlant(cycle, stride, span)
      const feet = stridePose(cycle, stride, span)
      const i = Math.floor(cycle * 2) % 2
      assert.ok(feet.feet[i].contact)
      assert.equal(print.side, i ? soleSpacing : -soleSpacing)
      assert.ok(Math.abs(shoe(feet, i, -soles.boot.heel).z + soles.boot.heel - print.along) < 1e-6)
    }
  }
})

test('raised support comes from the restored ferry or the lid underfoot', () => {
  function feet(x, z, y, ferryOpen) {
    return shoesAt({ position: { x, y: y + 0.05, z }, rotation: { y: 0 }, scaling: { x: 1, y: 1, z: 1 } }, { y, ferryOpen })
  }
  for (const x of [-32.02, -30, -27.98]) {
    const z = -46.1
    const top = deckTop({ x, z })
    assert.ok(Number.isFinite(top))
    const deck = feet(x, z, top, true)
    assert.ok(Math.abs(deck.bias + 0.05) < 1e-8)
    for (const side of [-0.12, 0.12]) for (const end of [-0.165, 0.218]) {
      assert.ok(Math.abs(deck.floor(side, end)) < 0.005)
    }
    const seabed = routeContactHeight({ x, z })
    assert.ok(Math.abs(feet(x, z, seabed, false).bias + 0.05) < 1e-8)
  }
  const crate = feet(3, 5, routeContactHeight({ x: 3, z: 5 }) + 0.89, false)
  assert.ok(Math.abs(crate.bias + 0.05) < 1e-8)
  assert.equal(crate.floor(-0.15, 0.19), 0)
})

test('steady travel sampled on alternate frames smooths the swing without inventing steps', () => {
  const walk = walkingStride()
  let previous = 0
  for (let frame = 0; frame < 100; frame++) {
    const step = (frame % 2 ? 11 : 5) / 60
    const { stride, cycles } = walk(step, 1 / 60, false)
    if (frame > 30) {
      assert.ok(Math.abs(stride - previous) < 0.05)
      assert.ok(Math.abs(stride - crewSwing(8)) < 0.03)
    }
    assert.ok(Math.abs(step - cycles * strideCycleMetres(stride)) < 1e-8)
    previous = stride
  }
  assert.deepEqual(walk(0, 1 / 60, false), { cycles: 0, stride: 0 })
  assert.equal(walk(0.1, 0.1, true).stride, 1)
})
