import { across, badgeThreads, cloths, cuts, firstWrap, lengths, motifs, openWrap, stitches, threadCode, threads, unpackWrap, wrapFile, yarns, type Wrap } from '../wrap'
import { inkCanvas } from '../ink-canvas'
import { exportDraftJson } from './file-download'
import type { Values } from './subject'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById('loom-' + id) as T
const ink = <T extends HTMLElement = HTMLElement>(name: string) => document.querySelector<T>('#loom [name="' + name + '"]')!
const alphabet = ['Erase', 'Edge', 'Drawing', 'Light']
const swatches = ['×', '◆', '●', '✦']
const maxUndo = 40
const empty = '0'.repeat(stitches)
const bindings = { cut: cuts, fabric: cloths, length: lengths, pattern: motifs }
const labels = { cut: 'Shape', fabric: 'Cloth', length: 'Drop', pattern: 'Print' }

function choices(change: (patch: Partial<Wrap>) => void) {
  for (const [key, values] of Object.entries(bindings)) {
    const label = document.createElement('label')
    label.textContent = labels[key as keyof typeof labels]
    const select = document.createElement('select')
    select.name = key
    for (const v of values)select.add(new Option(v[0].toUpperCase() + v.slice(1), v))
    select.onchange = () => change({ [key]: select.value })
    label.append(select)
    el('choices').append(label)
  }
  return (w: Wrap) => {
    for (const key of Object.keys(bindings) as (keyof typeof bindings)[])ink<HTMLSelectElement>(key).value = w[key]
  }
}

function dyes(change: (patch: Partial<Wrap>) => void) {
  const bands = ['Body', 'Edge', 'Drawing', 'Light']
  let part = 0, cloth = firstWrap
  const wells = badgeThreads.map((key, i) => {
    const b = document.createElement('button')
    b.onclick = () => {
      part = i
      show(cloth)
    }
    b.textContent = bands[i]
    el('bands').append(b)
    return { key, b }
  })
  const pots = yarns.map((yarn) => {
    const b = document.createElement('button')
    b.style.background = threads[yarn]
    b.title = yarn
    b.onclick = () => change({ [badgeThreads[part]]: yarn })
    el('pots').append(b)
    return b
  })
  function show(w: Wrap) {
    cloth = w
    for (const [i, { b, key }] of wells.entries()) {
      b.style.setProperty('--swatch', threads[w[key]])
      b.setAttribute('aria-pressed', String(i === part))
      b.setAttribute('aria-label', bands[i] + ' · ' + w[key])
    }
    for (const [i, b] of pots.entries()) {
      b.setAttribute('aria-label', bands[part] + ' · ' + yarns[i])
      b.setAttribute('aria-pressed', String(w[badgeThreads[part]] === yarns[i]))
    }
    el('dye').textContent = bands[part] + ' · ' + w[badgeThreads[part]]
  }
  return show
}

function pad(change: (patch: Partial<Wrap>, stroke: boolean) => void) {
  const drawingThread = 2
  let pen: number = drawingThread, cloth = firstWrap, drawing = false, focus = 0
  const tools = alphabet.map((name, i) => {
    const button = document.createElement('button')
    button.textContent = swatches[i] + ' ' + name
    button.onclick = () => {
      pen = i
      show(cloth)
    }
    el('tools').append(button)
    return button
  })
  let changed = false
  function dot(i: number, stroke = false) {
    const s = cloth.badge
    if (s[i] === String(pen)) return
    change({ badge: s.slice(0, i) + pen + s.slice(i + 1) }, stroke && changed)
    changed = true
  }
  const dirs: Record<string, number> = { ArrowDown: across, ArrowUp: -across, ArrowLeft: -1, ArrowRight: 1 }
  const squares = Array.from({ length: stitches }, (_, i) => {
    const b = document.createElement('button')
    b.tabIndex = i === focus ? 0 : -1
    b.dataset.cell = String(i)
    b.onpointerdown = (e) => {
      if (e.button !== 0) return
      drawing = true
      changed = false
      dot(i)
    }
    b.onclick = (event) => {
      if (!event.detail)dot(i)
    }
    b.onfocus = () => {
      squares[focus].tabIndex = -1
      focus = i
      b.tabIndex = 0
    }
    b.onkeydown = (e) => {
      if (!Object.hasOwn(dirs, e.key)) return
      e.preventDefault()
      squares[i + dirs[e.key]]?.focus()
    }
    el('paper').append(b)
    return b
  })
  el('paper').onpointermove = (e) => {
    if (!drawing || !e.buttons) return
    const target = document.elementFromPoint(e.clientX, e.clientY)
    if (target instanceof HTMLButtonElement && target.dataset.cell !== undefined)dot(Number(target.dataset.cell), true)
  }
  window.addEventListener('pointerup', () => drawing = false)
  window.addEventListener('pointercancel', () => drawing = false)
  function show(w: Wrap) {
    cloth = w
    for (const [i, t] of tools.entries()) {
      t.setAttribute('aria-pressed', String(i === pen))
      t.style.setProperty('--swatch', threads[w[badgeThreads[i]]])
    }
    for (const [i, b] of squares.entries()) {
      const n = Number(w.badge[i])
      b.style.background = threads[w[badgeThreads[n]]]
      b.setAttribute('aria-label', 'Row ' + (Math.floor(i / across) + 1) + ' column ' + (i % across + 1) + ' · ' + (n ? w[badgeThreads[n]] : 'unstitched'))
    }
  }
  return show
}

export function loomEditor(read: () => Values | undefined, remember: () => void, turn: (rear: boolean) => void) {
  const fold = el<HTMLDetailsElement>('panel')
  let w = firstWrap
  let undo: Wrap[] = []
  const file = el<HTMLInputElement>('file')
  const note = el('note')
  const back = el<HTMLButtonElement>('undo')
  function change(patch: Partial<Wrap>, stroke = false) {
    if (!read()) return
    if (!stroke)undo = [...undo.slice(1 - maxUndo), w]
    w = { ...w, ...patch }
    note.textContent = ''
    publish()
  }
  const views = [choices(change), dyes(change), pad(change)]
  function publish() {
    const values = read()
    if (!values) return
    values.wrap = threadCode(w)
    remember()
    for (const show of views)show(w)
    back.disabled = !undo.length
  }
  fold.ontoggle = () => {
    if (!fold.open || !read()) return
    publish()
    turn(true)
  }
  el('rear').onclick = () => turn(true)
  el('front').onclick = () => turn(false)
  el('clear').onclick = () => change({ badge: empty })
  el('boat').onclick = () => change({ badge: firstWrap.badge })
  back.onclick = () => {
    w = undo.pop() ?? w
    publish()
  }
  el('remove').onclick = () => {
    const values = read()
    if (values) delete values.wrap
    fold.open = false
    remember()
  }
  el('save').onclick = () => {
    exportDraftJson('my-wrap.json', wrapFile(w))
    note.textContent = 'Wardrobe → Wrap → Open wrap in the game.'
  }
  el('png').onclick = () => {
    const link = document.createElement('a')
    link.download = 'cloth.png'
    link.href = inkCanvas(w).toDataURL()
    link.click()
    note.textContent = 'Cloth print only. Save JSON to wear the wrap.'
  }
  el('open').onclick = () => file.click()
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ''
    if (!f) return
    const target = read()
    const design = await openWrap(f)
    if (target !== read() || !target || !fold.open) return
    if (design)change(design)
    note.textContent = design ? 'Wrap opened.' : 'Choose an exported wrap JSON file.'
  }
  return (saved: unknown) => {
    const values = read()
    fold.open = false
    note.textContent = ''
    undo = []
    const prior = unpackWrap(saved)
    w = prior ?? firstWrap
    if (prior && values) values.wrap = threadCode(prior)
  }
}
