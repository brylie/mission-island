import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { holdCup, holdTray, sipPoint, swivelElbow, trayPoint } from '../src/assets/crew-reach.ts'
import { balance } from '../src/assets/geometry/crew-balance.ts'
import { rise } from '../src/assets/geometry/crew-clothing.ts'
import { cupGrip, trayGrip } from '../src/assets/geometry/crew-equipment.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { teaService } from '../src/assets/geometry/tea-room.ts'
import { applyHold, crewTorso, palmOf, worldOf } from './support/crew-arm.mjs'
import { checkCupHold, checkTrayHold, skin } from './support/held-props.mjs'

function* figures(crew) {
  for (const build of Object.keys(salon.build)) {
    for (const [height, stature] of Object.entries(salon.stature)) {
      crew.fit(build, stature)
      yield { stature, who: `${build} ${height}` }
    }
  }
}

test('both hands hold the ends of the tea tray, fingers below and thumb along the rail', (t) => {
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
  const { w, board, back } = teaService.tray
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
      const held = skins[i](crew.hands[i], tray)
      checkTrayHold(held, who)
      const palmInside = { ...held, all: [...held.all, new Vector3(sign * 0.24, -0.001, -back)] }
      assert.throws(() => checkTrayHold(palmInside, who), /into the board/, `a palm inside the board is noticed, ${who}`)
    }
  }
})

test('the thumb and two fingers close on the raised cup with the elbow clear of the ribs', (t) => {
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
  const { rim, height } = teaService.cup
  const gripped = skin(1, cupGrip)
  cup.rotation.x = teaService.sip.tilt
  for (const { stature, who } of figures(crew)) {
    crew.body.rotation.x = balance.bench.lean
    cup.position.copyFrom(sipPoint(stature))
    const middle = Vector3.TransformCoordinates(new Vector3(0, rim + height / 2, 0), worldOf(cup))
    applyHold(crew, 1, holdCup(arm, middle, 1, stature))
    swivelElbow(arm, middle, cupGrip.swivel)
    const elbow = Vector3.TransformCoordinates(hand.getPivotPoint(), worldOf(hand))
    assert.ok(Math.hypot(elbow.x / 0.21, elbow.z / 0.2) > 1.2 && elbow.y < middle.y - 0.1, `the elbow hangs at ${elbow}, ${who}`)
    assert.ok(arm.position.length() < 1e-6, `the shoulder stays in its socket, ${who}`)
    checkCupHold(gripped(hand, cup), who)
  }
})
