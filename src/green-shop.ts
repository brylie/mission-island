import { houseStock } from './assets/geometry/green-life'
import { yardStock } from './assets/geometry/yard'
import { canFit, greenInteractions } from './green-life'
import { printStock, stockPicture } from './stock-pictures'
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
  shelf.append(sharedNote, shared, note, stock)
  dialog.append(title, bank, shelf, close)
  return {
    open(state: Snapshot, id: number) {
      const player = state.players.find((p) => p.id === id)
      if (!player) return
      dialog.showModal()
      this.update(state, player)
      shelf.scrollTop = 0
      printStock(dialog)
    },
    update(state: Snapshot, player: Player) {
      if (!dialog.open) return
      const room = state.greenLife?.rooms[player.id]
      if (!room || !greenInteractions(state, player).some(({ action }) => action === 'green-shop')) return dialog.close()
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
        const { installed, allowed, price } = canFit(room, item, state.crewCoins)
        const { button, label } = buttons[index]
        button.classList.toggle('installed', installed)
        const status = installed ? 'At home' : price ? priceTag(price) : 'Switch'
        const caption = item.label + ' · ' + status
        if (label.textContent !== caption) label.textContent = caption
        button.disabled = !allowed
      })
    },
  }
}
