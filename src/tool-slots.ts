import { inSkiff } from './actions'
import { heldItem } from './interactions/cargo'
import { starterTools, toolNames, type InventoryItem } from './inventory'
import type { Snapshot, Player } from './protocol'

export function bindToolSlots(toolSlots: HTMLElement, equip: (item: InventoryItem) => void) {
  const toolButtons = starterTools.map((item, index) => {
    const button = document.createElement('button')
    const key = document.createElement('kbd')
    button.type = 'button'
    button.setAttribute('aria-pressed', 'false')
    key.textContent = String(index + 1)
    button.append(key, ` ${toolNames[item]}`)
    button.addEventListener('click', () => {
      equip(item)
      button.blur()
    })
    toolSlots.append(button)
    return button
  })
  return (state: Snapshot, player: Player) => {
    toolSlots.hidden = !player.inventory.length
    const handsFull = Boolean(heldItem(state, player) || (player.seat && !inSkiff(player.seat)))
    for (const [index, button] of toolButtons.entries()) {
      button.hidden = !player.inventory.includes(starterTools[index])
      button.disabled = handsFull
      button.setAttribute('aria-pressed', String(player.equipped === starterTools[index]))
    }
  }
}
