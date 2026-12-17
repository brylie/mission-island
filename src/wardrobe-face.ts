import { fittings, opticalDefaults } from './frames.ts'
import { pieceSlots } from './wardrobe-stock.ts'
import { appearanceParts, defaultAppearance, everydayPortrait, type CrewAppearance } from './crew-appearance.ts'
import { expressionNames, readExpression } from './assets/crew-expression.ts'
import type { createWardrobePreview, PortraitAngle } from './wardrobe-preview.ts'

const features = ['face', 'ears', 'nose', 'mouth', 'eyes', 'brows'] as const
const angles = ['close', 'quarter', 'profile'] as const

export function groupFor(key: string) {
  if (Object.hasOwn(fittings, key)) return '#lens-parts'
  if (pieceSlots.some((slot) => slot === key)) return '#everyday-pieces'
  if (['hair', 'hairColor', 'whiskers'].includes(key)) return '#hair-parts'
  if (['stature', 'build'].includes(key)) return '#build-parts'
  if (['iris', 'eyes', 'brows'].includes(key)) return '#eye-parts'
  return '#face-shape'
}

export function mirrorDefaults(base: number): CrewAppearance {
  const identity = everydayPortrait(defaultAppearance, base)
  return { ...opticalDefaults, glasses: 'none', build: 'medium', stature: 'medium', whiskers: 'none', details: 'none', ears: 'regular', ...identity, skin: base === 0 ? 'light' : 'medium' }
}

export function nextFeature(key: typeof features[number], value: string, initial: string, step: number) {
  const choices = Object.keys(appearanceParts[key].choices)
  const index = choices.indexOf(value === 'default' ? initial : value)
  const next = choices[(index + step + choices.length) % choices.length]
  return next === initial ? 'default' : next
}

export function mixedFace(current: CrewAppearance, random = Math.random): CrewAppearance {
  const shape = features.map((key) => {
    const choices = Object.keys(appearanceParts[key].choices).filter((value) => value !== current[key])
    return [key, choices[Math.floor(random() * choices.length)]] as const
  })
  return { ...current, ...Object.fromEntries(shape) }
}

export function faceControls(dialog: HTMLDialogElement, current: () => CrewAppearance, refresh: () => void) {
  const face = dialog.querySelector<HTMLElement>('#personal-parts')!
  const undo = face.querySelector<HTMLButtonElement>('#undo-face')!
  const status = face.querySelector<HTMLElement>('.face-feedback')!
  const fields = features.map((key) => ({ key, select: face.querySelector<HTMLSelectElement>(`[name=${key}]`)! }))
  let prior: CrewAppearance | undefined
  let defaults = mirrorDefaults(0)
  function reset() {
    prior = undefined
    undo.disabled = true
    status.textContent = ''
  }
  function show(look: CrewAppearance) {
    for (const { key, select } of fields) select.value = look[key] ?? 'default'
    refresh()
    status.textContent = fields.map(({ select }) => select.selectedOptions[0].text).join(', ')
  }
  face.querySelector<HTMLButtonElement>('#mix-face')!.onclick = () => {
    prior = current()
    undo.disabled = false
    show(mixedFace({ ...defaults, ...prior }))
  }
  undo.onclick = () => {
    if (prior) show(prior)
    reset()
    status.textContent = 'Previous features restored'
  }
  for (const { key, select } of fields) {
    const row = select.closest('label')!
    const controls = document.createElement('div')
    controls.className = 'face-step'
    row.after(controls)
    row.htmlFor = select.id = 'face-' + key
    controls.append(row)
    for (const step of [-1, 1]) {
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', (step < 0 ? 'Previous ' : 'Next ') + appearanceParts[key].label.toLowerCase())
      button.textContent = step < 0 ? '‹' : '›'
      button.onclick = () => {
        select.value = nextFeature(key, select.value, defaults[key]!, step)
        select.dispatchEvent(new Event('change', { bubbles: true }))
        status.textContent = appearanceParts[key].label + ' · ' + select.selectedOptions[0].text
      }
      if (step > 0) controls.append(select)
      controls.append(button)
    }
  }
  function open(base: number) {
    defaults = mirrorDefaults(base)
    for (const [key, value] of Object.entries(defaults)) {
      if (key === 'uniform' || pieceSlots.some((slot) => slot === key)) continue
      const field = dialog.querySelector<HTMLSelectElement>(`select[name="${key}"]`)!
      const option = Array.from(field.options).find((item) => item.value === value)
      if (!option) continue
      field.dataset.initial = value
      field.options[0].text = option.text + ' · default'
    }
  }
  return { reset, open }
}

export function mirrorViews(dialog: HTMLDialogElement, mirror: () => ReturnType<typeof createWardrobePreview> | undefined) {
  const button = (view: string) => dialog.querySelector<HTMLButtonElement>(`[data-view=${view}]`)!
  const mood = dialog.querySelector<HTMLElement>('#mirror-mood')!
  const expression = mood.querySelector('select')!
  const walk = dialog.querySelector<HTMLButtonElement>('[data-walk]')!
  for (const [value, label] of Object.entries(expressionNames)) expression.add(new Option(label, value))
  expression.onchange = () => mirror()?.expression(readExpression(expression.value))
  const views = dialog.querySelectorAll<HTMLButtonElement>('[data-view]')
  function mark(active?: string) {
    for (const item of views) item.setAttribute('aria-pressed', String(item.dataset.view === active))
  }
  dialog.querySelector('canvas')!.addEventListener('pointermove', (event) => {
    if (event.buttons) mark()
  })
  function view(rear: boolean, angle?: PortraitAngle) {
    mark(angle ?? (rear ? 'back' : 'front'))
    const close = Boolean(angle)
    button('close').textContent = close ? 'Front' : 'Zoom to face'
    button('front').textContent = close ? 'Full body' : 'Front'
    button('quarter').hidden = button('profile').hidden = mood.hidden = !close
    button('back').hidden = walk.hidden = close
    if (close) {
      walk.textContent = 'Walk'
      walk.setAttribute('aria-pressed', 'false')
      mirror()?.walk(false)
    }
    else {
      expression.value = 'auto'
      mirror()?.expression('auto')
    }
    mirror()?.view(rear, angle)
  }
  for (const angle of angles) button(angle).onclick = () => view(false, angle)
  button('front').onclick = () => view(false)
  button('back').onclick = () => view(true)
  // Keep the exact orbit, zoom and expression when moving between portrait tabs.
  return (rear: boolean, close: boolean) => {
    if (!close || mood.hidden) view(rear, close ? 'close' : undefined)
  }
}
