import type { CameraState } from './stage'
import { loomEditor } from './loom-editor'
import { frameFile, openFrames } from '../frames'
import { exportDraftJson } from './file-download'
import type { Values } from './subject'

function bindOptician(read: () => Values | undefined, refresh: () => void, remember: () => void) {
  const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const opticalFile = element<HTMLInputElement>('file-frames')
  element('save-frames').addEventListener('click', () => {
    const values = read()
    if (!values) return
    const note = element('lens-note')
    if (!values.glasses || values.glasses === 'default' || values.glasses === 'none') {
      note.textContent = 'Pick a frame shape first.'
      return
    }
    exportDraftJson('my-glasses.json', frameFile(values))
    note.textContent = 'In the game, choose Wardrobe → Glasses → Open design.'
  })
  element('import-frames').addEventListener('click', () => opticalFile.click())
  opticalFile.onchange = async () => {
    const file = opticalFile.files?.[0]
    opticalFile.value = ''
    if (!file) return
    const frames = await openFrames(file)
    const values = read()
    if (!values) return
    element('lens-note').textContent = frames ? 'Design opened.' : 'Choose a glasses design from the Workbench.'
    if (!frames) return
    Object.assign(values, frames)
    refresh()
    remember()
  }
}

const halfTurn = 2
const eye = 1.49
const distance = 2.12
const shoulders = 1.13

export function wardrobeTools(read: () => Values | undefined, refresh: () => void, remember: () => void, frame: (view: CameraState) => void) {
  bindOptician(read, refresh, remember)
  const reset = loomEditor(read, remember, (rear) => {
    frame({ alpha: (rear ? -1 : 1) * Math.PI / halfTurn, beta: eye, radius: distance, target: [0, shoulders, 0] })
    remember()
  })
  return (saved: unknown) => {
    document.getElementById('loom')!.hidden = document.getElementById('optician')!.hidden = !read()
    reset(saved)
  }
}
