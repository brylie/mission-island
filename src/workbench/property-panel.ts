import { propertySizes } from '../assets/geometry/workbench-properties'
import type { Point } from '../world'
import { boundary, centre, contains, properties, type Survey } from './property-survey'
import { clampMapPoint, landscapeMapSize, maxMapZoom, pointOnMap } from './landscape-map-projection'
import { paintProperty } from './property-paint'
import type { MapView } from './landscape-map-projection'

const half = 0.5
const fill = 0.72
const decimals = 1
const metres = (n: number) => Number(n.toFixed(decimals))
const area = (n: number) => metres(n) + ' m²'

export function createPropertyPanel(events: AddEventListenerOptions, refocus: (point: Point, view: MapView) => void) {
  const picker = document.querySelector<HTMLSelectElement>('#property-select')!
  const info = document.getElementById('property-info')!
  const help = document.getElementById('landscape-map-help')!
  const announcement = document.getElementById('property-announcement')!
  const note = document.getElementById('property-note')!
  const fit = document.getElementById('property-fit')!
  const move = document.querySelector<HTMLInputElement>('#property-move')!
  let selected: typeof propertySizes[number] = propertySizes[0]
  let plot = boundary(selected)!
  let data: Survey | undefined
  let worker: Worker | undefined
  let revision = 0
  let dirty = false
  for (const site of propertySizes) picker.add(new Option(site.name + (centre(site) ? '' : ' · try a site'), site.id))

  function render(result: Survey) {
    data = result
    dirty = true
    const { footprint, usable, patch, neighbours } = result
    const dimensions = patch ? metres(patch.w) + ' × ' + metres(patch.d) + ' m' : 'None'
    info.textContent = area(footprint) + ' mapped footprint · ≈' + area(usable) + ' open'
    note.textContent = 'Largest open rectangle · ' + dimensions
      + (neighbours.length ? ' · Overlap with ' + neighbours.map((n) => n.site.name).join(', ') : '')
  }

  function describeMode() {
    const size = document.getElementById('property-size')!.textContent
    announcement.textContent = selected.name + ' · ' + size + (move.checked ? ' · Trial placement active. ' : '. ')
    help.textContent = move.checked
      ? 'Click or press Enter to move the trial. Clear the checkbox to stop moving it.'
      : 'Click a plot or press Enter to select it. Drag to pan. Scroll to zoom.'
  }

  function measure() {
    data = undefined
    dirty = true
    info.textContent = 'Measuring open ground…'
    note.textContent = ''
    if (!worker) {
      worker = new Worker(new URL('./property-worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (event: MessageEvent<{ revision: number, survey: Survey }>) => {
        if (event.data.revision === revision) render(event.data.survey)
      }
      worker.onerror = () => {
        info.textContent = 'Survey unavailable. Choose a property to retry.'
        worker?.terminate()
        worker = undefined
      }
    }
    worker.postMessage({ site: selected, at: plot, revision: ++revision })
  }

  function frame() {
    const zoom = Math.min(maxMapZoom, fill * Math.min(landscapeMapSize.width / plot.w, landscapeMapSize.height / plot.d))
    const { u, v } = pointOnMap(plot)
    const corner = clampMapPoint({ u: u - half / zoom, v: v - half / zoom }, 1 - 1 / zoom)
    refocus({ x: plot.x, z: plot.z }, { ...corner, zoom })
  }

  function choose(id: string, trial?: Point) {
    selected = propertySizes.find((s) => s.id === id)!
    picker.value = selected.id
    const anchor = centre(selected)
    plot = boundary(selected, trial ?? anchor ?? plot)!
    move.checked = Boolean(trial || !anchor)
    const kind = move.checked ? 'Trial' : 'Proposed'
    const size = kind + ' · ' + plot.w + ' × ' + plot.d + ' m · ' + area(plot.w * plot.d)
    document.getElementById('property-size')!.textContent = size
    describeMode()
    measure()
    frame()
  }

  picker.addEventListener('change', () => choose(picker.value), events)
  fit.addEventListener('click', frame, events)
  move.addEventListener('change', () => {
    if (!move.checked && centre(selected)) choose(selected.id)
    else describeMode()
  }, events)
  return {
    show() { choose(picker.value, move.checked ? plot : undefined) },
    preset(id: string) {
      if (!propertySizes.some((site) => site.id === id)) return false
      picker.value = id
      move.checked = false
      return true
    },
    inspect(point: Point) {
      if (move.checked) choose(selected.id, point)
      else {
        const matches = properties.filter((p) => contains(p, point))
        const next = matches.find((p) => p.site.id !== selected.id) ?? matches[0]
        if (next) choose(next.site.id)
        return Boolean(next)
      }
      return true
    },
    paint(this: void, ctx: CanvasRenderingContext2D, view: MapView) {
      paintProperty(ctx, view, plot, data)
      dirty = false
    },
    get dirty() { return dirty },
    dispose() { worker?.terminate() },
  }
}
