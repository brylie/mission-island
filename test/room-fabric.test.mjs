import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers'
import { PointLight } from '@babylonjs/core/Lights/pointLight.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { cupBand, cupHandle, cupWall, teaLevel, turned } from '../src/assets/cup-shape.ts'
import { underSupperLamp } from '../src/lamp-roofs.ts'
import { millShelter } from '../src/mill-hall.ts'
import { loftDeck } from '../src/boat-loft.ts'
import { crewLamp, lampGuests } from '../src/assets/room-lamp.ts'
import { joinery, starterHouseModel } from '../src/assets/geometry/starter-house.ts'
import { teaRoomKits, teaService } from '../src/assets/geometry/tea-room.ts'
import { openings, sashHeight, streetLight } from '../src/assets/window-seats.ts'
import { roofCut } from '../src/roof-cut.ts'
import { createCargoPhysics } from '../src/simulation/cargo.ts'
import { groundHeight } from '../src/terrain.ts'
import { cargoWalls, roomFor } from '../src/walk-in-rooms.ts'
import { buildings, truckStart } from '../src/world.ts'
import { player, setup } from './support/game-harness.mjs'

const room = roomFor('tea')
const local = (x, z) => room.place({ x, z })

for (const [name, south] of [['', 47.9], [', even when only the upper crate meets the wall', 46.9]]) test(`an older stack of crates moves clear of the school together${name}`, (t) => {
  const h = setup(t, { players: [player(0)] })
  h.advance()
  const old = h.game.snapshotForSave()
  delete old.broadStreet
  const crates = old.world.items.filter(({ kind }) => kind === 'crate').slice(0, 2)
  const floor = groundHeight({ x: 19.5, z: south })
  for (const [i, crate] of crates.entries()) {
    Object.assign(crate, { x: 19.5, z: south + i * 0.35, y: floor + 0.445 + i * 0.89, holder: null, delivered: false, stowed: undefined, onBed: false, rotation: null, heading: 0 })
  }
  const school = buildings.find(({ frontage }) => frontage === 'school')
  const moved = prepareJuniperSave(old).world.items.filter(({ id, kind }) => kind === 'crate' && crates.some((crate) => crate.id === id))
  assert.equal(moved.length, 2)
  for (const { x, z } of moved) {
    assert.ok(Math.abs(x - school.x) > school.w / 2 + 0.445 || Math.abs(z - school.z) > school.d / 2 + 0.445, `${x}, ${z}`)
  }
  assert.ok(Math.abs(moved[1].z - moved[0].z - 0.35) < 1e-6, 'still one stack')
})

test('a thrown crate meets the wall above a doorway and still fits through the door', () => {
  const { building, plan } = room
  const opening = plan.openings.find(({ sill }) => sill === 0)
  const thrown = (height) => {
    const physics = createCargoPhysics()
    let truck = physics.parkTruck(truckStart)
    const start = local(opening.x, -building.d / 2 - 1.2)
    const inward = local(opening.x, 0)
    const item = { kind: 'crate', id: 0, holder: null, delivered: false, heading: Math.atan2(inward.x - start.x, inward.z - start.z), x: 0, y: 0, z: 0 }
    physics.launch(item, start, groundHeight(start) + height, 0.6)
    let deepest = -Infinity
    for (let i = 0; i < 24; i++) {
      truck = physics.step([item], truck, { x: 0, z: 0 }, 1 / 60)
      deepest = Math.max(deepest, (item.z - start.z) * Math.sign(inward.z - start.z))
    }
    return deepest
  }
  assert.ok(thrown(2.7) < 1.2, `stopped at the lintel, went ${thrown(2.7)}`)
  assert.ok(thrown(0.7) > 1.4, `through the doorway, went ${thrown(0.7)}`)
  assert.ok(cargoWalls.every(({ from, to }) => to > from))
})

test('the cup stands on the tabletop and its tea shows at every sip', () => {
  const { cup, sips } = teaService
  const top = Math.max(...teaRoomKits.table.turned.filter(([, , width]) => width > 0.5).map(([, [, y], , , height]) => y + height / 2))
  assert.ok(Math.abs(cup.table - top) < 1e-9)
  const rim = Math.max(...cupWall.map(([, y]) => y))
  const bowl = cupWall.at(-1)[1]
  for (let left = sips; left > 0; left--) {
    const { y, radius } = teaLevel(left)
    assert.ok(y < rim && y - cup.bore > bowl && radius > 0 && radius < cup.top)
  }
  // The foam and the pinch on top of a full latte stay below the rim and off the wall.
  const { latte } = teaService
  assert.ok(teaLevel(sips).y + latte.thick * 2 < rim)
  assert.ok(latte.foam < 1 && latte.dust + latte.aside < latte.foam)
  // Only the floor and the foot close the middle. Nothing covers the opening.
  assert.ok(cupBand.every(([radius]) => radius > teaLevel(sips).radius))
  assert.ok(cupWall.filter(([radius]) => radius === 0).every(([, y]) => y <= bowl))
  // Both arms of the handle start inside the wall and end at the grip.
  const [upper, lower, grip] = cupHandle
  for (const arm of [upper, lower]) {
    const start = arm.x - arm.w / 2, outside = cup.foot + (cup.top - cup.foot) * (arm.y - cup.rim) / cup.height
    assert.ok(start < outside && start > outside - cup.rim / 2)
    assert.ok(Math.abs(arm.x + arm.w / 2 - grip.x) < 1e-9 && Math.abs(arm.y - grip.y) < grip.h / 2)
  }
  const { positions, indices } = turned(cupWall, cup.sides)
  assert.ok(Math.max(...indices) < positions.length / 3 && positions.every(Number.isFinite))
})

test('evening light leaves the upstairs windows, and dormers stand out of deeper roofs', () => {
  assert.equal(streetLight(room.building).y, sashHeight(room.building))
  assert.equal(openings(room.building, false)[0].y, streetLight(room.building).y)
  const { dormer } = joinery
  // How far the middle of the pane stands above the slope behind it.
  const clear = (home) => {
    const { rise, eave, bias, lift } = roofCut(home)
    const front = -home.d / 2 - eave
    return dormer.y + lift - rise * (-dormer.face - front) / (bias - front)
  }
  for (const home of buildings.filter(({ frontage }) => ['weaver', 'bram', 'mara', 'wren', 'ines'].includes(frontage))) {
    const shallow = clear({ ...home, d: starterHouseModel.roof.pitchDepth })
    assert.ok(clear(home) >= shallow - 0.12, `${home.frontage} ${clear(home).toFixed(2)} against ${shallow.toFixed(2)}`)
  }
})

test('after dark a room lights whoever walks in, although a street lamp got there first', () => {
  const scene = new Scene(new NullEngine())
  const add = (name) => new PointLight(name, Vector3.Zero(), scene)
  for (const name of ['sun', 'sky', 'moon']) add(name)
  const street = add('street'), lamp = add('room')
  lamp.includedOnlyMeshes = [new Mesh('table', scene)]
  const crewmate = new TransformNode('crewmate', scene)
  const shirt = new Mesh('shirt', scene)
  shirt.parent = crewmate
  // A cup on a table no longer hangs from its owner, and is still lit with them.
  const cup = new Mesh('cup', scene)
  const share = crewLamp(lamp, ({ x }) => x > 0), guests = [{ root: crewmate, meshes: [shirt, cup] }]
  const seen = () => shirt.lightSources.slice(0, 4)
  share(true, guests)
  assert.ok(seen().includes(street) && !shirt.lightSources.includes(lamp))
  crewmate.position.x = 1
  share(true, guests)
  assert.ok(seen().includes(lamp) && cup.lightSources.includes(lamp) && !seen().includes(street))
  crewmate.position.x = -1
  share(true, guests)
  assert.ok(seen().includes(street) && !shirt.lightSources.includes(lamp))
  scene.getEngine().dispose()
})

test('the supper lamp leaves people outside the mill and the loft to their own lights', () => {
  const mill = { ...millShelter, y: groundHeight(millShelter) }, deck = { ...loftDeck, y: groundHeight(loftDeck) }
  assert.ok(underSupperLamp(mill) && underSupperLamp(deck))
  for (const floor of [mill, deck]) assert.ok(!underSupperLamp({ ...floor, y: floor.y + 6 }), 'a pilot above the roof')
  // At the cottages near the loft, and on the long walk up to the mill.
  for (const at of [{ x: -55, z: -4 }, { x: loftDeck.x, z: loftDeck.z - loftDeck.d }, { x: millShelter.x + 150, z: millShelter.z }]) assert.ok(!underSupperLamp({ ...at, y: groundHeight(at) }))
})

test('clothes put on later join their owner under the lamp, and the cup stays with them', async () => {
  const scene = new Scene(new NullEngine())
  const lamp = new PointLight('room', Vector3.Zero(), scene)
  lamp.includedOnlyMeshes = [new Mesh('table', scene)]
  const root = new TransformNode('crewmate', scene)
  const dress = (name) => {
    const mesh = new Mesh(name, scene)
    mesh.parent = root
    return mesh
  }
  const cup = dress('cup'), shirt = dress('shirt')
  const guests = lampGuests(scene, [{ root }]), share = crewLamp(lamp, () => true)
  cup.parent = null
  share(true, guests)
  shirt.dispose()
  const oilskin = dress('oilskin')
  // Babylon announces a new mesh a moment later.
  await new Promise((resolve) => {
    setTimeout(resolve, 20)
  })
  share(true, guests)
  assert.deepEqual(lamp.includedOnlyMeshes.map(({ name }) => name), ['table', 'cup', 'oilskin'])
  assert.ok(oilskin.lightSources.includes(lamp))
  scene.getEngine().dispose()
})
