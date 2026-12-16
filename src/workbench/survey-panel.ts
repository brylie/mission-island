import { chart as c } from '../assets/geometry/observer-chart'
import type { Track } from '../wildlife-frame'
import type { FieldFrame } from './wildlife-preview'
import { distance, type Point } from '../world'
import { withinSkiffBoundary } from '../terrain'
import { bearing, canDive, compass, direction, nearestPlace, pinLink, surveyRoutes } from './exploration-survey'

function focusOn(frame: FieldFrame, nearest?: { at: Point, animal: Track }) {
  if (!nearest) return
  const y = frame.heights?.get(nearest.animal.id)
  if (y !== undefined) return { ...nearest.at, y }
  if (nearest.animal.species === 'oystercatcher') return nearest.at
}

export function surveyPanel(visit: (p: Point) => void, refresh: () => void) {
  const box = document.querySelector<HTMLDetailsElement>('#survey')!
  const route = document.querySelector<HTMLSelectElement>('#route')!
  const heading = document.querySelector<HTMLSelectElement>('#heading')!
  const station = document.getElementById('station')!
  const sighting = document.getElementById('sighting')!
  const landmark = document.getElementById('landmark')!
  const result = document.getElementById('survey-result')!
  const depth = document.getElementById('depth')!
  const note = document.getElementById('replay-note')!
  const dive = document.querySelector<HTMLInputElement>('#dive')!
  const view = document.querySelector<HTMLAnchorElement>('#inspect')!
  compass.forEach((name, i) => void heading.add(new Option(name, String(i))))
  let routes: ReturnType<typeof surveyRoutes> | undefined
  let index = -1
  const pins = () => {
    routes ??= surveyRoutes()
    return route.value === 'sea' ? routes.sea : routes.land
  }
  function advance(step: number) {
    const points = pins()
    const previous = index < 0 && step < 0 ? 0 : index
    visit(points[(previous + step + points.length) % points.length])
  }
  document.getElementById('back')!.onclick = () => advance(-1)
  document.getElementById('next')!.onclick = () => advance(1)
  route.onchange = () => visit(pins()[0])
  box.ontoggle = heading.onchange = dive.onchange = refresh

  return (pin: Point, frame: FieldFrame | null, near: { at: Point, metres: number, animal: Track }[], species: string, age?: number) => {
    if (!box.open) return
    const points = pins()
    const snap = 0.01
    index = points.findIndex((p) => distance(p, pin) < snap)
    station.textContent = index < 0 ? 'Custom' : (index + 1) + ' of ' + points.length
    const { metres, place } = nearestPlace(pin)
    landmark.textContent = Math.round(metres) + ' m from ' + place.name
    // The survey updates several times a second. Only announce navigation.
    const arrival = route.selectedOptions[0].text + ' · ' + station.textContent + ' · ' + landmark.textContent
    if (result.textContent !== arrival) result.textContent = arrival
    const underwater = canDive(pin) && dive.checked
    const nearest = near.filter((r) => !underwater || r.animal.fish).sort((a, b) => a.metres - b.metres)[0]
    const toward = nearest && bearing(pin, nearest.at)
    const yaw = heading.value ? direction(Number(heading.value)) : toward?.yaw ?? 0
    sighting.textContent = nearest && toward
      ? nearest.animal.species.replaceAll('-', ' ').replace(/^./u, (x) => x.toUpperCase()) + ' · ' + Math.round(nearest.metres) + ' m ' + toward.name.toLowerCase()
      : 'No ' + (species ? species.toLowerCase() + ' ' : underwater ? 'fish ' : '') + 'reports within ' + c.close + ' m'
    heading.options[0].text = nearest ? 'Face nearest' : 'Auto · north'
    depth.hidden = !canDive(pin)
    view.hidden = !frame || !withinSkiffBoundary(pin)
    note.textContent = age === undefined
      ? 'Same light and weather. Wildlife can differ.'
      : 'Replays this walker’s visit. Orbit to look around or press Play to see what happens next.'
    if (frame && !view.hidden) {
      const aim = heading.value ? undefined : focusOn(frame, nearest)
      view.href = pinLink(location.href, pin, yaw, dive.checked, frame.hour, frame.rain, frame.time, aim, age)
    }
    else view.removeAttribute('href')
    return { points, yaw }
  }
}
