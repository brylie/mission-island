import { houseStock } from './assets/geometry/green-life'
import { canFit, greenInteractions } from './green-life'
import type { Player, Snapshot } from './protocol'

export function createGreenShop(dialog: HTMLDialogElement, choose: (subject: number) => void) {
  const title = document.createElement('h2')
  title.id = 'workshop-name'
  title.textContent = 'Ferry Green workshop'
  const note = document.createElement('p')
  note.textContent = 'Choose a finish or furniture for the garden room behind your cottage. Switch between finishes you own for free. Both of you can play the piano.'
  const bank = document.createElement('p')
  bank.setAttribute('role', 'status')
  const stock = document.createElement('div')
  stock.className = 'green-stock'
  const buttons = houseStock.map((item, index) => {
    const button = document.createElement('button')
    button.style.setProperty('--sample', item.colour)
    button.classList.toggle('checked-tile', item.id === 'chess')
    button.onclick = () => choose(index)
    stock.append(button)
    return button
  })
  const close = document.createElement('button')
  close.textContent = 'Back to the green'
  close.onclick = () => dialog.close()
  dialog.append(title, note, bank, stock, close)
  return {
    update(state: Snapshot, player: Player) {
      if (!dialog.open) return
      const room = state.greenLife?.rooms[player.id]
      if (!room || !greenInteractions(state, player).some(({ action }) => action === 'green-shop')) return dialog.close()
      const text = `Crew bank · ${state.crewCoins} coins`
      if (bank.textContent !== text) bank.textContent = text
      houseStock.forEach((item, index) => {
        const { installed, allowed, price } = canFit(room, item, state.crewCoins)
        const button = buttons[index]
        button.classList.toggle('installed', installed)
        const status = installed ? 'At home' : price ? `${price} coins${allowed ? '' : ' · Save up'}` : 'Switch'
        const name = `${item.label} · ${status}`
        if (button.textContent !== name) button.textContent = name
        button.disabled = !allowed
      })
    },
  }
}
