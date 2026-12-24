import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { Scene } from '@babylonjs/core/scene.js'
import { dairy } from '../src/assets/geometry/farm-shelter.ts'
import { streetLampGeometry } from '../src/assets/geometry/site-props.ts'
import { createStreetLights } from '../src/street-lights.ts'
import { farmyard } from '../src/worlds/starter/layout/sites.ts'
import { lampPosts } from '../src/worlds/starter/sites.ts'

test('arriving at the dairy after dark switches the same street light and yields it to a crew beam', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const bulbs = []
  const lights = createStreetLights({
    scene,
    paint: (colour, glow = false) => ({ colour, glow }),
    cylinder() {},
    box() {},
    sphere(x, y, z, w, h, d, material, parent) {
      const bulb = { position: new Vector3(x, y, z), material, parent }
      bulbs.push(bulb)
      return bulb
    },
  })
  const [fill] = scene.lights
  const glass = bulbs[0].material
  lights.update(lampPosts[0], 1, false)
  assert.ok(fill.isEnabled())
  const streetDirection = fill.direction.clone()
  const streetStrength = fill.intensity
  assert.deepEqual(fill.position, bulbs[0].position)
  const { x, z } = farmyard.pens[0]
  const root = {}, bay = { x: x - dairy.roof.centre, y: 1.5, z }
  lights.mount(root, bay, { pendantTop: dairy.roof.y })
  lights.update(bay, 1, false)
  const globe = bulbs.at(-1)
  assert.equal(scene.lights.length, 1)
  assert.equal(globe.parent, root)
  const lit = globe.material
  assert.equal(lit.disableLighting, true)
  assert.deepEqual(fill.direction.asArray(), [0, -1, 0])
  assert.deepEqual(fill.position.asArray(), [bay.x, bay.y + streetLampGeometry.bulb.y, bay.z])
  lights.update(bay, 1, true)
  assert.equal(fill.isEnabled(), false)
  assert.equal(globe.material, lit)
  lights.update(lampPosts[0], 1, false)
  assert.deepEqual(fill.direction, streetDirection)
  assert.equal(fill.intensity, streetStrength)
  lights.update(bay, 0, false)
  assert.equal(fill.isEnabled(), false)
  assert.equal(globe.material, glass)
})
