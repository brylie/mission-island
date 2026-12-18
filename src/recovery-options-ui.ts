import type { ClientMessage, Player } from './protocol'

export function bindRecoveryOptions(dialog: HTMLDialogElement, send: (message: ClientMessage) => void) {
  const recover = document.getElementById('recover-vehicle') as HTMLButtonElement
  const respawn = document.getElementById('respawn') as HTMLButtonElement
  let driver: Player | undefined
  recover.addEventListener('click', () => {
    if (!driver) return
    send({ type: 'recover-vehicle', vehicle: driver.vehicle ?? 'flatbed' })
    dialog.close()
  })
  respawn.addEventListener('click', () => {
    if (respawn.disabled) return
    send({ type: 'respawn' })
    dialog.close()
  })
  return (player?: Player) => {
    driver = player?.seat === 'driver' ? player : undefined
    recover.hidden = !driver
    respawn.disabled = !player
  }
}
