import { houseStock } from './assets/geometry/green-life'
import { greenInteractions, type Room } from './green-life'
import { printStock, stockPicture } from './stock-pictures'
import { daySeconds } from './weather'
import { workshopView } from './workshop-view'
import { coins, stockDay, workshopDisplay, workshopOffers, type Offer } from './workshop'
import type { ClientMessage, Player, Snapshot } from './protocol'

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
  hint.textContent = 'Arrow keys to walk and turn · Drag to look around · Browse the catalogue for free'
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

function priceTag(item: Offer) {
  if (item.owned) {
    if (!item.installed) return 'Owned · Switch free'
    if (item.action === 'choose-finish') return 'Owned · Fitted'
    const place = item.placed ? 'Placed' : 'In storage'
    return (item.cost ? 'Owned' : 'Free') + ' · ' + place
  }
  const price = coins(item.price)
  if (!item.stocked) return price + (item.id === 'glow' ? ' · Sold out until dawn' : ' · Next dawn')
  if (item.id === 'glow') return price + ' · One left today' + (item.allowed ? '' : ' · Save up')
  return price + (item.allowed ? ' · Available' : ' · Save up')
}

function image(item: Offer) {
  if (item.action !== 'choose-finish' || !item.sample) return stockPicture(item.id)
  const swatch = document.createElement('span')
  swatch.className = 'stock-sample'
  swatch.style.backgroundColor = item.sample
  swatch.classList.toggle('checked-tile', item.id === 'chess')
  return swatch
}

function cards(list: HTMLElement, offers: Offer[], inspect: (index: number) => void) {
  list.replaceChildren()
  let group = document.createElement('div')
  return offers.map((item, index) => {
    if (item.destination !== offers[index - 1]?.destination) {
      const title = document.createElement('h3')
      title.textContent = item.destination
      group = document.createElement('div')
      group.className = 'green-stock'
      list.append(title, group)
    }
    const button = control('', () => inspect(index))
    button.setAttribute('aria-description', item.destination)
    const name = document.createElement('strong')
    const tag = document.createElement('span')
    name.textContent = item.name
    button.append(image(item), name, tag)
    group.append(button)
    return { button, tag }
  })
}

function catalogue(dialog: HTMLDialogElement, send: (msg: ClientMessage) => void) {
  const shelf = document.createElement('section')
  shelf.className = 'workshop-shelf'
  shelf.tabIndex = 0
  shelf.setAttribute('aria-label', 'Kit’s furniture and finishes')
  const note = document.createElement('p')
  note.textContent = 'Pick a piece to inspect it for free. Finishes rotate at dawn (06:00).'
  const list = document.createElement('div')
  const detail = document.createElement('article')
  detail.className = 'stock-detail'
  const name = document.createElement('h3')
  name.id = 'workshop-piece'
  name.tabIndex = -1
  const destination = document.createElement('strong')
  destination.id = 'workshop-destination'
  const hint = document.createElement('p')
  hint.id = 'workshop-use'
  const cost = document.createElement('p')
  cost.id = 'workshop-price'
  name.setAttribute('aria-describedby', 'workshop-destination workshop-use workshop-price')
  cost.setAttribute('role', 'status')
  const photo = document.createElement('div')
  const back = control('Back to catalogue', () => leave())
  const confirm = control('Confirm', () => {
    if (choice === undefined) return
    const { action, subject, allowed } = offers[choice]
    if (!allowed) return
    leave()
    send({ type: 'interact', choice: { action, subject } })
  })
  confirm.setAttribute('aria-describedby', 'workshop-piece workshop-destination workshop-price')
  detail.append(photo, name, destination, hint, cost, confirm, back)
  shelf.append(note, list, detail)
  let offers: Offer[] = []
  let tiles: ReturnType<typeof cards> = []
  let choice: number | undefined
  let balance = 0
  function leave() {
    detail.hidden = true
    note.hidden = list.hidden = false
    const index = choice
    choice = undefined
    if (index !== undefined) tiles[index].button.focus()
  }
  function quote() {
    if (choice === undefined) return
    const item = offers[choice]
    const after = item.allowed && item.price ? ' · Leaves ' + coins(balance - item.price) + ' in the crew bank' : ''
    const extra = item.stocked && balance < item.price ? ' · Need ' + coins(item.price - balance) + ' more' : ''
    const original = item.owned && item.cost ? 'Price ' + coins(item.cost) + ' · ' : ''
    const text = original + priceTag(item) + after + extra
    if (cost.textContent !== text) cost.textContent = text
    const lostOffer = !item.allowed && document.activeElement === confirm
    confirm.hidden = !item.allowed
    const label = item.price ? 'Confirm · Spend ' + coins(item.price) : 'Confirm · Switch free'
    if (confirm.textContent !== label) confirm.textContent = label
    const cancel = item.allowed ? 'Cancel' : 'Back to catalogue'
    if (back.textContent !== cancel) back.textContent = cancel
    if (lostOffer) back.focus()
  }
  function inspect(index: number) {
    choice = index
    const item = offers[index]
    name.textContent = item.name
    destination.textContent = item.destination
    photo.replaceChildren(image(item))
    hint.textContent = item.hint
    note.hidden = list.hidden = true
    detail.hidden = false
    printStock(detail)
    quote()
    shelf.scrollTop = 0
    name.focus({ preventScroll: true })
  }
  // Chromium closes a dialog on a repeated Escape without a cancelable event.
  // Step back on the key itself. Keep cancel for a phone's back gesture.
  function stepBack(event: Event) {
    if (shelf.hidden || choice === undefined) return
    event.preventDefault()
    leave()
  }
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    // A key held after leaving a price must not go on to close the shop.
    if (event.repeat) event.preventDefault()
    else stepBack(event)
  })
  dialog.oncancel = stepBack
  return {
    shelf,
    leave,
    reset() {
      leave()
      tiles = []
      shelf.scrollTop = 0
    },
    update(state: Snapshot, player: Player) {
      balance = state.crewCoins
      offers = workshopOffers(state.greenLife!, player.id, state.islandTime, balance)
      if (!tiles.length) {
        tiles = cards(list, offers, inspect)
        if (!shelf.hidden) printStock(shelf)
      }
      tiles.forEach(({ button, tag }, i) => {
        const caption = priceTag(offers[i])
        if (tag.textContent !== caption) tag.textContent = caption
        button.classList.toggle('installed', offers[i].owned)
        button.classList.toggle('later', !offers[i].stocked)
        button.classList.toggle('saving', offers[i].stocked && !offers[i].owned && !offers[i].allowed)
      })
      quote()
    },
  }
}

export function createGreenShop(dialog: HTMLDialogElement, send: (msg: ClientMessage) => void) {
  const title = document.createElement('h2')
  title.id = 'workshop-name'
  title.textContent = 'Kit’s workshop'
  const bank = document.createElement('strong')
  bank.setAttribute('role', 'status')
  const news = document.createElement('p')
  news.className = 'shop-receipt'
  news.setAttribute('role', 'status')
  const book = catalogue(dialog, send)
  const tour = showroom(dialog, book.shelf)
  tour.toggle.addEventListener('click', () => book.leave())
  const close = control('Back to the green', () => dialog.close())
  const bar = document.createElement('div')
  bar.className = 'workshop-bar'
  bar.append(tour.toggle, bank, close)
  dialog.append(title, bar, news, tour.room, book.shelf)
  let day = 0
  return {
    open(state: Snapshot, id: number) {
      const player = state.players.find((p) => p.id === id)
      if (!player) return
      day = stockDay(state.islandTime)
      news.textContent = ''
      book.reset()
      dialog.showModal()
      tour.open(state.islandTime)
      this.update(state, player)
    },
    receipt: (text: string) => {
      if (dialog.open) news.textContent = text
    },
    update(state: Snapshot, player: Player) {
      if (!dialog.open) return
      const room = state.greenLife?.rooms[player.id]
      if (!room || !greenInteractions(state, player).some(({ action }) => action === 'green-shop')) return dialog.close()
      tour.update(state.islandTime, room.owned)
      const text = 'Crew bank · ' + coins(state.crewCoins)
      if (bank.textContent !== text) bank.textContent = text
      if (stockDay(state.islandTime) !== day) {
        day = stockDay(state.islandTime)
        book.leave()
        news.textContent = 'Dawn · Kit has changed the display. Pick again to confirm today’s offer.'
      }
      book.update(state, player)
    },
  }
}
