import './yard.css'
import { flowerDrawer } from './sailbloom-ui'
import { yard, yardStock } from './assets/geometry/yard'
import { greenInteractions } from './green-life'
import { printStock, stockPicture } from './stock-pictures'
import { arrangements, available, belonging, catalogue, flatWeave, layout, snap, yardCentre, type Design, type Furnishing } from './yard'
import { changeProblem } from './yard-space'
import type { ClientMessage, Player, ServerMessage, Snapshot } from './protocol'
import type { createRenderer } from './scene'
import type { Point } from './world'

type Planner = ReturnType<typeof createRenderer>['planner']
const half = 0.5
const one = 1
const directions = ['north', 'east', 'south', 'west']
const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }

const coins = (n: number) => n + (n === 1 ? ' coin' : ' coins')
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

function shelf(container: HTMLElement, choose: (item: Furnishing) => void) {
  const tiles = yardStock.map((item) => {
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
      const owned = available(state.greenLife, item)
      const entry = belonging(state.greenLife?.garden, item.id)
      button.disabled = !owned
      button.setAttribute('aria-pressed', String(active === item))
      const status = owned ? '' : (item.price ? 'Kit · ' + coins(item.price) : item.hint)
      button.classList.toggle('placed', !!entry?.at)
      button.setAttribute('aria-description', status || (entry?.at ? 'In garden' : 'On shelf'))
      if (note.textContent !== status) note.textContent = status
    }
  }
}

export function gardenDrawer(dialog: HTMLDialogElement, view: () => Planner | undefined, send: (msg: ClientMessage) => void) {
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
  shelfScroll(get('stock'), get('more'))
  const showStock = shelf(get('stock'), (item) => model.pick(item))
  const model = planSession(surface, view, draw)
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
  border.style.setProperty('--cols', String(yard.columns))
  border.style.setProperty('--rows', String(yard.rows))
  function draw(state: Snapshot, selected: Design | undefined, version: number, status: string) {
    flowers.update(state, !!selected)
    surface.tabIndex = flowers.active() ? -1 : 0
    const item = selected && catalogue(selected.id)
    showStock(state, item)
    const balance = 'Crew · ' + coins(state.crewCoins)
    if (bank.textContent !== balance) bank.textContent = balance
    const error = selected ? changeProblem(state, { id: selected.id, version, at: selected }) : ''
    const label = selected && item ? item.name + ' · ' + selected.paint.label : ''
    if (name.textContent !== label) name.textContent = label
    const action = status || error || (selected ? 'Move on the grass or use arrows · R to turn' : 'Pick from the shelf or the grass · Moving things is free')
    if (hint.textContent !== action) hint.textContent = action
    turn.hidden = put.hidden = cancel.hidden = !selected
    put.disabled = !!error
    store.hidden = !selected || !belonging(state.greenLife?.garden, selected.id)?.at
    store.disabled = !!selected && !!changeProblem(state, { id: selected.id, version, at: null })
    pointer.hidden = !selected
    dyes.hidden = !selected
    view()?.preview(selected)
    if (!selected) return surface.setAttribute('aria-label', 'Garden layout')
    pointer.classList.toggle('blocked', Boolean(error))
    pointer.style.left = 'calc(' + selected.col + ' * var(--pitch))'
    pointer.style.bottom = 'calc(' + selected.row + ' * var(--rise))'
    pointer.style.width = 'calc(' + selected.cols + ' * var(--pitch))'
    pointer.style.height = 'calc(' + selected.rows + ' * var(--rise))'
    pointer.dataset.face = directions[selected.turn]
    const spot = 'Column ' + (selected.col + one) + ', row ' + (selected.row + one) + ', facing ' + directions[selected.turn]
    surface.setAttribute('aria-label', spot)
    put.title = error || spot
    samples.forEach((s, i) => void s.setAttribute('aria-pressed', String(i === selected.colour)))
  }
  const commit = (pack: boolean) => {
    const decision = model.decision(pack)
    if (decision) send({ type: 'arrange', decision })
  }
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
    open(state: Snapshot) {
      dialog.showModal()
      view()?.open(surface)
      model.update(state)
      model.clear('')
      printStock(dialog)
    },
    update(state: Snapshot, player: Player) {
      if (!dialog.open) return
      if (!greenInteractions(state, player).some((o) => o.action === 'plan-yard')) return dialog.close()
      model.update(state)
    },
    result(message: Extract<ServerMessage, { type: 'yard-result' }>) {
      if (flowers.active() && !message.saved) flowers.rejected(message.text)
      else if (dialog.open) model.clear(message.text)
    },
  }
}

type Draw = (state: Snapshot, selected: Design | undefined, version: number, status: string) => void

function planSession(surface: HTMLElement, view: () => Planner | undefined, draw: Draw) {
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
  function pick(item: Furnishing) {
    const current = belonging(world?.greenLife?.garden, item.id)
    version = current?.version ?? 0
    change(layout(item, current?.at ?? current?.packed ?? snap(item, yardCentre)))
    surface.focus({ preventScroll: true })
  }
  function move(point: Point) {
    if (!selected) return
    const item = catalogue(selected.id)!
    change(layout(item, snap(item, point, selected)))
  }
  const ground = (e: PointerEvent) => view()?.point(e.clientX, e.clientY)
  surface.onpointerdown = (e) => {
    const point = ground(e)
    if (!point || e.button !== 0) return
    if (!selected) {
      const piece = arrangements(world?.greenLife?.garden).sort((a, b) => Number(flatWeave(a.id)) - Number(flatWeave(b.id)))
        .find((d) => Math.abs(point.x - d.x) <= d.cols * yard.unit * half && Math.abs(point.z - d.z) <= d.rows * yard.unit * half)
      if (piece) pick(catalogue(piece.id)!)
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
      if (selected && (belonging(state.greenLife?.garden, selected.id)?.version ?? 0) !== version)
        return change(undefined, 'The garden changed. Pick it again.')
      redraw()
    },
    nudge(x: number, z: number) {
      if (selected) move({ x: selected.x + x * yard.unit, z: selected.z + z * yard.unit })
    },
    turn() {
      if (!selected) return
      const item = catalogue(selected.id)!
      const next = { ...selected, turn: (selected.turn + 1) % yard.turns }
      change(layout(item, snap(item, selected, next)))
    },
    colour(colour: number) {
      if (selected) change(layout(catalogue(selected.id)!, { ...selected, colour }))
    },
    decision(pack: boolean) {
      if (!selected) return
      const { id, col, row, turn, colour } = selected
      return { id, version, at: pack ? null : { col, row, turn, colour } }
    },
  }
}
