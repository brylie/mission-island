import { firstWrap, openWrap, threadCode } from './wrap'

export function fittingWrap(dialog: HTMLDialogElement, refresh: () => void) {
  const component = <T extends HTMLElement>(id: string) => dialog.querySelector<T>('#' + id)!
  const code = component<HTMLInputElement>('wrap-code')
  const file = component<HTMLInputElement>('read-wrap')
  const note = component('wrap-note')
  const remove = component<HTMLButtonElement>('unpin-wrap')
  let revision = 0
  function set(value?: string) {
    revision++
    code.value = value ?? ''
    remove.disabled = !value
    note.textContent = ''
  }
  remove.onclick = () => {
    set()
    refresh()
  }
  component('sample-wrap').onclick = () => {
    set(threadCode(firstWrap))
    refresh()
  }
  component('wear-wrap').onclick = () => file.click()
  file.onchange = async () => {
    const source = file.files?.[0]
    file.value = ''
    if (!source) return
    const selected = ++revision
    const drawing = await openWrap(source)
    if (revision !== selected || !dialog.open) return
    if (drawing) {
      set(threadCode(drawing))
      refresh()
    }
    note.textContent = drawing ? 'Try walking. Apply to wear it.' : 'Choose a wrap JSON design from Workbench.'
  }
  return { set }
}
