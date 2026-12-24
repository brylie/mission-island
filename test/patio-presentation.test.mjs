import test from 'node:test'
import assert from 'node:assert/strict'
import { patioStock } from '../src/assets/geometry/yard.ts'
import { firstGreen, greenInteractions } from '../src/green-life.ts'
import { validGreenLife } from '../server/green-life.ts'
import { patios, rooms } from '../src/garden-sites.ts'
import { firstSpot, layoutProblem } from '../src/yard-space.ts'
import { arrangements, catalogue, layout, storage } from '../src/yard.ts'
import { auditionPiece, gardenSounds } from '../src/audio/garden.ts'
import { walkingHeight } from '../src/terrain.ts'
import { previewYard } from '../src/workbench/yard-preview.ts'
import { workshopReceipts } from '../src/workshop.ts'
import { createCargoPhysics } from '../src/simulation/cargo.ts'
import { crateSize, truckStart } from '../src/world.ts'

const at = (col, row, turn = 0, colour = 0) => ({ col, row, turn, colour })
const seat = at(0, 0)
const homes = patios.map((p) => p.front)

test('Workbench settings use the selected home, including its other pieces, and the same path check', () => {
  const view = { laid: true, painted: true, yardPiece: 'blue', column: 1, row: 1, face: '0', fabric: '0' }
  for (const plot of patios) {
    const settings = { ...view, cottage: String(plot.home) }
    const { life, label } = previewYard(settings)
    assert.match(label, /Reading chair/)
    assert.equal(validGreenLife(life, 0), true)
    const store = storage(life, plot.home)
    assert.equal(store.painted, true)
    assert.equal(store.pieces.length, patioStock.length)
    assert.deepEqual(arrangements(store, plot).find((p) => p.id === 'blue'), layout(catalogue('blue'), seat, plot))
    assert.equal(life.garden, undefined)
    const blocked = previewYard({ ...settings, column: 4 })
    assert.match(blocked.label, /middle path/)
    assert.equal(blocked.garden.pieces.length, 1)
    const tub = { ...settings, column: 7, row: 2 }
    assert.match(previewYard(tub).label, /spot is full/)
    assert.match(previewYard({ ...tub, laid: false }).label, /Reading chair/)
  }
  const lawn = previewYard({ ...view, laid: false })
  assert.equal(lawn.garden, lawn.life.garden)
  assert.equal(lawn.life.rooms.some((r) => r.patio), false)
})

test('the soft touch-up sounds once on the correct patio. Placing a lamp sounds at the actual lamp', () => {
  const heard = []
  const hear = gardenSounds({ play: (cue, { position }) => heard.push([cue.job.traits.kind, position.x, position.z]) })
  const listener = homes[1]
  function view(islandTime, patio) {
    const greenLife = firstGreen()
    greenLife.rooms[1].patio = patio
    hear(listener, { islandTime, players: [], greenLife })
  }
  view(0)
  view(0.1, { painted: true, pieces: [] })
  const lamp = { id: 'glow', at: at(7, 3), by: 1, version: 2 }
  const place = layout(catalogue('glow'), lamp.at, patios[1])
  for (const time of [0.2, 0.3]) view(time, { painted: true, pieces: [lamp] })
  assert.deepEqual(heard, [['linen', listener.x, listener.z], ['wood', place.x, place.z]])
})

test('cargo lands on a personal tub, then on the ground after that tub is packed', () => {
  const physics = createCargoPhysics()
  let truck = physics.parkTruck(truckStart)
  const crate = { kind: 'crate', id: 0, heading: 0, holder: null, delivered: false }
  const greenLife = firstGreen()
  const pieces = patios.map(({ home }) => {
    const piece = { id: 'petals', by: home, version: 1, at: at(0, 0) }
    greenLife.rooms[home].patio = { pieces: [piece] }
    return piece
  })
  function land(point) {
    physics.placeGarden({ greenLife })
    physics.release(crate, point, 2)
    for (let i = 0; i < 90; i++) truck = physics.step([crate], truck, { x: 0, z: 0 }, 1 / 30)
    const top = crate.y - crateSize / 2
    physics.remove(crate)
    return top
  }
  for (const plot of patios) {
    const piece = pieces[plot.home]
    const tub = layout(catalogue(piece.id), piece.at, plot)
    assert.ok(Math.abs(land(tub) - tub.h) < 0.03)
    piece.version++
    piece.at = null
    assert.ok(Math.abs(land(tub) - walkingHeight(tub)) < 0.03)
  }
})

test('Kit keeps both quick purchases readable, then shows the next sale on its own and forgets the pair on a new connection', () => {
  let guide
  const shop = [], patio = []
  const receive = workshopReceipts((lines) => {
    guide = lines
  }, (notice) => shop.push(notice), (notice) => patio.push(notice))
  const sale = (text, time) => receive({ type: 'green-news', receipt: true, text }, time)
  sale('Amber chair', 5)
  receive({ type: 'green-news', text: 'Fresh paint!' })
  receive({ type: 'plan-yard' })
  sale('Blue chair', 6)
  assert.deepEqual(guide, ['Amber chair', 'Blue chair'])
  assert.deepEqual(shop, ['Amber chair', 'Amber chair\nBlue chair'])
  sale('Blue light', 9000)
  assert.deepEqual(guide, ['Blue chair', 'Blue light'])
  assert.equal(shop.at(-1), 'Blue light')
  receive({ type: 'welcome', id: 0 })
  assert.deepEqual(guide, [])
  sale('Amber light', 9001)
  assert.deepEqual(guide, ['Amber light'])
  assert.equal(shop.at(-1), 'Amber light')
  assert.deepEqual(shop, patio)
})

test('Workbench plays the brush when Fresh paint is switched on, not on opening or for a change of furniture', () => {
  const heard = []
  const hear = auditionPiece({ play: (cue) => heard.push(cue.job.traits.kind) })
  for (const painted of [true, true, false, true, true]) hear(homes[1], undefined, 1, painted)
  assert.deepEqual(heard, ['linen'])
})

test('a new piece starts on a free spot, clear of the porch posts and the middle path at both homes', () => {
  const state = { islandTime: 0, players: [], items: [], farmWork: {}, truck: truckStart, vehicles: {}, greenLife: firstGreen() }
  for (const plot of patios) {
    for (const { id } of patioStock) {
      const item = catalogue(id)
      const spot = layout(item, firstSpot(state, item, plot), plot)
      assert.equal(layoutProblem([spot], plot), undefined)
      if (id === 'blue') assert.ok(Math.abs(spot.x - rooms[plot.home].floor.x) < 1.5, 'the seated view passes beside the post')
    }
  }
})

test('the prompt offers the free tub until the owner places a piece, even with a chair waiting in storage', () => {
  const owner = { ...homes[0], id: 0, grounded: true }
  const greenLife = firstGreen()
  const state = { islandTime: 0, events: [], items: [], players: [owner], crewCoins: 0, greenLife }
  const prompt = () => greenInteractions(state, owner).find((o) => o.action === 'plan-yard').label
  assert.match(prompt(), /free flower tub/)
  const chair = { id: 'blue', by: 0, version: 1, at: null }
  greenLife.rooms[0].patio = { pieces: [chair] }
  assert.match(prompt(), /free flower tub/)
  chair.at = seat
  assert.equal(prompt(), 'Arrange Amber cottage patio')
})
