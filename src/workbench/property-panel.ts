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
  const sizeLine = document.getElementById('property-size')!
  const move = document.querySelector<HTMLInputElement>('#property-move')!
  let selected: typeof propertySizes[number] = propertySizes[0]
  let plot = boundary(selected)!
  let data: Survey | undefined
  let worker: Worker | undefined
  let measuring = false
  let waiting = false
  let dirty = false
  let open = false
  // Choosing a plot moves the map cursor to its centre. Remember the spot that
  // was picked, so Enter keeps stepping through the plots under it.
  let picked: Point | undefined
  for (const site of propertySizes) picker.add(new Option(site.name + (centre(site) ? '' : ' · try a site'), site.id))

  function render(result: Survey) {
    data = result
    dirty = true
    const { footprint, usable, patch, neighbours } = result
    const dimensions = patch ? metres(patch.w) + ' × ' + metres(patch.d) + ' m' : 'None'
    info.textContent = area(footprint) + ' mapped footprint · ≈' + area(usable) + ' open'
    note.textContent = 'Largest open rectangle · ' + dimensions
      + (neighbours.length ? ' · Overlap with ' + neighbours.map((n) => n.site.name).join(', ') : '')
    announce()
  }

  // One status region, rendered before Properties opens, carries the whole result.
  // A survey can finish after the designer leaves. Keep it quiet then.
  function announce() {
    if (!open) return
    announcement.textContent = [selected.name, sizeLine.textContent, info.textContent, note.textContent].filter(Boolean).join('. ')
  }

  function describeMode() {
    const kind = move.checked ? 'Trial' : centre(selected) ? 'Proposed' : 'Trial · not moving'
    sizeLine.textContent = kind + ' · ' + plot.w + ' × ' + plot.d + ' m · ' + area(plot.w * plot.d)
    announce()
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
      worker.onmessage = (event: MessageEvent<{ survey: Survey }>) => {
        measuring = false
        // Skip a result the designer has already moved on from.
        if (waiting) request()
        else render(event.data.survey)
      }
      worker.onerror = () => {
        info.textContent = 'Survey unavailable. Press Fit plot to retry.'
        announce()
        worker?.terminate()
        worker = undefined
        measuring = waiting = false
      }
    }
    request()
  }

  // Only the latest choice waits, so quick moves never queue old surveys.
  function request() {
    waiting = measuring
    if (measuring) return
    measuring = true
    worker!.postMessage({ site: selected, at: plot })
  }

  function frame() {
    const zoom = Math.min(maxMapZoom, fill * Math.min(landscapeMapSize.width / plot.w, landscapeMapSize.height / plot.d))
    const { u, v } = pointOnMap(plot)
    const corner = clampMapPoint({ u: u - half / zoom, v: v - half / zoom }, 1 - 1 / zoom)
    refocus({ x: plot.x, z: plot.z }, { ...corner, zoom })
  }

  function choose(id: string, trial?: Point) {
    picked = undefined
    selected = propertySizes.find((s) => s.id === id)!
    picker.value = selected.id
    const anchor = centre(selected)
    plot = boundary(selected, trial ?? anchor ?? plot)!
    move.checked = Boolean(trial || !anchor)
    measure()
    describeMode()
    frame()
  }

  picker.addEventListener('change', () => choose(picker.value), events)
  fit.addEventListener('click', () => {
    if (!worker) measure()
    frame()
  }, events)
  move.addEventListener('change', () => {
    if (!move.checked && centre(selected)) choose(selected.id)
    else describeMode()
  }, events)
  return {
    show() {
      open = true
      choose(picker.value, move.checked ? plot : undefined)
    },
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
        if (!matches.length) return false
        // Step through a stack of overlapping plots, then start again.
        const current = matches.findIndex((p) => p.site.id === selected.id)
        choose(matches[(current + 1) % matches.length].site.id)
      }
      picked = point
      return true
    },
    get picked() { return picked },
    forget() { picked = undefined },
    hide() {
      open = false
      picked = undefined
      announcement.textContent = ''
    },
    paint(this: void, ctx: CanvasRenderingContext2D, view: MapView) {
      paintProperty(ctx, view, plot, data)
      dirty = false
    },
    get dirty() { return dirty },
    dispose() { worker?.terminate() },
  }
}
