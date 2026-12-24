import './yard.css'
import { flowerDrawer } from './sailbloom-ui'
import { patio, yard } from './assets/geometry/yard'
import { pathStart, patios, plotFor, type Plot } from './garden-sites'
import { coins, lampSold, stockDay } from './workshop'
import { greenInteractions } from './green-life'
import { printStock, stockPicture } from './stock-pictures'
import { arrangements, available, belonging, flatWeave, layout, shelfFor, snap, storage, yardCentre, type Design, type Furnishing } from './yard'
import { changeProblem } from './yard-space'
import type { ClientMessage, Player, ServerMessage, Snapshot } from './protocol'
import type { createRenderer } from './scene'
import { crewHomes, type Point } from './world'

type Planner = ReturnType<typeof createRenderer>['planner']
const half = 0.5
const one = 1
const directions = ['north', 'east', 'south', 'west']
const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }

const scrollPage = 0.83

function shelfScroll(container: HTMLElement, more: HTMLElement) {
  function page() {
    const across = container.scrollWidth > container.clientWidth
    const size = across ? container.clientWidth : container.clientHeight
    const end = (across ? container.scrollWidth : container.scrollHeight) - size
    const back = (across ? container.scrollLeft : container.scrollTop) >= end - one
    more.hidden = end <= one
    const label = across ? (back ? '← Start' : 'More →') : (back ? 'Top ↑' : 'More ↓')
    if (more.textContent !== label) more.textContent = label
    return { across, size, back }
  }
  more.onclick = () => {
    const { across, size, back } = page()
    if (back) container.scrollTo(0, 0)
    else container.scrollBy(across ? size * scrollPage : 0, across ? 0 : size * scrollPage)
  }
  container.onscroll = page
  new ResizeObserver(() => requestAnimationFrame(page)).observe(container)
}

function shelf(container: HTMLElement, plot: Plot, choose: (item: Furnishing) => void) {
  container.replaceChildren()
  let picked: HTMLButtonElement | undefined
  const tiles = shelfFor(plot).map((item) => {
    const button = document.createElement('button')
    button.dataset.piece = item.id
    const name = document.createElement('span')
    name.textContent = item.name
    const note = document.createElement('small')
    button.title = item.hint
    button.setAttribute('aria-label', item.name)
    button.append(stockPicture(item.id), name, note)
    button.onclick = () => choose(item)
    container.append(button)
    return { button, item, note }
  })
  return (state: Snapshot, active?: Furnishing) => {
    for (const { button, item, note } of tiles) {
      const owned = available(state.greenLife, item, plot.home)
      const entry = belonging(storage(state.greenLife, plot.home), item.id)
      const locked = !owned
      if (button.disabled !== locked) button.disabled = locked
      if (item === active) picked = button
      const pressed = String(active === item)
      if (button.ariaPressed !== pressed) button.ariaPressed = pressed
      const sold = plot.home !== undefined && item.id === 'glow' && lampSold(state.greenLife, stockDay(state.islandTime))
      const price = item.price ? 'Kit · ' + coins(item.price) : item.hint
      const status = owned ? (entry?.at ? 'Placed' : 'In storage') : sold ? price + ' · Next dawn' : price
      button.classList.toggle('placed', !!entry?.at)
      if (note.textContent !== status) {
        note.textContent = status
        button.ariaDescription = status
      }
    }
    // Let another Enter start again after a cancel, a save or a lost edit.
    if (!active && picked) {
      picked.focus()
      picked = undefined
    }
  }
}

function describe(surface: HTMLElement, label: string) {
  if (surface.ariaLabel !== label) surface.ariaLabel = label
}

function outline(pointer: HTMLElement, selected: Design, blocked: boolean) {
  const { col, row, cols, rows, turn } = selected
  pointer.classList.toggle('blocked', blocked)
  pointer.style.left = 'calc(' + col + ' * var(--pitch))'
  pointer.style.bottom = 'calc(' + row + ' * var(--rise))'
  pointer.style.width = 'calc(' + cols + ' * var(--pitch))'
  pointer.style.height = 'calc(' + rows + ' * var(--rise))'
  pointer.dataset.face = directions[turn]
  return 'Column ' + (col + one) + ', row ' + (row + one) + ', facing ' + directions[turn]
}

export function gardenDrawer(dialog: HTMLDialogElement, view: () => Planner | undefined, send: (msg: ClientMessage) => void, localId: () => number) {
  const get = <T extends HTMLElement = HTMLElement>(key: string) => dialog.querySelector<T>('[data-yard=' + key + ']')!
  const surface = get('lawn')
  const border = get('outline')
  const pointer = get('selection')
  const hint = get('status')
  const name = get('name')
  const put = get<HTMLButtonElement>('place')
  const store = get<HTMLButtonElement>('store')
  const turn = get<HTMLButtonElement>('turn')
  const cancel = get<HTMLButtonElement>('cancel')
  const dyes = get('colours')
  const bank = get('bank')
  const care = get<HTMLButtonElement>('care')
  let plot: Plot = yard
  shelfScroll(get('stock'), get('more'))
  let showStock: ReturnType<typeof shelf>
  const model = planSession(surface, view, () => plot, draw)
  const flowers = flowerDrawer(dialog, send, (bar) => view()?.zoom(bar))
  const samples = yard.colours.map((dye, index) => {
    const button = document.createElement('button')
    button.title = dye.label
    button.setAttribute('aria-label', dye.label)
    button.style.setProperty('--swatch', dye.paint)
    button.onclick = () => model.colour(index)
    dyes.append(button)
    return button
  })
  border.style.setProperty('--path', String(pathStart))
  border.style.setProperty('--clear', String(patio.pathColumns))
  function showCare(state: Snapshot, selected?: Design) {
    const { home } = plot
    const tending = document.activeElement === care
    care.hidden = home === undefined || !!selected || !!state.greenLife?.rooms[home].patio?.painted
    flowers.update(state, !!selected || home !== undefined)
    surface.tabIndex = flowers.active() ? -1 : 0
    if (tending && care.hidden) surface.focus({ preventScroll: true })
  }
  function draw(state: Snapshot, selected: Design | undefined, version: number, status: string) {
    const { home } = plot
    showCare(state, selected)
    const item = selected && shelfFor(plot).find((s) => s.id === selected.id)
    showStock(state, item)
    const balance = 'Crew · ' + coins(state.crewCoins)
    if (bank.textContent !== balance) bank.textContent = balance
    const error = selected ? changeProblem(state, { id: selected.id, version, at: selected }, plot) : ''
    const label = selected && item ? item.name + ' · ' + selected.paint.label : ''
    if (name.textContent !== label) name.textContent = label
    const idle = home === undefined ? 'Pick from the shelf or the grass · Moving things is free' : 'Pick from storage or the patio · Keep the middle path clear'
    const action = status || error || (selected ? 'Drag or use arrows · R turns · Enter on layout places · Esc cancels' : idle)
    if (hint.textContent !== action) hint.textContent = action
    // Disabling a focused action would send the next arrow or Escape outside the editor.
    const focused = document.activeElement
    turn.hidden = put.hidden = cancel.hidden = !selected
    put.disabled = !!error
    store.hidden = !selected || !belonging(storage(state.greenLife, home), selected.id)?.at
    const pinned = !!selected && !store.hidden && !!changeProblem(state, { id: selected.id, version, at: null }, plot)
    store.disabled = pinned
    pointer.hidden = !selected
    dyes.hidden = !selected
    // Leave the actual chair under a visitor. Only the outline can move
    // while removing the committed piece would be unsafe.
    view()?.preview(pinned ? undefined : selected)
    if (!selected) return describe(surface, get('title').textContent + ' layout')
    const spot = outline(pointer, selected, !!error)
    describe(surface, spot)
    put.title = error || spot
    if ((focused === put && put.disabled) || (focused === store && pinned)) surface.focus({ preventScroll: true })
    samples.forEach((s, i) => {
      const pressed = String(i === selected.colour)
      if (s.ariaPressed !== pressed) s.ariaPressed = pressed
    })
  }
  const commit = (pack: boolean) => {
    const decision = model.decision(pack)
    if (decision) send({ type: 'arrange', decision, home: plot.home })
  }
  care.onclick = () => send({ type: 'interact', choice: { action: 'touch-up', subject: plot.home } })
  put.onclick = () => commit(false)
  store.onclick = () => commit(true)
  turn.onclick = () => model.turn()
  cancel.onclick = () => model.clear('')
  get('done').onclick = () => dialog.close()
  dialog.onclose = () => {
    flowers.close()
    view()?.open()
    model.clear('')
    view()?.preview()
  }
  dialog.onkeydown = (event) => {
    if (flowers.active() && event.code === 'Escape') {
      flowers.close()
      event.preventDefault()
      return
    }
    if (event.ctrlKey || event.metaKey || event.altKey || !model.selected()) return
    const move = moves[event.code]
    if (move) model.nudge(...move)
    else if (event.code === 'KeyR') model.turn()
    else if (event.code === 'Escape') model.clear('')
    else if (event.code === 'Enter' && event.target === surface) put.click()
    else return
    event.preventDefault()
  }
  return {
    dialog,
    receipt: (text: string) => {
      if (dialog.open) get('receipt').textContent = text
    },
    open(state: Snapshot) {
      const player = state.players.find((p) => p.id === localId())
      const area = player && greenInteractions(state, player).find((o) => o.action === 'plan-yard')
      if (!area) return
      plot = plotFor(area.subject)
      const cottage = plot.home === undefined ? undefined : crewHomes[plot.home]
      const title = cottage ? cottage.name + ' patio' : 'Shared lawn'
      get('title').textContent = title
      get('receipt').textContent = ''
      dialog.setAttribute('aria-label', 'Arrange ' + title)
      care.textContent = plot.home === undefined ? '' : 'Touch up the ' + patios[plot.home].motif
      showStock = shelf(get('stock'), plot, (item) => model.pick(item))
      border.classList.toggle('patio', !!cottage)
      border.style.setProperty('--cols', String(plot.columns))
      border.style.setProperty('--rows', String(plot.rows))
      dialog.showModal()
      view()?.open(surface, plot)
      model.update(state)
      model.clear('')
      printStock(dialog)
    },
    update(state: Snapshot, player: Player) {
      if (!dialog.open) return
      if (!greenInteractions(state, player).some((o) => o.action === 'plan-yard' && o.subject === plot.home)) return dialog.close()
      model.update(state)
    },
    result(message: Extract<ServerMessage, { type: 'yard-result' }>) {
      if (flowers.active() && !message.saved) flowers.rejected(message.text)
      else if (dialog.open) model.clear(message.text)
    },
  }
}

// Try a free spot by the boards before asking a new owner to move anything.
function firstSpot(state: Snapshot, item: Furnishing, version: number, plot: Plot) {
  if (plot.home === undefined) return snap(item, yardCentre)
  const [cols, rows] = item.span
  const base = { col: 0, row: 0, turn: 0, colour: item.colour }
  for (let row = 0; row <= plot.rows - rows; row++) {
    for (let col = 0; col <= plot.columns - cols; col++) {
      const at = { ...base, col, row }
      if (!changeProblem(state, { id: item.id, version, at }, plot)) return at
    }
  }
  return base
}

type Draw = (state: Snapshot, selected: Design | undefined, version: number, status: string) => void

function planSession(surface: HTMLElement, view: () => Planner | undefined, area: () => Plot, draw: Draw) {
  let world: Snapshot | undefined
  let selected: Design | undefined
  let version = 0
  let note = ''
  let dragging = false
  function redraw() {
    if (world) draw(world, selected, version, note)
  }
  function change(piece?: Design, status = '') {
    selected = piece
    note = status
    redraw()
  }
  const catalogue = (id: string) => shelfFor(area()).find((p) => p.id === id)!
  const pieces = () => storage(world?.greenLife, area().home)
  function pick(item: Furnishing) {
    const current = belonging(pieces(), item.id)
    version = current?.version ?? 0
    change(layout(item, current?.at ?? current?.packed ?? firstSpot(world!, item, version, area()), area()))
    surface.focus({ preventScroll: true })
  }
  function move(point: Point) {
    if (!selected) return
    const item = catalogue(selected.id)
    change(layout(item, snap(item, point, selected, area()), area()))
  }
  const ground = (e: PointerEvent) => view()?.point(e.clientX, e.clientY)
  surface.onpointerdown = (e) => {
    const point = ground(e)
    if (!point || e.button !== 0) return
    if (!selected) {
      const piece = arrangements(pieces(), area()).sort((a, b) => Number(flatWeave(a.id)) - Number(flatWeave(b.id)))
        .find((d) => Math.abs(point.x - d.x) <= d.cols * area().unit * half && Math.abs(point.z - d.z) <= d.rows * area().unit * half)
      if (piece) pick(catalogue(piece.id))
    }
    else move(point)
    dragging = !!selected
    if (dragging) surface.setPointerCapture(e.pointerId)
  }
  surface.onpointermove = (e) => {
    const point = ground(e)
    if (dragging && point) move(point)
  }
  surface.onlostpointercapture = () => {
    dragging = false
  }
  return {
    pick,
    selected: () => selected,
    clear: (status: string) => change(undefined, status),
    update(state: Snapshot) {
      world = state
      if (selected && (belonging(pieces(), selected.id)?.version ?? 0) !== version)
        return change(undefined, 'The garden changed. Pick it again.')
      redraw()
    },
    nudge(x: number, z: number) {
      if (selected) move({ x: selected.x + x * area().unit, z: selected.z + z * area().unit })
    },
    turn() {
      if (!selected) return
      const item = catalogue(selected.id)
      const next = { ...selected, turn: (selected.turn + 1) % yard.turns }
      change(layout(item, snap(item, selected, next, area()), area()))
    },
    colour(colour: number) {
      if (selected) change(layout(catalogue(selected.id), { ...selected, colour }, area()))
    },
    decision(pack: boolean) {
      if (!selected) return
      const { id, col, row, turn, colour } = selected
      return { id, version, at: pack ? null : { col, row, turn, colour } }
    },
  }
}
