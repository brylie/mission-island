import { houseStock } from './assets/geometry/green-life'
import { yardStock } from './assets/geometry/yard'
import { canFit, greenInteractions, type Room, workshopDisplay } from './green-life'
import { printStock, stockPicture } from './stock-pictures'
import { daySeconds } from './weather'
import { workshopView } from './workshop-view'
import { available } from './yard'
import type { ClientMessage, Player, Snapshot } from './protocol'

function tile(id: string, colour?: string) {
  const button = document.createElement('button')
  if (colour) button.style.setProperty('--sample', colour)
  if (id === 'chess') button.classList.add('checked-tile')
  const label = document.createElement('span')
  if (!colour) button.append(stockPicture(id))
  button.append(label)
  return { button, label }
}

function control(label: string, act: () => void) {
  const button = document.createElement('button')
  button.textContent = label
  button.onclick = act
  return button
}

function samples(time: number) {
  const { wall, floor } = workshopDisplay(time)
  return houseStock.filter(({ id }) => id === wall || id === floor).map(({ label }) => label).join(' + ')
}

function showroom(dialog: HTMLDialogElement, shelf: HTMLElement) {
  let view: ReturnType<typeof workshopView> | undefined
  let clock = 0
  const room = document.createElement('section')
  room.className = 'workshop-room'
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-label', 'Inside Kit’s workshop with the upright piano, settle and shared garden pieces')
  const walk = document.createElement('div')
  const keys = new Map([
    ['ArrowLeft', () => view?.move(0, -1)],
    ['ArrowRight', () => view?.move(0, 1)],
    ['ArrowUp', () => view?.move(1, 0)],
    ['ArrowDown', () => view?.move(-1, 0)],
  ])
  walk.append(
    control('↶ Left', keys.get('ArrowLeft')!),
    control('↑ Step', keys.get('ArrowUp')!),
    control('↓ Back', keys.get('ArrowDown')!),
    control('Right ↷', keys.get('ArrowRight')!),
    control('See piano', () => view?.reset(true)),
    control('Doorway', () => view?.reset(false)),
  )
  let finger: PointerEvent
  canvas.onpointerdown = (event) => {
    if (!event.isPrimary) return
    canvas.setPointerCapture(event.pointerId)
    finger = event
  }
  canvas.onpointermove = (event) => {
    if (!event.isPrimary || !canvas.hasPointerCapture(event.pointerId)) return
    view?.look((finger.clientX - event.clientX) / canvas.clientWidth, (finger.clientY - event.clientY) / canvas.clientHeight)
    finger = event
  }
  const prices = document.createElement('strong')
  const pieces = houseStock.filter(({ category }) => category === 'music' || category === 'seat')
  const hint = document.createElement('p')
  hint.textContent = 'Arrow keys to walk and turn · Drag to look around · Catalogue to buy'
  const today = document.createElement('strong')
  const tomorrow = document.createElement('p')
  room.append(canvas, walk, prices, hint, today, tomorrow)
  const toggle = control('Open catalogue', () => {
    room.hidden = !room.hidden
    shelf.hidden = !room.hidden
    toggle.textContent = room.hidden ? 'Look around' : 'Open catalogue'
    if (room.hidden) printStock(shelf)
  })
  dialog.addEventListener('keydown', (event) => {
    if (room.hidden || event.altKey || event.ctrlKey || event.metaKey) return
    const action = keys.get(event.key)
    if (!action) return
    event.preventDefault()
    action()
  })
  dialog.addEventListener('close', () => {
    view?.dispose()
    view = undefined
  })
  function restock(time: number) {
    clock = time
    today.textContent = 'On display · ' + samples(time)
    tomorrow.textContent = 'Next dawn · ' + samples(time + daySeconds)
    view?.restock(time)
  }
  return {
    room,
    toggle,
    open(time: number) {
      room.hidden = false
      shelf.hidden = true
      toggle.hidden = false
      toggle.textContent = 'Open catalogue'
      restock(time)
      try {
        view ??= workshopView(canvas, time)
      }
      catch (error) {
        console.warn('Workshop view unavailable', error)
        toggle.click()
        toggle.hidden = true
      }
    },
    update(time: number, owned: Room['owned']) {
      const text = pieces.map(({ id, label, cost }) => label + ' · ' + (owned.includes(id) ? 'At home' : cost + ' coins')).join('  /  ')
      if (text !== prices.textContent) prices.textContent = text
      if (workshopDisplay(time) !== workshopDisplay(clock)) restock(time)
    },
  }
}

export function createGreenShop(dialog: HTMLDialogElement, send: (msg: ClientMessage) => void) {
  const title = document.createElement('h2')
  title.id = 'workshop-name'
  title.textContent = 'Kit’s workshop'
  const note = document.createElement('p')
  note.textContent = 'Your garden room · switch boards and tiles you own for free. Both of you can play the piano.'
  const bank = document.createElement('p')
  bank.setAttribute('role', 'status')
  const sharedNote = document.createElement('h3')
  sharedNote.textContent = 'For both of you · behind Blue cottage'
  const stock = document.createElement('div')
  const shared = document.createElement('div')
  stock.className = shared.className = 'green-stock'
  const buttons = houseStock.map((item, index) => {
    const card = tile(item.id, item.category === 'floor' || item.category === 'wall' ? item.colour : undefined)
    card.button.onclick = () => send({ type: 'interact', choice: { action: 'choose-finish', subject: index } })
    stock.append(card.button)
    return card
  })
  const garden = yardStock.flatMap((item, index) => {
    if (!item.price) return []
    const { button, label } = tile(item.id)
    button.onclick = () => send({ type: 'interact', choice: { action: 'buy-piece', subject: index } })
    shared.append(button)
    return [{ item, button, label }]
  })
  const close = document.createElement('button')
  close.textContent = 'Back to the green'
  close.onclick = () => dialog.close()
  const shelf = document.createElement('section')
  shelf.className = 'workshop-shelf'
  shelf.tabIndex = 0
  shelf.setAttribute('aria-label', 'Kit’s furniture and finishes')
  shelf.append(note, stock, sharedNote, shared)
  const tour = showroom(dialog, shelf)
  const bar = document.createElement('div')
  bar.className = 'workshop-bar'
  bar.append(tour.toggle, close)
  dialog.append(title, bank, bar, tour.room, shelf)
  return {
    open(state: Snapshot, id: number) {
      const player = state.players.find((p) => p.id === id)
      if (!player) return
      dialog.showModal()
      tour.open(state.islandTime)
      this.update(state, player)
      shelf.scrollTop = 0
    },
    update(state: Snapshot, player: Player) {
      if (!dialog.open) return
      const room = state.greenLife?.rooms[player.id]
      if (!room || !greenInteractions(state, player).some(({ action }) => action === 'green-shop')) return dialog.close()
      tour.update(state.islandTime, room.owned)
      const text = 'Crew bank · ' + state.crewCoins + (state.crewCoins === 1 ? ' coin' : ' coins')
      if (bank.textContent !== text) bank.textContent = text
      const priceTag = (cost: number) => 'Buy · ' + cost + ' crew coin' + (cost === 1 ? '' : 's')
      for (const { item, button, label } of garden) {
        const owned = available(state.greenLife, item)
        const caption = item.name + ' · ' + (owned ? 'Yours to arrange' : priceTag(item.price))
        if (label.textContent !== caption) label.textContent = caption
        button.disabled = owned || item.price > state.crewCoins
        button.classList.toggle('installed', owned)
      }
      houseStock.forEach((item, index) => {
        const { installed, allowed, price, stocked } = canFit(room, item, state.crewCoins, state.islandTime)
        const { button, label } = buttons[index]
        button.classList.toggle('installed', installed)
        const status = installed ? 'At home' : !stocked ? 'Next dawn · ' + price + ' coins' : price ? priceTag(price) : 'Switch free'
        const caption = item.label + ' · ' + status
        if (label.textContent !== caption) label.textContent = caption
        button.disabled = !allowed
      })
    },
  }
}
