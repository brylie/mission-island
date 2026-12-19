const actions = new Set(['KeyE', 'KeyG', 'KeyB', 'KeyF', 'KeyV', 'KeyR', 'KeyC', 'KeyQ', 'KeyX', 'KeyZ', 'Space', 'Digit1', 'Digit2', 'Digit3'])

// Bind before the binocular and primary-action listeners. The first deliberate
// action opens the eyes. Walking and browser shortcuts still work on that press.
export function bindRestInput(host: Window, skip: () => boolean) {
  function consume(event: Event) {
    // The wake-up can arrive while a partner is typing in Options. Dismiss
    // the blink but let the field or dialog handle the same key or click.
    const target = event.target as HTMLElement | null
    if (target?.isContentEditable || target?.closest?.('dialog[open], input, textarea, select')) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  host.addEventListener('keydown', (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return
    if (skip() && actions.has(event.code)) consume(event)
  }, true)
  for (const type of ['pointerdown', 'mousedown'] as const) {
    host.addEventListener(type, (event) => {
      if (!event.metaKey && !event.ctrlKey && !event.altKey && skip()) consume(event)
    }, true)
  }
  for (const type of ['wheel', 'blur']) host.addEventListener(type, skip, true)
}
