import './observatory.css'
import { walkIds } from '../curiosity-sites'
import { juniperViews } from '../assets/recipes/juniper-views'
import { walks } from '../assets/geometry/curiosity'
import { chart as c } from '../assets/geometry/observer-chart'
import { juniperCenter } from '../juniper-habitat'
import { waterAt } from '../lantern-water'
import { driftwoodShallows } from '../simulation/driftwood-school'
import { grazingStep } from '../simulation/pasture'
import { waterDepth, waterLevel, withinSkiffBoundary } from '../terrain'
import { clockTime } from '../weather'
import type { Census } from '../wildlife-frame'
import { distance, forest, town, type Point } from '../world'
import { listeningPlaces } from '../worlds/starter/layout/wildlife'
import { homeMark, observerMap, seaMarks, sourceMarks } from './observer-map'
import { closestToPin, fieldPins, surveyAge } from './exploration-survey'
import { surveyPanel } from './survey-panel'
import { fieldBook, fieldSample, type RecordLine } from './wildlife-preview'

document.title = 'Juniper wildlife · Asset Workbench'
const el = (id: string) => document.getElementById(id)!
const select = (id: string) => el(id) as HTMLSelectElement
const enabled = (id: string) => (el(id) as HTMLInputElement).checked
const text = (id: string, value: string) => {
  if (el(id).textContent !== value) el(id).textContent = value
}
const source = select('source'), kind = select('kind')
const live = () => source.value === 'live'
const marks = sourceMarks()
const permanent = marks.length
let surveyed: Point | undefined
const places: [string, Point][] = [['Westfell', listeningPlaces[0]], ['Alder', listeningPlaces[1]], ['Pinewoods', forest], ['Seabrook', town], ['Juniper Hollow', juniperCenter], ['Driftwood', driftwoodShallows]]
const highRoad = ['headwaters-verge', 'westfell-stars'] as const
for (const id of highRoad) places.push([juniperViews[id].label, juniperViews[id].look])
places.forEach(([name], i) => void select('place').add(new Option(name, String(i))))
const excursions = document.createElement('optgroup')
excursions.label = 'Walks'
for (const place of Object.values(walks)) {
  const index = places.push([place.name, place]) - 1
  excursions.append(new Option(place.name, String(index)))
}
function showWalks() {
  el('walk-key').hidden = !enabled('walks')
  if (enabled('walks')) select('place').append(excursions)
  else excursions.remove()
  render()
}
const randomPin = fieldPins()
const survey = surveyPanel(visit, render)
const pollMs = 300
const clockMs = 1000
const deadline = 3500
const coords = (p: Point) => Math.round(p.x) + ', ' + Math.round(p.z)
const nice = (s: string) => s.replaceAll('-', ' ').replace(/^./u, (x) => x.toUpperCase())
let pin: Point = juniperCenter, walker = pin, selected = '', following = false, paused = false
let frame: Census | null = null, book = fieldBook(), next: ReturnType<typeof fieldSample> | undefined
let generation = 0, timer = 0, note = '', signature = ''
const map = observerMap(el('chart') as HTMLCanvasElement, marks, (p, lines) => {
  pin = p
  following = false
  selected = lines[0]?.animal.id ?? ''
  if (lines.length > 1) map.focus(p, c.jump)
  render()
}, () => {
  following = false
  requestAnimationFrame(render)
})

function choose(id: string) {
  selected = id
  following = false
  const row = book.lines.get(id)
  if (row) map.focus(row.animal, row.animal.fish ? c.dive : c.fine)
  render()
}

function list(rows: (RecordLine & { metres: number })[]) {
  const key = rows.map((r) => r.animal.id).join('|')
  if (key !== signature) {
    signature = key
    const buttons = rows.map(({ animal }) => {
      const button = document.createElement('button')
      button.onclick = () => choose(animal.id)
      return button
    })
    el('list').replaceChildren(...buttons)
  }
  rows.forEach(({ animal: a, present, metres }, i) => {
    const button = el('list').children[i]
    const value = nice(a.species) + ' · ' + (present ? a.state : 'last seen') + '  ' + Math.round(metres) + ' m'
    if (button.textContent !== value) button.textContent = value
    button.classList.toggle('chosen', selected === a.id)
  })
}

const openWalk = el('open-walk') as HTMLAnchorElement
const pinRange = 14
function offerWalk() {
  const stop = highRoad.find((key) => distance(pin, juniperViews[key].look) < pinRange)
  if (stop) {
    openWalk.hidden = false
    openWalk.href = '?view=' + stop + '#landscape'
    text('open-walk', stop === 'westfell-stars' ? 'Watch the night sky in 3D ↗' : 'See the bend in 3D ↗')
    return
  }
  const id = enabled('walks') && walkIds.find((key) => distance(pin, walks[key]) < pinRange)
  openWalk.hidden = !id
  if (!id) {
    openWalk.removeAttribute('href')
    text('open-walk', '')
    return
  }
  openWalk.href = '?view=walk-' + id + '#landscape'
  text('open-walk', 'See ' + walks[id].name + ' in 3D ↗')
}

function pinDepth() {
  const ocean = waterAt(pin) === waterLevel && waterDepth(pin) > 0
  if (surveyed !== pin) {
    marks.length = permanent
    if (ocean) marks.push(...seaMarks(pin))
    surveyed = pin
  }
  const outside = ocean && !withinSkiffBoundary(pin)
  ;(el('move') as HTMLButtonElement).disabled = outside
  const pockets = marks.length - permanent
  return ocean ? waterDepth(pin).toFixed(1) + ' m deep · ' + (outside ? 'Beyond buoys' : pockets + (pockets === 1 ? ' sea pocket nearby' : ' sea pockets nearby')) : ''
}

function render() {
  offerWalk()
  const depth = pinDepth()
  const rows = [...book.lines.values()].filter((r) => !kind.value || kind.value === r.animal.species)
    .map((r) => ({ ...r, ...closestToPin(pin, r.animal) }))
  const current = rows.filter((r) => r.present && Number.isFinite(r.metres))
  const near = current.filter((r) => r.metres <= c.close)
  const age = frame && !live() && pin === walker ? surveyAge(frame.time, Number(select('hour').value)) : undefined
  const overlay = survey(pin, frame, near, kind.value ? nice(kind.value) : '', age)
  const record = book.lines.get(selected)
  if (record && following) map.focus(record.animal)
  map.draw(rows, selected, pin, frame?.walkers ?? [], enabled('sites'), enabled('tails'), enabled('walks'), overlay)
  text('status', (live() ? 'Live game' : 'Preview') + ' · ' + (paused ? 'View paused' : note))
  text('clock', frame ? clockTime(frame.hour) + (frame.rain ? '  ·  Rain' : '  ·  Clear') : 'No current reports')
  const mark = marks.reduce((a, b) => distance(a, pin) < distance(b, pin) ? a : b)
  text('pin', coords(pin) + '  ·  ' + near.length + (near.length === 1 ? ' report' : ' reports') + ' within 25 m\n' + (depth || mark.name + ' · ' + Math.round(distance(mark, pin)) + ' m away'))
  text('count', current.length + (current.length === 1 ? ' report' : ' reports'))
  el('detail').hidden = !record
  if (record) {
    const { animal: a, first } = record
    text('name', nice(a.species) + ' · ' + (record.present ? a.state : 'last seen'))
    text('info', a.origin + (a.fish ? ' · ' + a.fish.length + ' fish' : '') + '\n' + a.id + ' at ' + coords(a) + '\nFirst report at ' + coords(first) + ' · ' + Math.round(record.last - record.since) + ' s tracked')
    el('home-mark').hidden = !homeMark(marks, a)
    text('follow', following ? 'Stop following' : 'Follow')
  }
  const legend = rows.some((r) => r.animal.fish) ? 'From pin · nearest fish per shoal' : 'Distance from field pin'
  text('distance-key', rows.length ? legend : 'No reports in this selection')
  list(rows.sort((a, b) => distance(a.first, pin) - distance(b.first, pin)))
}

async function sample(epoch: number) {
  if (epoch !== generation || paused) return
  try {
    let report: Census | null
    if (live()) {
      const response = await fetch('/api/island-wildlife', { headers: { 'X-Island-View': 'wildlife' }, signal: AbortSignal.timeout(deadline) })
      if (!response.ok) throw new Error('Host unavailable')
      report = await response.json() as Census | null
    }
    else report = next!()
    if (generation !== epoch) return
    frame = report
    if (!frame) book = fieldBook()
    else {
      book.read(frame)
      for (const { species } of frame.tracks) {
        if (![...kind.options].some((o) => o.value === species)) kind.add(new Option(nice(species), species))
      }
    }
    note = live() ? frame ? 'Reading host' : 'Waiting for crew' : 'Walker at ' + coords(walker)
  }
  catch {
    if (generation !== epoch) return
    note = live() ? 'Disconnected · retrying' : 'Sample unavailable'
    frame = null
    book = fieldBook()
  }
  render()
  timer = window.setTimeout(() => void sample(epoch), live() ? pollMs : grazingStep * clockMs)
}

function start() {
  clearTimeout(timer)
  paused = false
  text('pause', 'Pause')
  frame = null
  book = fieldBook()
  selected = ''
  following = false
  note = 'Loading'
  for (const id of ['move', 'lab']) el(id).hidden = live()
  text('hint', live() ? 'Read only · open the game on this computer to see shared activity.' : 'Hollow marks are habitat. Local groups sleep out of range. Pin a spot, then move the walker to sample it.')
  next = live() ? undefined : fieldSample(walker, Number(select('hour').value), Number(select('rain').value))
  render()
  void sample(++generation)
}

function visit(p: Point) {
  selected = ''
  following = false
  pin = p
  map.focus(pin, c.jump)
  render()
}
select('place').onchange = () => {
  const place = select('place')
  if (place.value) visit(places[Number(place.value)][1])
  place.value = ''
}
el('random').onclick = () => visit(randomPin(false))
el('ocean').onclick = () => visit(randomPin(true))
el('move').onclick = () => {
  walker = pin
  start()
}
el('reset').onclick = start
source.onchange = () => {
  kind.length = 1
  start()
}
select('hour').onchange = start
select('rain').onchange = start
kind.onchange = () => choose('')
el('clear').onclick = () => choose('')
for (const id of ['first-mark', 'home-mark']) el(id).onclick = () => {
  const row = book.lines.get(selected)
  if (!row) return
  const p = id === 'first-mark' ? row.first : homeMark(marks, row.animal)
  following = false
  if (p) map.focus(p, c.fine)
  render()
}
el('follow').onclick = () => {
  following = !following
  const row = book.lines.get(selected)
  if (following && row) map.focus(row.animal, row.animal.fish ? c.dive : c.fine)
  render()
}
el('pause').onclick = () => {
  paused = !paused
  text('pause', paused ? 'Resume' : 'Pause')
  clearTimeout(timer)
  generation++
  if (!paused) void sample(generation)
  render()
}
el('fit').onclick = () => {
  following = false
  map.fit()
  render()
}
el('plus').onclick = () => map.enlarge(c.step)
el('minus').onclick = () => map.enlarge(1 / c.step)
el('sites').onchange = el('tails').onchange = render
el('walks').onchange = showWalks
window.onresize = render
start()
showWalks()
