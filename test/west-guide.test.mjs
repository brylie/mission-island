import test from 'node:test'
import assert from 'node:assert/strict'
import { standingPlants } from '../src/highwood-standing.ts'
import { signals, splitPine } from '../src/assets/geometry/west-signals.ts'
import { headwaters } from '../src/assets/geometry/headwaters.ts'
import { gardenSounds } from '../src/audio/garden.ts'
import { westPrint } from '../src/storylines/west-print.ts'
import { westTrack } from '../src/storylines/west-track.ts'
import { followWest, westGuide } from '../src/west-guide.ts'
import { westBends, westPine, westKit } from '../src/west-walk.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { roadClearance } from '../src/roads.ts'
import { daySeconds } from '../src/weather.ts'
import { distance } from '../src/world.ts'

function walk(west) {
  return { mission: 'complete', players: [], items: [], farmWork: {}, jobs: {}, events: {}, islandTime: daySeconds * 3, weather: { hour: 19 }, greenLife: { west } }
}

test('the Guide follows the white loops from the grate to the bundle without crossing a trunk', () => {
  const state = walk({ clearedAt: 0, strips: [null, null] })
  let from = headwaters.grate
  for (const to of [...signals.approach, westKit]) {
    assert.equal(followWest(state, { ...from, heading: 0 }).target, to)
    assert.ok(roadClearance(to) > 0, JSON.stringify(to))
    const steps = Math.ceil(distance(from, to) / 0.28)
    for (let i = 0; i <= steps; i++) {
      const p = { x: from.x + (to.x - from.x) * i / steps, z: from.z + (to.z - from.z) * i / steps }
      assert.ok(canOccupyGround(p, 0.72, 0), JSON.stringify(p))
    }
    from = to
  }
})

test('the pin points back to the lantern if the walker falls behind', () => {
  const state = walk({ clearedAt: 0, kit: true, strips: [1, 0], markedAt: 0, outing: { guiding: true, along: 0, practice: false } })
  const player = { ...westKit, id: 1, connected: true, grounded: true, heading: 0 }
  state.players.push(player)
  const { target, card } = followWest(state, player)
  assert.equal(distance(target, westPine), 0)
  assert.match(card.instruction, /lantern/)
  Object.assign(player, westPine)
  assert.ok(distance(followWest(state, player).target, westPine) > 0)
})

test('both listeners hear the cloth once, at the selected post, without replay on join', () => {
  const before = walk({ clearedAt: 0, kit: true, strips: [null, null] })
  const after = walk({ clearedAt: 0, kit: true, strips: [1, null] })
  const { spots } = westBends[0]
  for (const listener of spots) {
    const sounds = []
    const engine = { play: (cue, { position }) => sounds.push([cue.job.traits.kind, position.x]) }
    const hear = gardenSounds(engine)
    hear(listener, before)
    hear(listener, after)
    hear(listener, after)
    gardenSounds(engine)(listener, after)
    assert.deepEqual(sounds, [['linen', spots[1].x]])
  }
})

test('the split limb belongs to a standing pine beside the meeting point', () => {
  const tree = standingPlants().find((plant) => distance(plant, splitPine) < 0.01)
  assert.equal(tree?.species, 'scots-pine')
  assert.equal(tree.layer, 'canopy')
  assert.ok(distance(westPine, tree) > 3)
})

test('the scout sees the selected sail while a companion can catch up to Jo', () => {
  const state = walk({ clearedAt: 0, kit: true, strips: [1, 0], markedAt: 0, outing: { guiding: true, along: 0, practice: false } })
  const sail = westBends[0].spots[1]
  const scout = { ...sail, connected: true, grounded: true, heading: 0, id: 1 }
  const partner = { ...scout, ...westPine, id: 2 }
  state.players.push(scout, partner)
  assert.equal(followWest(state, scout).target, sail)
  assert.match(followWest(state, scout).card.instruction, /Press E.*Pine Elbow/)
  assert.match(followWest(state, partner).card.instruction, /beside Jo.*partner/)
  state.westSignal = { player: scout.id, bend: 0 }
  assert.match(followWest(state, scout).card.instruction, /Stay by the sail/)
  assert.match(followWest(state, partner).card.instruction, /Walk beside Jo/)
  Object.assign(partner, westKit)
  assert.equal(distance(followWest(state, partner).target, westPine), 0)
  assert.match(followWest(state, partner).card.instruction, /Return to the lantern/)
  assert.equal(followWest(state, scout).target, sail)
  assert.equal(followWest(state, scout).card.detail, westTrack.signal)
  assert.match(followWest(state, scout).card.instruction, /partner catches up/)
})

test('an open Guide updates paused advice without replacing unchanged controls', () => {
  const state = walk({ clearedAt: 0, kit: true, strips: [1, 0], markedAt: 0, outing: { guiding: true, along: 0, practice: false } })
  const partner = { ...westPine, connected: true, grounded: true, id: 2 }
  const scout = { ...westBends[0].spots[1], connected: true, grounded: false, id: 1 }
  state.players.push(scout, partner)
  const { update, tip, buttons } = guidePanel()
  update(state, scout)
  assert.match(tip.textContent, /Pine Elbow/)
  Object.assign(partner, westKit)
  update(state, scout)
  assert.match(tip.textContent, /Return to the lantern/)
  assert.equal(buttons.renders, 1)
})

test('either loop at the current turn gets an immediate tie prompt', () => {
  for (const [bend, { spots }] of westBends.entries()) {
    const state = walk({ clearedAt: 0, kit: true, strips: [bend ? 1 : null, null] })
    for (const player of spots) {
      const { card, target } = followWest(state, player)
      assert.equal(card.instruction, 'Tie here with E')
      assert.equal(target, player)
      assert.doesNotMatch(card.detail, /Jo|patrol/)
    }
  }
})

test('after greeting Jo, wait and wave directions differ for each walker', () => {
  const state = walk({ clearedAt: 0, kit: true, strips: [1, 0], markedAt: 0, outing: { guiding: true, along: 0, practice: false } })
  const partner = { ...westPine, connected: true, grounded: true, heading: 0, id: 1 }
  const scout = { ...partner, id: 2 }
  state.players.push(scout, partner)
  assert.match(followWest(state, partner).card.instruction, /press E to wait with Jo/)
  state.westCompanion = partner.id
  assert.match(followWest(state, partner).card.instruction, /Press E to walk on/)
  assert.match(followWest(state, scout).card.instruction, /Press E.*Pine Elbow/)
  assert.equal(followWest(state, scout).target, westBends[0].spots[1])
  assert.equal(distance(followWest(state, partner).target, westPine), 0)
})

function guidePanel() {
  const img = {}, figcaption = {}, tip = {}, line = {}
  const print = { hidden: true, querySelector: (id) => ({ img, figcaption })[id] }
  const note = {
    prepend(section) {
      this.firstElementChild = section
    },
  }
  const buttons = {
    renders: 0,
    replaceChildren() {
      this.renders++
    },
  }
  const controls = {
    '#west-line': line,
    '#west-tip': tip,
    '#west-replies': buttons,
    '#west-print': print,
    '#guide-note': note,
    '#west-guide': {},
  }
  return { update: westGuide({ querySelector: (id) => controls[id] }), tip, line, buttons, note, print, img, figcaption }
}

test('the first shift comes before the trail and a patrol ending can gain a print in practice', () => {
  const { update, note, print, line, figcaption, img } = guidePanel()
  const state = walk(undefined)
  const player = { ...westKit, id: 1, grounded: false }
  state.mission = 'fire'
  update(state, player)
  assert.equal(note.firstElementChild, undefined)
  state.mission = 'complete'
  update(state, player)
  assert.ok(note.firstElementChild)
  const west = { kit: true, strips: [1, 0], markedAt: 0, outcome: 'patrol' }
  state.greenLife.west = west
  update(state, player)
  assert.ok(print.hidden)
  west.print = 2
  update(state, player)
  assert.equal(print.hidden, false)
  assert.equal(print.open, false)
  assert.equal(figcaption.textContent, westTrack.thanks)
  assert.match(img.alt, /Two silhouettes/)
  print.open = true
  state.weather.hour = 9
  update(state, player)
  assert.equal(line.textContent, westTrack.practice)
  assert.ok(print.open)
  assert.equal(figcaption.textContent, westTrack.thanks)
  state.weather.hour = 19
  west.outcome = 'crew'
  update(state, player)
  assert.ok(line.hidden)
})

test('the keepsake draws each crew size and both independent pennant choices', () => {
  assert.equal(westPrint({ strips: [0, 0] }), undefined)
  const editions = new Set()
  for (const print of [1, 2]) {
    for (const pine of [0, 1]) {
      for (const rock of [0, 1]) {
        const { alt, src } = westPrint({ print, strips: [pine, rock] })
        assert.ok(alt.includes((pine ? 'after' : 'before') + ' Pine Elbow'))
        assert.ok(alt.includes((rock ? 'after' : 'before') + ' Rock Turn'))
        const svg = decodeURIComponent(src.split(',')[1])
        assert.equal(svg.match(/href="#walker"/g).length, print)
        assert.equal(svg.match(/href="#flag"/g).length, 2)
        editions.add(src)
      }
    }
  }
  assert.equal(editions.size, 8)
})
