type Feedback = { key: string, label: string, until: number }
const drivingNewsLimit = 52

// News can outlast the walk to the next catch. Keep the current binding
// visible and independent from the text read by the status live region.
export function actionPrompt(host: HTMLElement, key: HTMLElement, label: HTMLElement, status: HTMLElement, message: HTMLElement, live: HTMLElement) {
  return (binding: readonly string[], waiting: string | undefined, feedback?: Feedback, driving = false) => {
    const [shortcut, action] = binding
    const news = !waiting && feedback && performance.now() < feedback.until
      ? [feedback.key, feedback.label].filter(Boolean).join(' · ')
      : ''
    if (status.textContent !== news) status.textContent = news
    status.hidden = !news || (driving && news.length > drivingNewsLimit)
    host.hidden = !action && !waiting && status.hidden
    key.hidden = !shortcut || Boolean(waiting)
    if (key.textContent !== shortcut) key.textContent = shortcut
    const text = waiting ?? action
    label.hidden = !text
    if (label.textContent !== text) label.textContent = text
    if (message.textContent !== news) message.textContent = news
    const utterance = waiting ?? [shortcut, action].filter(Boolean).join(' ')
    if (live.textContent !== utterance) live.textContent = utterance
  }
}
