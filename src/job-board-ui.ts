import { charterText } from './ferry-charter'
import { ferryProjectOpen, ferryServiceRestored } from './ferry-repair'
import type { Snapshot } from './protocol'
import { jobs } from './jobs'
import type { JobId } from './jobs'

export function jobDescription(job: typeof jobs[JobId]) {
  return job.kind === 'delivery'
    ? `Deliver ${job.quantity} ${job.cargo} from Harbor Depot to ${job.destination}.`
    : `Bring ${job.quantity} ${job.goods} to Seabrook Market. Either player can contribute.`
}

export function createJobBoard(dialog: HTMLDialogElement, request: (id: JobId) => void) {
  const note = dialog.querySelector<HTMLElement>('#board-note')!
  const progress = dialog.querySelector<HTMLElement>('#board-progress')!
  const list = dialog.querySelector<HTMLElement>('#job-list')!
  let pending: JobId | undefined
  let blocked = false
  const entries = (Object.keys(jobs) as JobId[]).map((id) => {
    const job = jobs[id]
    const row = document.createElement('li')
    const heading = document.createElement('h3')
    heading.textContent = job.title
    const detail = document.createElement('p')
    detail.textContent = jobDescription(job)
    const button = document.createElement('button')
    button.type = 'button'
    function showPay(isActive = false, coins = job.coins) {
      const amount = `${coins} ${coins === 1 ? 'coin' : 'coins'} for the crew`
      const label = `${isActive ? 'Agreed pay' : 'Take order'} · ${amount}`
      if (button.textContent === label) return
      button.textContent = label
      button.setAttribute('aria-label', isActive ? `Agreed pay for ${job.title}, ${amount}` : `Take ${job.title}, ${amount}`)
    }
    showPay()
    button.addEventListener('click', () => {
      if (pending) return
      pending = id
      blocked = false
      request(id)
    })
    row.append(heading, detail, button)
    list.append(row)
    return { id, row, button, showPay }
  })

  dialog.addEventListener('close', () => {
    blocked = false
    pending = undefined
  })

  return {
    reject() {
      pending = undefined
      blocked = true
    },
    update(state: Snapshot, canAccept: boolean, online: boolean) {
      if (!dialog.open) return
      const { active } = state.jobs
      if (pending && active?.id === pending) {
        dialog.close()
        return
      }
      const where = !online
        ? 'Reconnect to take an order.'
        : active
          ? `${jobs[active.id].title} is in progress.`
          : canAccept ? 'Choose an order for the crew.' : 'Visit the board at Harbor Depot to take an order.'
      const message = blocked && !active && online ? 'The order could not be started. Check that your hands are free and try again.' : where
      const milestone = ferryServiceRestored(state)
        ? 'Ferry service restored · Take another order whenever you like.'
        : charterText(state) + (ferryProjectOpen(state) ? ' The tally board by the barrier is open.' : '')
      if (note.textContent !== message) note.textContent = message
      if (progress.textContent !== milestone) progress.textContent = milestone
      for (const { id, row, button, showPay } of entries) {
        const isActive = active?.id === id
        showPay(isActive, isActive ? active.agreedCoins : undefined)
        row.classList.toggle('active-job', isActive)
        button.disabled = !canAccept || Boolean(active || pending) || !online
      }
    },
  }
}
