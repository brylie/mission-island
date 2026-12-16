import { surveyLayer, type Survey } from './survey-layer'
import { walks } from '../assets/geometry/curiosity'
import { strandsNear } from '../simulation/strand'
import { browseRuns } from '../simulation/browse-runs'
import { coastBounds, boundaryBuoys, buoyBoundaryPoint, coastSegments } from '../terrain'
import { seaGarden } from '../worlds/starter/layout/wildlife'
import { shoalSite } from '../simulation/shoal-walk'
import { meadow } from '../assets/geometry/pasture'
import { starterGullPerches } from '../gull-sites'
import { juniperCenter } from '../juniper-habitat'
import { chart as c } from '../assets/geometry/observer-chart'
import { standingPlants } from '../highwood-standing'
import { canopyRuns } from '../simulation/canopy-flight'
import { driftwoodShallows, offshoreSites, surveyedSchools } from '../simulation/driftwood-school'
import { frogBanks } from '../simulation/alder-marsh'
import { sampleRoad } from '../road-shape'
import { starterRoads } from '../worlds/starter/layout/roads'
import { listeningSites } from '../woodland-sites'
import { distance, type Point } from '../world'
import type { RecordLine } from './wildlife-preview'
import { landscapeMapSize as size, pointInWorld, pointOnMap } from './landscape-map-projection'
import { paintLandscapeMap } from './landscape-map-art'

function atlas() {
  const tile = document.createElement('canvas')
  tile.width = c.resolution
  tile.height = Math.round(tile.width * size.height / size.width)
  const ink = tile.getContext('2d')!
  paintLandscapeMap(ink, true)
  for (const tree of standingPlants()) {
    if (tree.layer !== 'canopy') continue
    const { u, v } = pointOnMap(tree)
    ink.fillStyle = c.forest
    ink.beginPath()
    ink.arc(u * tile.width, v * tile.height, tree.scale * c.dot, 0, c.ratio * Math.PI)
    ink.fill()
  }
  ink.strokeStyle = c.trail
  ink.lineWidth = c.twig
  for (const path of starterRoads) {
    ink.beginPath()
    for (const p of sampleRoad(path)) {
      const { u, v } = pointOnMap(p)
      ink.lineTo(u * tile.width, v * tile.height)
    }
    ink.stroke()
  }
  return tile
}

export function sourceMarks() {
  const sites = listeningSites()
  const b = coastBounds()
  const centre = { x: (b.west + b.east) * c.half, z: (b.south + b.north) * c.half }
  const shores = strandsNear(centre, Math.max(b.east - b.west, b.north - b.south) * Math.SQRT1_2)
  return [
    ...shores.map(({ x, z, key }) => ({ x, z, key: 'shore-' + key, name: 'Shell strand', generated: true })),
    { ...juniperCenter, key: 'Juniper Hollow', name: 'Hollow centre', generated: false },
    ...meadow.flock.map((p, i) => ({ ...p, key: 'ewe' + i, name: p.name + ' · start', generated: false })),
    ...starterGullPerches.map((p, i) => ({ ...p, key: 'pier' + i, name: 'Gull post', generated: false })),
    ...canopyRuns(sites).map(({ centre, key }) => ({ ...centre, key: 'canopy-' + key, name: 'Canopy candidate', generated: true })),
    ...browseRuns().map((p) => ({ x: p.x, z: p.z, key: p.id, name: 'Browse run · shelter', generated: true })),
    ...sites.map((p) => ({ ...p, key: p.id, name: 'Woodland patch', generated: p.id.startsWith('wild-') })),
    ...[driftwoodShallows, ...offshoreSites].map((p, i) => ({ ...p, key: i ? 'shelf' + (i - 1) : 'driftwood', name: 'School origin', generated: surveyedSchools.some((s) => s === p) })),
    ...frogBanks.map((p) => ({ ...p, key: '', name: 'Frog refuge', generated: false })),
  ]
}

const reserved = [driftwoodShallows, ...offshoreSites]
export function seaMarks(at: Point) {
  const { span, radius, wake } = seaGarden
  const cx = Math.floor(at.x / span), cz = Math.floor(at.z / span)
  const sites = []
  for (let x = cx - radius; x <= cx + radius; x++) {
    for (let z = cz - radius; z <= cz + radius; z++) {
      const spot = shoalSite(x, z, reserved)
      if (spot && distance(at, spot.site) < wake) sites.push({ ...spot.site, key: 'tide' + spot.key, name: 'Sea pocket', generated: true })
    }
  }
  return sites
}

export function homeMark(marks: ReturnType<typeof sourceMarks>, { id, origin, home }: RecordLine['animal']) {
  if (home) return { ...home, name: origin === 'Generated strand' ? 'Shell strand' : 'Sea pocket' }
  const key = origin === 'Juniper Hollow' ? origin : id.split('/')[0]
  return marks.find((m) => m.key && m.key === key)
}

function label(ink: CanvasRenderingContext2D, p: Point, name: string) {
  ink.lineWidth = c.rule
  ink.strokeStyle = c.ink
  ink.strokeText(name, p.x, p.z)
  ink.fillStyle = c.paper
  ink.fillText(name, p.x, p.z)
}

function symbols(ink: CanvasRenderingContext2D, screen: (p: Point) => Point) {
  function circle(p: Point, r: number, fill: string, edge: string, width = 1) {
    ink.beginPath()
    ink.arc(p.x, p.z, r, 0, Math.PI * c.ratio)
    ink.fillStyle = fill
    ink.fill()
    ink.lineWidth = width
    ink.strokeStyle = edge
    ink.stroke()
  }
  function drawTracks(w: number, h: number, zoom: number, rows: RecordLine[], selected: string, trails: boolean) {
    const hits: { p: Point, lines: RecordLine[] }[] = []
    for (const row of rows) {
      const p = screen(row.animal)
      if (trails && row.path.length) {
        ink.beginPath()
        for (const mark of row.path) {
          const q = screen(mark)
          ink.lineTo(q.x, q.z)
        }
        ink.lineWidth = selected === row.animal.id ? c.rule : c.line
        ink.strokeStyle = row.present ? c.trail : c.faint
        ink.stroke()
      }
      if (zoom >= c.jump && row.present) for (const f of row.animal.fish ?? []) circle(screen(f), c.small, c.bank, c.ink)
      if (p.x < -c.margin || p.z < -c.margin || p.x > w + c.margin || p.z > h + c.margin) continue
      const group = hits.find((a) => distance(a.p, p) < (zoom >= c.jump ? c.large : c.cluster))
      if (group) group.lines.push(row)
      else hits.push({ p, lines: [row] })
    }
    for (const { p, lines } of hits) {
      const active = lines.some((r) => r.present)
      const colour = lines.every((r) => r.animal.fish) ? c.bank : c.accent
      circle(p, lines.length > 1 ? c.large : c.radius, active ? colour : c.faint, c.ink, c.line)
      if (lines.length > 1) {
        ink.fillStyle = c.ink
        ink.fillText(String(lines.length), p.x, p.z)
      }
    }
    const chosen = rows.find((r) => r.animal.id === selected)
    if (chosen) highlight(chosen, trails)
    return hits
  }
  function highlight(row: RecordLine, trails: boolean) {
    const p = screen(row.animal)
    if (trails && row.path.length) {
      ink.beginPath()
      for (const mark of row.path) {
        const q = screen(mark)
        ink.lineTo(q.x, q.z)
      }
      ink.lineWidth = c.radius
      ink.strokeStyle = c.ink
      ink.stroke()
      ink.lineWidth = c.rule
      ink.strokeStyle = c.accent
      ink.stroke()
    }
    const first = screen(row.first)
    circle(first, c.dot, c.paper, c.ink, c.line)
    label(ink, { x: first.x, z: first.z - c.margin }, 'First seen')
    if (distance(first, p) < c.halo) {
      circle(first, c.halo + c.rule, 'transparent', c.paper, c.line)
    }
    circle(p, c.halo, c.ink, c.paper, c.line)
    circle(p, row.animal.fish ? c.dot : c.ring, row.present ? row.animal.fish ? c.bank : c.accent : c.faint, c.ink)
    const previous = row.path.findLast((a) => distance(screen(a), p) > c.ring)
    if (previous && row.present) {
      const q = screen(previous)
      ink.save()
      ink.translate(p.x, p.z)
      ink.rotate(Math.atan2(p.z - q.z, p.x - q.x))
      ink.fillStyle = c.ink
      ink.beginPath()
      ink.moveTo(c.radius, 0)
      ink.lineTo(-c.dot, c.dot)
      ink.lineTo(-c.dot, -c.dot)
      ink.fill()
      ink.restore()
    }
  }
  return { circle, drawTracks }
}

function drawWalks(ink: CanvasRenderingContext2D, screen: (p: Point) => Point, zoom: number) {
  for (const place of Object.values(walks)) {
    const p = screen(place)
    ink.beginPath()
    ink.moveTo(p.x, p.z - c.ring)
    ink.lineTo(p.x + c.radius, p.z)
    ink.lineTo(p.x, p.z + c.ring)
    ink.lineTo(p.x - c.radius, p.z)
    ink.closePath()
    ink.fillStyle = c.accent
    ink.fill()
    ink.lineWidth = c.line
    ink.strokeStyle = c.ink
    ink.stroke()
    if (zoom >= c.jump) label(ink, { x: p.x, z: p.z + c.margin }, place.name)
  }
}

function drawLabels(ink: CanvasRenderingContext2D, screen: (p: Point) => Point, zoom: number, w: number, h: number, excursions: boolean) {
  const diamonds = excursions ? Object.values(walks).map(screen) : []
  for (const [name, x, z] of c.labels) {
    if (zoom < c.detail && (name === 'Pinewoods' || name === 'Harbour' || name === 'Juniper Hollow')) continue
    const p = screen({ x, z })
    if (p.x < 0 || p.x > w || p.z < 0 || p.z > h || zoom >= c.fine) continue
    const at = { x: Math.min(w - c.drift, p.x), z: p.z - c.drift }
    const width = ink.measureText(name).width * c.half + c.radius
    if (diamonds.some((d) => Math.abs(d.x - at.x) < width && Math.abs(d.z - at.z) < c.label + c.ring)) at.z -= c.margin
    label(ink, at, name)
  }
}

export function observerMap(canvas: HTMLCanvasElement, marks: ReturnType<typeof sourceMarks>, pick: (p: Point, lines: RecordLine[]) => void, moved: () => void) {
  const boundary = Array.from({ length: coastSegments }, (_, i) => buoyBoundaryPoint(i * c.ratio * Math.PI / coastSegments))
  const tile = atlas(), ink = canvas.getContext('2d')!
  const home = pointInWorld(c.half, c.half)
  let centre = home, zoom = 1, scale = 1, w = 1, h = 1
  const screen = (p: Point) => ({ x: w * c.half + (p.x - centre.x) * scale, z: h * c.half - (p.z - centre.z) * scale })
  const world = (x: number, y: number) => ({ x: centre.x + (x - w * c.half) / scale, z: centre.z - (y - h * c.half) / scale })
  let hits: { p: Point, lines: RecordLine[] }[] = []
  const { circle, drawTracks } = symbols(ink, screen)
  const survey = surveyLayer(ink, screen)
  function drawBoundary() {
    ink.save()
    ink.strokeStyle = c.bank
    ink.lineWidth = c.twig
    ink.setLineDash([c.radius, c.dot])
    ink.beginPath()
    for (const point of boundary) {
      const q = screen(point)
      ink.lineTo(q.x, q.z)
    }
    ink.closePath()
    ink.stroke()
    ink.restore()
    for (const buoy of boundaryBuoys) {
      const p = screen(buoy)
      circle(p, c.small, c.buoy, c.ink)
    }
  }
  function drawRuns() {
    for (const { run } of browseRuns()) {
      ink.beginPath()
      for (const point of run) {
        const p = screen(point)
        ink.lineTo(p.x, p.z)
      }
      ink.strokeStyle = '#ffdb91'
      ink.lineWidth = c.line
      ink.stroke()
    }
  }
  function draw(rows: RecordLine[], selected: string, pin: Point, walkers: Point[], habitat: boolean, trails: boolean, excursions = false, overlay?: Survey) {
    w = canvas.clientWidth
    h = canvas.clientHeight
    const dpr = Math.min(devicePixelRatio, c.ratio)
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ink.setTransform(dpr, 0, 0, dpr, 0, 0)
    scale = Math.min(w / size.width, h / size.height) * c.inset * zoom
    ink.fillStyle = c.sea
    ink.fillRect(0, 0, w, h)
    const corner = screen(pointInWorld(0, 0))
    ink.drawImage(tile, corner.x, corner.z, size.width * scale, size.height * scale)
    ink.lineJoin = 'round'
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    ink.font = '600 ' + c.label + 'px system-ui'
    drawBoundary()
    if (habitat) drawRuns()
    if (habitat) for (const m of marks) {
      const p = screen(m)
      if (m.generated) circle(p, zoom > c.detail ? c.dot : c.small, c.shadow, c.generated)
      else {
        ink.strokeStyle = c.paper
        ink.lineWidth = c.line
        ink.strokeRect(p.x - c.dot, p.z - c.dot, c.dot * c.ratio, c.dot * c.ratio)
      }
    }
    drawLabels(ink, screen, zoom, w, h, excursions)
    for (const walker of walkers) circle(screen(walker), c.close * scale, '#c6ffe019', '#ffffff96')
    if (excursions) drawWalks(ink, screen, zoom)
    const focus = screen(pin)
    circle(focus, c.halo, 'transparent', c.paper, c.line)
    circle(focus, c.small, c.paper, c.ink)
    hits = drawTracks(w, h, zoom, rows, selected, trails)
    survey.draw(pin, overlay)
    const chosen = rows.find((r) => r.animal.id === selected)
    const home = chosen && homeMark(marks, chosen.animal)
    if (home && zoom >= c.jump) {
      const q = screen(home)
      ink.strokeStyle = c.accent
      ink.lineWidth = c.line
      ink.strokeRect(q.x - c.large, q.z - c.large, c.large * c.ratio, c.large * c.ratio)
      label(ink, { x: q.x, z: q.z + c.margin }, home.name)
    }
    const baseline = w < c.resolution / c.rule ? h - c.drift : h - c.edge
    const metres = c.ruler.find((m) => m * scale <= c.rulerWidth) ?? 1
    ink.fillStyle = c.paper
    ink.fillRect(c.margin, baseline, metres * scale, c.line)
    label(ink, { x: c.margin + metres * scale * c.half, z: baseline - c.edge }, metres + ' m')
    label(ink, { x: w - c.margin, z: c.margin }, '↑ N')
  }
  function focus(p: Point, factor = zoom) {
    centre = p
    zoom = Math.max(1, Math.min(c.zoom, factor))
  }
  function enlarge(factor: number, x = w * c.half, z = h * c.half) {
    moved()
    const anchor = world(x, z), old = zoom
    focus(centre, zoom * factor)
    focus({ x: anchor.x + (centre.x - anchor.x) * old / zoom, z: anchor.z + (centre.z - anchor.z) * old / zoom })
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    enlarge(c.wheel ** -Math.sign(e.deltaY), e.offsetX, e.offsetY)
  }
  let drag: { x: number, y: number, from: Point } | undefined
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.offsetX, y: e.offsetY, from: centre }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    moved()
    centre = { x: drag.from.x - (e.offsetX - drag.x) / scale, z: drag.from.z + (e.offsetY - drag.y) / scale }
  }
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.offsetX - drag.x, e.offsetY - drag.y) < c.drag) {
      const p = { x: e.offsetX, z: e.offsetY }
      const hit = hits.sort((a, b) => distance(p, a.p) - distance(p, b.p))[0]
      const station = survey.hit(p)
      if (station) pick(station, [])
      else pick(world(p.x, p.z), hit && distance(hit.p, p) < c.touch ? hit.lines : [])
    }
    drag = undefined
  }
  canvas.onpointercancel = () => {
    drag = undefined
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Enter') pick(centre, [])
    else if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      moved()
      centre = world(w * c.half + c.drift * (Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')), h * c.half + c.drift * (Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')))
    }
  }
  return { draw, focus, enlarge, fit: () => focus(home, 1) }
}
