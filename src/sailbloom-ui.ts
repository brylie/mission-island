import type { ClientMessage, Snapshot } from './protocol'
import { arrangements, type Design } from './yard'
import { newBook, openingAt, sails, type PetalMove } from './sailbloom'
import { paper } from './assets/geometry/sailbloom'
import './sailbloom.css'

const full = Math.PI + Math.PI
const half = 0.5
const icon = 112
const radius = 48
const quarter = 0.25
type Side = 'left' | 'right' | 'show'

// Keep the sign of the preferred light readable on the smallest card.
function sign(pen: CanvasRenderingContext2D, dusk: number) {
  const inset = 0.79
  const size = 0.43
  const core = 0.44
  const corner = radius * inset
  const halo = radius * size
  const sun = halo * core
  const rays = 8
  pen.save()
  pen.translate(corner, -corner)
  pen.fillStyle = dusk ? '#263c57' : '#fff3cb'
  pen.beginPath()
  pen.arc(0, 0, halo, 0, full)
  pen.fill()
  pen.fillStyle = dusk ? '#fff1be' : '#ad4b19'
  pen.beginPath()
  pen.arc(0, 0, dusk ? sun + sun * half : sun, 0, full)
  pen.fill()
  if (dusk) {
    pen.fillStyle = '#263c57'
    pen.beginPath()
    pen.arc(sun, -sun * half, sun + sun * half, 0, full)
    pen.fill()
  }
  else {
    for (let i = 0; i < rays; i++) {
      pen.rotate(full / rays)
      pen.fillRect(-sun * quarter, sun * (1 + quarter), sun * half, sun * half)
    }
  }
  pen.restore()
}

function drawSail(id: number) {
  const shape = sails[id]
  const image = document.createElement('canvas')
  image.width = image.height = icon
  image.setAttribute('aria-hidden', 'true')
  const pen = image.getContext('2d')!
  pen.translate(icon * half, icon * half)
  const [ink, centre, shade] = paper.paints[shape.tint]
  const leaves = paper.shells[shape.cut]
  const width = shape.cut ? radius * quarter : radius * half
  for (const layer of [1, paper.inner]) {
    pen.save()
    pen.rotate(layer === 1 ? 0 : full * half / leaves)
    pen.scale(layer, layer)
    pen.fillStyle = layer === 1 ? ink : centre
    pen.strokeStyle = shade
    for (let i = 0; i < leaves; i++) {
      pen.rotate(full / leaves)
      pen.beginPath()
      pen.moveTo(0, 0)
      pen.bezierCurveTo(width, -width, width, -radius, 0, -radius)
      pen.bezierCurveTo(-width, -radius, -width, -width, 0, 0)
      pen.fill()
      pen.stroke()
    }
    pen.restore()
  }
  pen.fillStyle = shade
  pen.beginPath()
  pen.arc(0, 0, radius * quarter, 0, full)
  pen.fill()
  pen.fillStyle = paper.eye[shape.light]
  pen.beginPath()
  pen.arc(0, 0, icon * quarter * quarter, 0, full)
  pen.fill()
  sign(pen, shape.light)
  return image
}

export function flowerDrawer(dialog: HTMLDialogElement, send: (msg: ClientMessage) => void, zoom: (d?: Design) => void) {
  const get = <T extends HTMLElement = HTMLElement>(key: string) => dialog.querySelector<T>('[data-flower=' + key + ']')!
  const open = get<HTMLButtonElement>('open'), back = get('back'), choices = get('choices')
  const grow = get<HTMLButtonElement>('grow'), hint = get('hint')
  const sides: Side[] = ['left', 'right', 'show']
  const places = sides.map((id) => get<HTMLButtonElement>(id))
  const verbs = ['Left flower', 'Right flower', 'On show']
  let bar: Design | undefined
  let book = newBook()
  let retry = ''
  let key = ''
  let side: Side = 'left'
  let active = false
  let now = 0
  function ask(action: PetalMove['action'], id: number) {
    if (retry) {
      retry = ''
      key = ''
      refresh()
    }
    send({ type: 'sailbloom', move: { page: book.page, id, action } })
  }
  const cards = sails.map(({ name, id }) => {
    const card = document.createElement('button')
    card.append(drawSail(id), name)
    card.onclick = () => ask(side, id)
    choices.append(card)
    return card
  })
  function refresh() {
    const stage = Math.floor(openingAt(book, now) / quarter)
    const next = [side, book.page, stage, Number(active)].join('/')
    if (!active || key === next) return
    key = next
    const growing = !!book.bud
    const from = [book.byLeft, book.byRight, undefined]
    places.forEach((place, i) => {
      const id = book[sides[i]]
      const by = from[i]
      const text = by === undefined ? verbs[i] : (i ? 'Right' : 'Left') + ' · Crew ' + (by + 1)
      place.replaceChildren(drawSail(id), text)
      place.setAttribute('aria-label', text + ' · ' + sails[id].name)
      place.setAttribute('aria-pressed', String(side === sides[i]))
      place.disabled = growing
    })
    cards.forEach((card, i) => {
      card.disabled = growing
      card.hidden = !book.kept.includes(i)
      card.setAttribute('aria-pressed', String(i === book[side]))
    })
    grow.disabled = growing || book.left === book.right
    grow.textContent = growing ? 'Growing…' : 'Grow together'
    if (retry) hint.textContent = retry
    else if (growing) hint.textContent = stage < 1 ? 'A curl in the soil' : 'Look for a new flower in the middle'
    else if (book.left === book.right) hint.textContent = 'Pick two different flowers'
    else if (side === 'show') hint.textContent = 'Pick a favourite for the middle'
    else hint.textContent = sails[book.show].name
  }
  function toggle(value: boolean) {
    active = value
    retry = ''
    key = ''
    dialog.classList.toggle('flower-book', active)
    zoom(active ? bar : undefined)
    if (active) {
      refresh()
      places[0].focus()
    }
    else if (dialog.open) open.focus()
  }
  open.onclick = () => {
    side = 'left'
    toggle(true)
  }
  back.onclick = () => toggle(false)
  places.forEach((place, i) => {
    place.onclick = () => {
      side = sides[i]
      refresh()
    }
  })
  grow.onclick = () => ask('grow', book.left)
  return {
    active: () => active,
    rejected(text: string) {
      retry = text
      hint.textContent = retry
    },
    close() { if (active) toggle(false) },
    update(state: Snapshot, selecting: boolean) {
      const garden = state.greenLife?.garden
      bar = arrangements(garden).find((d) => d.id === 'petals')
      open.hidden = !bar || selecting
      now = state.islandTime
      book = garden?.flowers ?? newBook()
      if (!active) return
      if (!bar) return toggle(false)
      zoom(bar)
      if (book.bud && side === 'show') side = 'left'
      refresh()
    },
  }
}
