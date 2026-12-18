import { pianoKeys } from './assets/audio/ferry-tune'
import { greenInteractions } from './green-life'
import type { ClientMessage, Player, Snapshot } from './protocol'
import { pianoPlaying, pianoSubject } from './piano'
import './piano.css'

const flashMs = 180

export function createPiano(dialog: HTMLDialogElement, send: (message: ClientMessage) => void) {
  const keys = dialog.querySelector<HTMLElement>('.piano-keys')!
  const next = dialog.querySelector<HTMLButtonElement>('[data-next]')!
  const leave = dialog.querySelector<HTMLButtonElement>('[data-exit]')!
  let room = 0
  let column = 0
  const strikes = pianoKeys.map(([letter, pitch], note) => {
    const key = document.createElement('button')
    key.type = 'button'
    key.textContent = letter
    key.setAttribute('aria-label', pitch + ' · ' + letter)
    key.setAttribute('aria-keyshortcuts', letter)
    if (pitch.includes('♯')) key.className = 'sharp'
    else column++
    key.style.gridColumn = String(column)
    keys.append(key)
    let timer: number
    function strike() {
      send({ type: 'interact', choice: { action: 'piano-key', subject: pianoSubject(room, note) } })
      key.classList.add('struck')
      window.clearTimeout(timer)
      timer = window.setTimeout(() => key.classList.remove('struck'), flashMs)
    }
    key.addEventListener('pointerdown', (event) => {
      if (event.button === 0) strike()
    })
    key.addEventListener('click', (event) => {
      if (!event.detail) strike()
    })
    return strike
  })

  dialog.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const note = pianoKeys.findIndex(([letter]) => event.code === 'Key' + letter)
    if (note < 0) return
    event.preventDefault()
    event.stopPropagation()
    if (!event.repeat) strikes[note]()
  })
  leave.addEventListener('click', () => dialog.close())
  next.addEventListener('click', () => {
    if (next.ariaDisabled !== 'true') send({ type: 'interact', choice: { action: 'play-piano', subject: room } })
  })

  return {
    dialog,
    open(index: number) {
      room = index
      next.ariaDisabled = 'true'
      dialog.showModal()
    },
    update(state: Snapshot, player: Player) {
      if (!dialog.open) return
      if (!greenInteractions(state, player).some((o) => o.action === 'play-piano' && o.subject === room)) return dialog.close()
      next.ariaDisabled = String(Boolean(pianoPlaying(state, room)))
    },
  }
}
