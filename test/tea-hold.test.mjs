import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { handSurface } from '../src/assets/crew-hand.ts'
import { holdCup, holdTray, sipPoint, swivelElbow, trayPoint } from '../src/assets/crew-reach.ts'
import { balance } from '../src/assets/geometry/crew-balance.ts'
import { rise } from '../src/assets/geometry/crew-clothing.ts'
import { craft } from '../src/assets/geometry/crew-craft.ts'
import { cupGrip, trayGrip } from '../src/assets/geometry/crew-equipment.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { teaService } from '../src/assets/geometry/tea-room.ts'
import { applyHold, crewTorso, palmOf, worldOf } from './support/crew-arm.mjs'

// The skin of a posed hand, as points beside the prop. The surface lists the palm first, then
// four fingers from little to index, then the thumb.
function skin(side, { curl, spread, turn, bend }) {
  const { vertices, pose } = handSurface(side)
  pose(curl, spread, 0, turn, bend)
  const { sections, pad, thumb, fingers } = craft.palm
  const digits = [...fingers.map(() => pad.length), thumb.length].map((rings) => rings * sections + 1)
  const points = Array.from({ length: vertices.length / 3 }, (_, i) => new Vector3(...vertices.slice(i * 3, i * 3 + 3)))
  let from = points.length - digits.reduce((sum, count) => sum + count, 0)
  const parts = digits.map((count) => points.slice(from, from += count))
  return (hand, prop) => {
    const move = Matrix.Invert(worldOf(prop))
    const at = (list) => list.map((point) => Vector3.TransformCoordinates(Vector3.TransformCoordinates(point, worldOf(hand)), move))
    return { all: at(points), fingers: parts.slice(0, -1).map(at), thumb: at(parts.at(-1)) }
  }
}

function* figures(crew) {
  for (const build of Object.keys(salon.build)) {
    for (const [height, stature] of Object.entries(salon.stature)) {
      crew.fit(build, stature)
      yield { stature, who: `${build} ${height}` }
    }
  }
}

test('both hands hold the ends of the tea tray, fingers below and thumb over the rim', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Guest', scene)
  root.position.set(3, 0.2, -5)
  root.rotation.y = 0.8
  const crew = crewTorso(scene, root)
  const tray = new TransformNode('Tray', scene)
  tray.parent = root
  const { w, d, lip, board, back } = teaService.tray
  const end = (w + board) / 2, under = -board / 2
  const skins = [skin(-1, trayGrip), skin(1, trayGrip)]
  for (const { stature, who } of figures(crew)) {
    tray.position.copyFrom(trayPoint(stature))
    for (const step of [0, 0.03]) for (const [i, sign] of [-1, 1].entries()) {
      crew.body.position.y = rise - step
      applyHold(crew, sign, holdTray(crew.arms[i], root, sign, stature))
      const mark = Vector3.TransformCoordinates(palmOf(crew, sign, trayGrip), Matrix.Invert(worldOf(tray)))
      const miss = Vector3.Distance(mark, new Vector3(sign * end, under, -back))
      assert.ok(miss < 0.001, `the hand misses the rim by ${miss} m, ${who}`)
      assert.ok(crew.arms[i].position.length() < 1e-6, `the shoulder stays in its socket, ${who}`)
      const { all, fingers, thumb } = skins[i](crew.hands[i], tray)
      const index = fingers.at(-1).filter(({ x, z }) => Math.abs(x) < end - 0.02 && Math.abs(z) < d / 2)
      const gap = under - Math.max(...index.map(({ y }) => y))
      assert.ok(index.length && Math.abs(gap) < 0.008, `the index finger is ${gap} m below the board, ${who}`)
      for (const finger of fingers) assert.ok(finger.every(({ x, y }) => Math.abs(x) > end || y < 0), `no finger comes through the board, ${who}`)
      assert.ok(thumb.some(({ x, y }) => Math.abs(x) < end && y > lip - 0.006), `the thumb reaches over the rim, ${who}`)
      const depth = Math.max(...all.map(({ x, y, z }) => Math.min(end - Math.abs(x), board / 2 - Math.abs(y), d / 2 - Math.abs(z))))
      assert.ok(depth < 0.01, `the hand sinks ${depth} m into the board, ${who}`)
    }
  }
})

test('one hand closes round the raised cup with the elbow clear of the ribs', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Guest', scene)
  const crew = crewTorso(scene, root)
  const [, arm] = crew.arms, [, hand] = crew.hands
  const cup = new TransformNode('Cup', scene)
  cup.parent = root
  cup.rotation.x = teaService.sip.tilt
  const { rim, height, foot, top } = teaService.cup
  const gripped = skin(1, cupGrip)
  for (const { stature, who } of figures(crew)) {
    crew.body.rotation.x = balance.bench.lean
    cup.position.copyFrom(sipPoint(stature))
    const middle = Vector3.TransformCoordinates(new Vector3(0, rim + height / 2, 0), worldOf(cup))
    applyHold(crew, 1, holdCup(arm, middle, 1, stature))
    swivelElbow(arm, middle, cupGrip.swivel)
    const elbow = Vector3.TransformCoordinates(hand.getPivotPoint(), worldOf(hand))
    assert.ok(Math.hypot(elbow.x / 0.21, elbow.z / 0.2) > 1.2 && elbow.y < middle.y - 0.1, `the elbow hangs at ${elbow}, ${who}`)
    assert.ok(arm.position.length() < 1e-6, `the shoulder stays in its socket, ${who}`)
    const { all, fingers, thumb } = gripped(hand, cup)
    const off = ({ x, y, z }) => Math.hypot(x, z) - (foot + (top - foot) * (y - rim) / height)
    const beside = ({ y }) => y > rim && y < rim + height
    const nearest = (points) => points.filter(beside).reduce((best, point) => off(point) < off(best) ? point : best)
    const contact = [nearest(thumb), ...fingers.slice(2).map(nearest)]
    for (const point of contact) assert.ok(off(point) < 0.012, `a digit is ${off(point)} m off the cup, ${who}`)
    const [, , index] = contact
    const apart = Math.acos((contact[0].x * index.x + contact[0].z * index.z) / Math.hypot(contact[0].x, contact[0].z) / Math.hypot(index.x, index.z))
    assert.ok(apart > 0.6, `the thumb and fingers are only ${apart} rad apart, ${who}`)
    const depth = Math.max(...all.filter(beside).map((point) => -off(point)))
    assert.ok(depth < 0.012, `the hand sinks ${depth} m into the cup, ${who}`)
  }
})
