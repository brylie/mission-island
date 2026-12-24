import { charterText } from './ferry-charter'
import { ferryProjectOpen, ferryServiceRestored } from './ferry-repair'
import type { ClientMessage, Snapshot } from './protocol'
import { jobs } from './jobs'
import type { JobId } from './jobs'
import { createOddJobRows } from './odd-job-board-ui'

export function jobDescription(job: typeof jobs[JobId]) {
  return job.kind === 'delivery'
    ? `Deliver ${job.quantity} ${job.cargo} from Harbor Depot to ${job.destination}.`
    : `Bring ${job.quantity} ${job.goods} to Seabrook Market. Either player can contribute.`
}

function boardHint({ jobs: { active } }: Snapshot, canAccept: boolean, online: boolean, oddTitle?: string | null) {
  if (!online) return 'Reconnect to take an order.'
  if (active) return `${jobs[active.id].title} is in progress.`
  if (oddTitle) return `${oddTitle} is in progress. ${canAccept ? 'Set it aside to take something else.' : 'Go to the board with empty hands to set it aside.'}`
  return canAccept ? 'Choose one job for the crew.' : 'Visit the board at Harbor Depot to take an order.'
}

export function createJobBoard(dialog: HTMLDialogElement, send: (message: ClientMessage) => void) {
  const note = dialog.querySelector<HTMLElement>('#board-note')!
  const progress = dialog.querySelector<HTMLElement>('#board-progress')!
  const list = dialog.querySelector<HTMLElement>('#job-list')!
  const odd = createOddJobRows(dialog, send)
  let pending: JobId | undefined
  let blocked = false
  const entries = (Object.keys(jobs) as JobId[]).map((id) => {
    const job = jobs[id]
    const row = document.createElement('li')
    const heading = document.createElement('h4')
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
      send({ type: 'take-job', id })
    })
    row.append(heading, detail, button)
    list.append(row)
    return { id, row, button, showPay }
  })

  dialog.addEventListener('close', () => {
    blocked = false
    pending = undefined
    odd.reject()
  })

  return {
    reject() {
      // Losing the host rejects too. Only a request that was waiting has failed.
      blocked = odd.reject() || pending !== undefined
      pending = undefined
    },
    update(state: Snapshot, canAccept: boolean, online: boolean) {
      if (!dialog.open) return
      const { active } = state.jobs
      if (pending && active?.id === pending) {
        dialog.close()
        return
      }
      odd.update(state, canAccept, online)
      const where = boardHint(state, canAccept, online, odd.title(state))
      const message = blocked && !active && online ? 'That job could not be started. Check that your hands are free and try again.' : where
      const milestone = ferryServiceRestored(state)
        ? 'Ferry service restored · Take another order whenever you like.'
        : charterText(state) + (ferryProjectOpen(state) ? ' The tally board by the barrier is open.' : '')
      if (note.textContent !== message) note.textContent = message
      if (progress.textContent !== milestone) progress.textContent = milestone
      for (const { id, row, button, showPay } of entries) {
        const isActive = active?.id === id
        showPay(isActive, isActive ? active.agreedCoins : undefined)
        row.classList.toggle('active-job', isActive)
        button.disabled = !canAccept || Boolean(active || pending || state.oddJobs?.active) || !online
      }
    },
  }
}
