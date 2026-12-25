import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { URL, URLSearchParams } from 'node:url'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial.js'
import { Scene } from '@babylonjs/core/scene.js'
import { runnerImport } from 'vite'
import { teaService } from '../src/assets/geometry/tea-room.ts'
import { capturePresets } from '../src/assets/recipes/capture-presets.ts'
import { planCaptures, readCaptureOptions } from '../src/capture-plan.ts'
import { sipSeconds } from '../src/interactions/tea.ts'
import { roomAt, roomSeats, walkInRooms } from '../src/walk-in-rooms.ts'
import { landscapeSetupLink, readLandscapeAddress } from '../src/workbench/landscape-address.ts'
import { clearFigureAddress, figureActions, figureAddress, figureControls, namedSeats, nobodyPlaced, placedFigure, readFigureAddress, relatedFigureOptions } from '../src/workbench/placed-figure.ts'
import { landscapeShotLink } from '../src/workbench/landscape-shot.ts'
import { restoreOptions } from '../src/workbench/subject.ts'
import { checkCupHold, checkTrayHold, skinBeside } from './support/held-props.mjs'

const seated = { ...nobodyPlaced, figure: '1', figurePlace: 'tea-1', figurePose: 'seated', figureX: 47.65, figureZ: 21.1, figureTurn: 90, figureTea: 'heather', figureCup: '2 left' }
const walking = { ...nobodyPlaced, figure: '2', figurePose: 'walking', figureX: 49.5, figureZ: 24.8, figureTurn: 90 }
const read = (query) => readFigureAddress(new URLSearchParams(query))

test('a placed figure survives a copied link and the inspector', () => {
  for (const values of [seated, walking, { ...seated, figureHeight: 'low', figureCupAt: 'up' }]) {
    const frame = { camera: { alpha: 1, beta: 1.2, radius: 3, target: [48, 1, 21] }, time: 2, options: { x: 48, z: 21, hour: 18.5, rain: 0, marketRainAge: 0, clockStart: 0, ...values }, grid: false, wireframe: false }
    const url = new URL(landscapeSetupLink('http://localhost:5173/workbench.html', frame))
    const { view, figure } = readLandscapeAddress(url)
    assert.deepEqual(figure, { values })
    assert.equal(view.options.hour, 18.5)
    assert.deepEqual(restoreOptions(figureControls, figure.values), values)
    clearFigureAddress(url)
    assert.equal(readLandscapeAddress(url).figure, undefined)
    assert.ok(readLandscapeAddress(url).view, 'the camera stays')
  }
  assert.deepEqual(figureAddress(nobodyPlaced), {})
  // A cup chosen before the figure left the tea room must not make its link unreadable.
  const outside = figureAddress({ ...walking, figureTea: 'mint', figureX: 0, figureZ: 0 })
  assert.equal(read(outside).problem, undefined)
  const shot = new URL(landscapeShotLink('http://localhost/workbench.html?crew=1&seat=tea-1&tea=mint#landscape', { name: 'A shot' }))
  assert.equal(shot.search, '', 'a shot link leaves an earlier figure behind')
  assert.equal(readLandscapeAddress({ hash: '#crew', search: '?crew=1&seat=tea-1' }), undefined)
})

test('an address that cannot be placed says why and places nobody', () => {
  for (const query of ['seat=tea-1', 'crew=3&seat=tea-1', 'crew=1', 'crew=1&seat=tea-99', 'crew=1&seat=tea-1&at=1,2', 'crew=1&seat=tea-1&pose=walking', 'crew=1&at=1,2&pose=seated', 'crew=1&at=1,2&pose=toString', 'crew=1&at=1', 'crew=1&at=1,,3', 'crew=1&at=1,2,3,4', 'crew=1&at=1,2,400', 'crew=1&at=99999,0', 'crew=1&seat=tea-1&tea=cocoa', 'crew=1&seat=tea-1&tea=mint,9', 'crew=1&seat=tea-1&tea=mint,', 'crew=1&seat=school-1&tea=mint', 'crew=1&at=0,0&tea=mint', 'crew=1&seat=tea-1&height=giant', 'crew=1&seat=tea-1&tea=mint,2,sideways', 'crew=1&at=49.5,24.8&tea=mint,2,up']) {
    const { values, problem } = read(query)
    assert.ok(problem, query)
    assert.deepEqual(values, nobodyPlaced, query)
  }
  assert.equal(read('view=1&sky=8,0,0'), undefined)
  assert.equal(read('crew=1&seat=tea-1&tea=mint').values.figureCup, `${teaService.sips} left`)
})

test('every chair has its own name and a chair always means sitting', () => {
  assert.deepEqual(namedSeats.map(({ seat }) => seat.id), roomSeats.map(({ id }) => id))
  assert.equal(new Set(namedSeats.map(({ name }) => name)).size, roomSeats.length)
  assert.equal(new Set(namedSeats.map(({ label }) => label)).size, roomSeats.length)
  assert.match(namedSeats[0].label, /chair 1, west window table, facing east/, 'shared links depend on the order of the chairs')
  assert.equal(relatedFigureOptions('figurePlace', { ...nobodyPlaced, figurePlace: 'tea-2' }).figurePose, 'seated')
  assert.deepEqual(relatedFigureOptions('figurePlace', { ...seated, figurePlace: 'map' }), { figurePose: 'standing' })
  const up = relatedFigureOptions('figurePose', { ...seated, figurePose: 'walking' })
  const { x, z } = namedSeats[0].seat
  assert.ok(up.figurePlace === 'map' && Math.hypot(up.figureX - x, up.figureZ - z) < 0.6 && up.figureTurn === 90, 'stands up by the same chair')
  const pupil = namedSeats.find(({ name }) => name === 'school-3')
  const atSchool = { ...nobodyPlaced, figurePose: 'seated', figureX: pupil.seat.x, figureZ: pupil.seat.z }
  assert.equal(relatedFigureOptions('figurePose', atSchool).figurePlace, 'school-3', 'sits on the nearest chair')
  const chosen = { ...seated, ...relatedFigureOptions('figurePlace', { ...seated, figurePlace: 'school-3' }), figurePlace: 'map' }
  assert.ok(Math.hypot(chosen.figureX - pupil.seat.x, chosen.figureZ - pupil.seat.z) < 0.6, 'the map position stays by the last chair')
  const [look, stand] = figureActions
  const values = { ...seated, x: 0, z: 0 }
  look.run(values)
  assert.deepEqual([values.x, values.z], [namedSeats[0].seat.x, namedSeats[0].seat.z])
  const { alpha } = look.frame(values)
  assert.ok(Math.cos(alpha) > 0.5, 'looks at the face of somebody facing east')
  for (const { name, seat } of namedSeats) {
    const { alpha: angle, beta, radius } = look.frame({ ...seated, figurePlace: name })
    const eye = { x: seat.x + radius * Math.sin(beta) * Math.cos(angle), z: seat.z + radius * Math.sin(beta) * Math.sin(angle) }
    assert.equal(roomAt(eye), roomAt(seat), `${name} is seen from inside its room`)
  }
  for (const { building } of walkInRooms) for (const dx of [-0.42, 0, 0.42]) for (const dz of [-0.42, 0, 0.42]) for (let figureTurn = 0; figureTurn < 360; figureTurn += 15) {
    const at = { x: building.x + dx * building.w, z: building.z + dz * building.d }
    const { alpha: angle, beta, radius } = look.frame({ ...walking, figureX: at.x, figureZ: at.z, figureTurn })
    const eye = { x: at.x + radius * Math.sin(beta) * Math.cos(angle), z: at.z + radius * Math.sin(beta) * Math.sin(angle) }
    assert.ok(roomAt(at), 'the figure is indoors')
    assert.equal(roomAt(eye), roomAt(at), `seen from inside at ${at.x}, ${at.z}, facing ${figureTurn}`)
  }
  stand.run(values, { x: 63.9, z: 24.8 })
  assert.deepEqual([values.figurePlace, values.figurePose, values.figureX, values.figureZ], ['map', 'standing', 63.9, 24.8], 'stands where the camera looks')
  assert.equal(look.enabled(nobodyPlaced), false)
})

test('the cup follows each sip and stays in the tea room', () => {
  for (let left = teaService.sips; left >= 0; left--) assert.deepEqual(placedFigure({ ...seated, figureCup: `${left} left` }, 0).player.tea, { blend: 0, sips: left })
  assert.equal(placedFigure({ ...seated, figureTea: 'none' }, 0).player.tea, undefined)
  const { tea } = placedFigure({ ...seated, figureCupAt: 'up' }, 5).player
  assert.ok(tea.sippedAt < 5 && tea.sippedAt + sipSeconds > 5, 'a raised cup is in the middle of a sip')
  assert.equal(placedFigure({ ...walking, figureTea: 'mint', figureCupAt: 'up' }, 5).player.tea.sippedAt, undefined, 'only somebody on a chair drinks')
  assert.equal(placedFigure({ ...seated, figureHeight: 'tall' }, 0).player.appearance.stature, 'tall')
  assert.equal(placedFigure({ ...seated, figurePlace: 'school-1' }, 0).player.tea, undefined)
  assert.equal(placedFigure({ ...walking, figureTea: 'mint', figureX: 0, figureZ: 0 }, 0).player.tea, undefined)
  assert.ok(placedFigure({ ...walking, figureTea: 'mint' }, 0).player.tea, 'on a tray at the counter')
  assert.equal(placedFigure(nobodyPlaced, 0), undefined)
})

test('the seated tea capture carries its figure in the page address', () => {
  const [shot] = planCaptures('http://localhost:5173/', readCaptureOptions({ preset: 'tea-room-seated', mode: 'color', hour: '22' }))
  assert.deepEqual(read(new URL(shot.url).search).values, seated)
  assert.deepEqual(shot.meta.placed, capturePresets['tea-room-seated'].placed)
  for (const [id, { placed }] of Object.entries(capturePresets)) if (placed) assert.equal(read(placed).problem, undefined, id)
})

test('every view named in the Workbench guide opens, and its figure can be placed', async () => {
  const { module: { landscapeViews } } = await runnerImport('./src/workbench/landscape-views.ts')
  const guide = await readFile(new URL('../docs/workbench.md', import.meta.url), 'utf8')
  const links = [...guide.matchAll(/workbench\.html\?([^#)`\s]*view=[^#)`\s]*)#landscape/g)].map(([, query]) => new URLSearchParams(query))
  assert.ok(links.length)
  for (const params of links) {
    if (params.get('view') !== '1') assert.ok(Object.hasOwn(landscapeViews, params.get('view')), params.get('view'))
    assert.equal(readFigureAddress(params)?.problem, undefined, params.toString())
  }
})

test('the game’s own crew presentation sits, stands and walks the figure', async (t) => {
  globalThis.matchMedia = () => ({ matches: false })
  t.after(() => delete globalThis.matchMedia)
  const [{ module: { previewFigure } }, { module: { createIslandLighting, createMeshFactory } }]
    = await Promise.all(['./src/workbench/figure-preview.ts', './src/island-meshes.ts'].map((path) => runnerImport(path)))
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const { shadows } = createIslandLighting(scene)
  const contact = new ShaderMaterial('contact', scene, {})
  const daylight = { sun: { x: 0, y: 0.3, z: 0.95 }, intensity: 2, rain: 0 }
  const show = previewFigure(createMeshFactory(scene, shadows, daylight), contact)
  const before = scene.meshes.length
  const draw = (values, time = 0, seek = false) => show(values, { clock: time, delta: 1 / 60, seek, weather: { hour: 18.5, rain: 0 }, camera: { x: 49, z: 22 } })
  assert.equal(draw(nobodyPlaced), undefined)
  assert.equal(scene.meshes.length, before, 'an empty scene costs nothing')

  const { figures: [one, two], label } = draw(seated)
  const chair = namedSeats[0].seat
  assert.match(label, /seated.*Tide Tea.*after 1 of 3 sips/)
  assert.ok(one.root.isEnabled() && !two.root.isEnabled())
  assert.ok(Math.hypot(one.root.position.x - chair.x, one.root.position.z - chair.z) < 1e-6)
  assert.ok(Math.abs(one.root.rotation.y - chair.heading) < 1e-6)
  const service = scene.transformNodes.find((node) => node.name === 'Tea service' && node.isEnabled())
  assert.ok(Math.abs(service.position.y - (0.028 + teaService.cup.table)) < 1e-6, 'the cup is on the table')
  assert.ok(one.meshes.some((mesh) => mesh.isDescendantOf(service)), 'the lamp of the room lights the cup too')
  const steam = () => service.getChildMeshes().filter((mesh) => mesh.material?.name === 'Tea steam' && mesh.isEnabled())
  assert.equal(steam().length, teaService.steam.wisps)
  draw({ ...seated, figureCup: '0 left' })
  assert.equal(steam().length, 0, 'an empty cup does not steam')

  draw({ ...seated, figurePlace: 'map', figurePose: 'standing', figureX: 49.5, figureZ: 24.8 })
  assert.ok(service.isEnabled() && service.position.y > 0.028 + 0.5, 'a standing guest carries the cup on the tray')
  const upright = { ...seated, figurePlace: 'map', figurePose: 'standing', figureX: 49.5, figureZ: 24.8 }
  const stance = (values) => {
    draw(values)
    const [balance, spine, ...hips] = ['Balance', 'Spine', 'Hip'].flatMap((name) => one.root.getChildTransformNodes(false, (node) => node.name === name))
    assert.equal(hips.length, 2)
    return [balance.position.y, spine.rotation.x, ...hips.map(({ rotation }) => rotation.x)]
  }
  for (const figureHeight of ['low', 'medium', 'tall']) {
    const [free, laden] = ['none', 'heather'].map((figureTea) => stance({ ...upright, figureHeight, figureTea }))
    assert.ok(laden.every((angle, i) => Math.abs(angle - free[i]) < 0.02), `one cup does not make a ${figureHeight} guest crouch: ${laden} beside ${free}`)
  }

  // The hands that the game draws hold the tray and the cup that the game draws.
  const prop = (name) => service.getChildTransformNodes().find((node) => node.name === name)
  const hands = (name) => one.root.getChildMeshes().filter((mesh) => mesh.name === 'Fingers and thumb')
    .map((mesh) => skinBeside(Array.from(mesh.getVerticesData('position')), mesh, prop(name)))
  for (const figureHeight of ['low', 'medium', 'tall']) {
    // The tray takes a new height one frame after the body does.
    for (let i = 0; i < 2; i++) draw({ ...upright, figureHeight }, 0, true)
    const pair = hands('Tea tray')
    assert.equal(pair.length, 2)
    for (const hand of pair) checkTrayHold(hand, `drawn ${figureHeight} guest`)
    for (let i = 0; i < 2; i++) draw({ ...seated, figureHeight, figureCupAt: 'up' }, 5, true)
    checkCupHold(hands('Tea cup')[1], `drawn ${figureHeight} guest`)
  }

  // A walk holds its place, and one moment always shows the same step.
  const pose = () => two.root.getChildTransformNodes().map(({ rotation }) => rotation.asArray().map((angle) => angle.toFixed(4)).join()).join('|')
  draw(walking, 0.1, true)
  const step = pose()
  assert.deepEqual([two.root.position.x, two.root.position.z, one.root.isEnabled(), service.isEnabled()], [49.5, 24.8, false, false])
  draw(walking, 0.25, true)
  assert.notEqual(pose(), step)
  assert.deepEqual([two.root.position.x, two.root.position.z], [49.5, 24.8])

  // Survey replay splits the clock. Turning it off joins the parts, which must not change the step.
  const split = { camera: { alpha: 1, beta: 1.2, radius: 3, target: [48, 1, 21] }, time: 1, options: { x: 48, z: 21, hour: 9, rain: 0, marketRainAge: 0, clockStart: 1, ...walking }, grid: false, wireframe: false }
  const reopen = (survey) => readLandscapeAddress(new URL(landscapeSetupLink('http://localhost:5173/workbench.html', { ...split, options: { ...split.options, survey } }))).view
  const [on, off] = [reopen(true), reopen(false)].map(({ options, time }) => {
    for (const seek of [true, false, false]) show(walking, { clock: options.clockStart + time, delta: 1 / 60, seek, weather: { hour: 9, rain: 0 }, camera: { x: 49, z: 22 } })
    return pose()
  })
  assert.equal(off, on, 'the same step with or without the survey')

  // While paused, no time passes for a squint to ease in, so the face follows a turn at once.
  const face = (figureTurn) => {
    for (let i = 0; i < 3; i++) {
      draw({ ...walking, figurePose: 'standing', figureX: 0, figureZ: 0, figureTurn }, 5)
      for (const mesh of scene.meshes) mesh.computeWorldMatrix(true)
    }
    const features = two.root.getChildMeshes().find((mesh) => mesh.name === 'Lids, gaze, brows and lips')
    // The lids take their shape just before they are drawn.
    features.onBeforeRenderObservable.notifyObservers(features)
    return features.getVerticesData('position').map((at) => Math.round(at * 1e5)).join()
  }
  const squinting = face(0)
  assert.notEqual(face(180), squinting, 'the face relaxes away from the sun')
  assert.equal(face(0), squinting, 'and squints again towards it')
  draw(nobodyPlaced)
  assert.ok(!two.root.isEnabled())
})
