// The preview can explain M without importing the capture or upload code.
const toastMs = 5000

export function markNotice() {
  const toast = Object.assign(document.createElement('p'), { className: 'mark-toast' })
  toast.setAttribute('role', 'status')
  document.body.append(toast)
  let timer: ReturnType<typeof setTimeout> | undefined
  return (text: string) => {
    toast.textContent = text
    clearTimeout(timer)
    timer = setTimeout(() => {
      toast.textContent = ''
    }, toastMs)
  }
}

export function bindMarkKey(ready: () => boolean, open: () => void) {
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyM' || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.isComposing || event.defaultPrevented) return
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input, textarea, select'))) return
    if (!ready()) return
    event.preventDefault()
    open()
  })
}

export function bindPreviewNotice(ready: () => boolean) {
  const row = document.getElementById('mark-control')
  if (!row?.hidden) return
  const show = markNotice()
  row.querySelector('span')!.textContent = 'Preview only · Take a screenshot instead'
  row.hidden = false
  bindMarkKey(ready, () => show('Marking unavailable in this preview. Take a screenshot instead.'))
}
