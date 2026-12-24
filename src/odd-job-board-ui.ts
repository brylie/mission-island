import { offerText } from './odd-job-copy'
import { oddJob, type OddJobId, type OddJobState } from './odd-jobs'
import type { ClientMessage, Snapshot } from './protocol'

// Today's odd jobs, pinned above the standing harbor orders. The cards change every dawn.
export function createOddJobRows(dialog: HTMLDialogElement, send: (message: ClientMessage) => void) {
  const list = dialog.querySelector<HTMLElement>('#odd-job-list')!
  const empty = dialog.querySelector<HTMLElement>('#odd-job-empty')!
  let drawn = ''
  let pending: OddJobId | undefined
  let refocus: string | undefined

  function row(state: Snapshot, offer: OddJobState['offers'][number], isActive: boolean) {
    const { title, from, ask, pay } = offerText(state.oddJobs!.done, offer)
    const item = document.createElement('li')
    item.classList.toggle('active-job', isActive)
    const [heading, place, words, button] = [document.createElement('h4'), document.createElement('p'), document.createElement('p'), document.createElement('button')]
    heading.textContent = title
    place.textContent = from
    place.className = 'odd-job-place'
    words.textContent = ask
    button.type = 'button'
    button.textContent = isActive ? 'Set aside for later' : `${offer.task ? 'Pick it up again' : 'Take it on'} · ${pay} for the crew`
    // The accessible name starts with the words on the button, so voice control can find it.
    button.setAttribute('aria-label', `${button.textContent}: ${title}`)
    button.dataset.job = offer.id
    button.addEventListener('click', () => {
      if (isActive) return send({ type: 'set-aside' })
      pending = offer.id
      send({ type: 'take-odd-job', id: offer.id })
    })
    item.append(heading, place, words, button)
    return item
  }

  return {
    // Whether a request was waiting for its answer.
    reject() {
      const waiting = pending !== undefined
      pending = undefined
      return waiting
    },
    update(state: Snapshot, canAccept: boolean, online: boolean) {
      const odd = state.oddJobs
      if (!odd) return
      if (pending && odd.active?.id === pending) {
        pending = undefined
        dialog.close()
        return
      }
      const { active } = odd
      const offers = odd.offers.filter(({ id }) => id !== active?.id)
      const cards = active ? [{ id: active.id, site: active.site }, ...offers] : offers
      const key = JSON.stringify([cards, active?.run, odd.done])
      if (key !== drawn) {
        drawn = key
        const focused = list.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.job : undefined
        list.replaceChildren(...cards.map((card, index) => row(state, card, Boolean(active) && !index)))
        refocus = focused
      }
      empty.hidden = cards.length > 0
      for (const [index, button] of [...list.querySelectorAll('button')].entries()) {
        const setAside = Boolean(active) && !index
        button.disabled = !online || !canAccept || (!setAside && Boolean(active || state.jobs.active))
        // Rebuilding the cards drops the keyboard focus. Put it back on the same job.
        if (refocus === button.dataset.job && !button.disabled) button.focus()
      }
      // A partner's choice may have closed that button.
      if (refocus && !list.contains(document.activeElement)) dialog.querySelector<HTMLElement>('#board-title')!.focus()
      refocus = undefined
    },
    title: (state: Snapshot) => state.oddJobs?.active && oddJob(state.oddJobs.active.id).title,
  }
}
