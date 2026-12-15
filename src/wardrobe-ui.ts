import {
  appearancePartKeys,
  appearanceParts,
  defaultAppearance,
  isEveryday,
  outfitRequirement,
  readAppearance,
  skinTones,
  uniforms,
  wearsSwimsuit,
} from './crew-appearance'
import type { CrewAppearance, Uniform } from './crew-appearance'
import { palettes } from './wardrobe-palette'
import { daySeconds } from './weather'
import { clothingCatalog, onRail, fitting, clothingIds, ownsClothing, shopItemFor, type ClothingId } from './clothing-catalog'
import type { ClothingPurchaseResult, Player, Snapshot } from './protocol'
import { fittingWrap } from './fitting-wrap'
import { thumbnail } from './counter-portraits'
import { createWardrobePreview } from './wardrobe-preview'
import { farmingQualified } from './farm-orders'
import { pieceSlots } from './wardrobe-stock'

import { fittings, openFrames } from './frames'

const looks: Record<string, CrewAppearance> = {
  Sunbeam: { stature: 'low', uniform: 'amber', skin: 'cocoa', face: 'round', hair: 'puff', hairColor: 'black', mouth: 'wide', hat: 'none', glasses: 'wing', enamel: 'rose', iris: 'amber', trousers: 'sand-shorts', shoes: 'brown' },
  Poet: { stature: 'tall', uniform: 'blue', skin: 'ivory', build: 'lean', hair: 'plaits', hairColor: 'copper', iris: 'moss', ears: 'large', nose: 'small', glasses: 'round', enamel: 'jade', hat: 'none', trousers: 'sand' },
  Skipper: { uniform: 'blue', skin: 'sienna', build: 'broad', face: 'long', nose: 'broad', whiskers: 'beard', hairColor: 'frost', hair: 'coils', hat: 'amber', glasses: 'mono', enamel: 'gold', trousers: 'slate' },
  Plum: { uniform: 'amber', skin: 'olive', face: 'oval', hair: 'tail', hairColor: 'plum', iris: 'sea', glasses: 'square', gauge: 'chunky', enamel: 'pearl', lens: 'smoke', hat: 'none', shirt: 'blue', trousers: 'slate-shorts' },
}
const swatchPreviewSize = 88

function control<T extends HTMLElement>(dialog: HTMLDialogElement, selector: string) {
  return dialog.querySelector<T>(selector)!
}

function optionList(choices: Readonly<Record<string, string>>) {
  return Object.entries(choices).map(([value, label]) => new Option(label, value))
}

function bindMirror(dialog: HTMLDialogElement, form: HTMLFormElement, mirror: () => ReturnType<typeof createWardrobePreview> | undefined, current: () => CrewAppearance, refreshDraft: () => void) {
  const tabs = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-section]'))
  const status = control(dialog, '#file-result')
  const walk = control<HTMLButtonElement>(dialog, '[data-walk]')
  const picker = control<HTMLSelectElement>(dialog, '#style-picker')
  const favourite = control<HTMLButtonElement>(dialog, '#load-look')
  const pin = control<HTMLButtonElement>(dialog, '#pin-look')
  const upload = control<HTMLInputElement>(dialog, '#read-design')
  let saved = defaultAppearance
  let storageKey = ''
  const wrap = fittingWrap(dialog, refreshDraft)
  function section(id: string) {
    for (const tab of tabs) {
      const on = tab.dataset.section === id
      tab.setAttribute('aria-pressed', String(on))
      control(dialog, '#' + tab.dataset.section).hidden = !on
    }
    const close = id !== 'everyday-pieces' && id !== 'wrap-parts'
    control(dialog, '#uniform-line').hidden = close
    mirror()?.view(id === 'wrap-parts', close)
  }
  for (const tab of tabs)tab.onclick = () => section(tab.dataset.section!)
  function tryOn(a: CrewAppearance) {
    wrap.set(a.wrap)
    for (const field of form.querySelectorAll<HTMLSelectElement>('select[name]')) {
      field.value = a[field.name as keyof CrewAppearance] ?? 'default'
    }
    refreshDraft()
  }
  picker.onchange = () => {
    if (looks[picker.value])tryOn({ ...looks[picker.value], wrap: current().wrap })
    picker.value = ''
  }
  pin.onclick = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(current()))
      favourite.disabled = false
      pin.textContent = '★ Saved here'
    }
    catch { pin.textContent = 'Storage unavailable' }
  }
  favourite.onclick = () => {
    try {
      tryOn(readAppearance(JSON.parse(localStorage.getItem(storageKey) ?? 'null')))
    }
    catch { favourite.disabled = true }
  }
  control(dialog, '#reset-look').onclick = () => tryOn(saved)
  control(dialog, '#wear-frames').onclick = () => upload.click()
  upload.onchange = async () => {
    const file = upload.files?.[0]
    upload.value = ''
    if (!file) return
    const key = storageKey
    const frames = await openFrames(file)
    if (!dialog.open || key !== storageKey) return
    if (frames)tryOn({ ...current(), ...frames })
    status.textContent = frames ? 'Try them on. Apply to wear.' : 'Choose a glasses design from the Workbench.'
  }
  walk.onclick = () => {
    const on = walk.getAttribute('aria-pressed') !== 'true'
    walk.setAttribute('aria-pressed', String(on))
    walk.textContent = on ? 'Stand' : 'Walk'
    mirror()?.walk(on)
  }
  control(dialog, '[data-view=close]').onclick = () => mirror()?.view(false, true)
  function open(player: Player) {
    saved = player.appearance ?? defaultAppearance
    storageKey = 'juniper:favourite:' + player.id
    try {
      favourite.disabled = !localStorage.getItem(storageKey)
    }
    catch { favourite.disabled = true }
    status.textContent = ''
    walk.textContent = 'Walk'
    walk.setAttribute('aria-pressed', 'false')
    section('everyday-pieces')
    tryOn(saved)
  }
  return { pin, open }
}

export function createWardrobe(dialog: HTMLDialogElement, apply: (appearance: CrewAppearance) => void) {
  const form = control<HTMLFormElement>(dialog, 'form')
  const uniform = control<HTMLSelectElement>(dialog, '[name=uniform]')
  const skin = control<HTMLSelectElement>(dialog, '[name=skin]')
  const canvas = control<HTMLCanvasElement>(dialog, 'canvas')
  const front = control<HTMLButtonElement>(dialog, '[data-view=front]')
  const back = control<HTMLButtonElement>(dialog, '[data-view=back]')
  const applyButton = control<HTMLButtonElement>(dialog, '[type=submit]')
  const availability = control(dialog, '#outfit-requirement')
  const everyday = control<HTMLFieldSetElement>(dialog, '#everyday-pieces')
  const previewStatus = control(dialog, '#wardrobe-preview-status')
  let preview: ReturnType<typeof createWardrobePreview> | undefined
  let draft = defaultAppearance
  let mission: Snapshot['mission'] = 'delivery'
  let qualifiedFarmer = false
  let owned: ClothingId[] = []
  uniform.append(...optionList(Object.fromEntries(Object.entries(uniforms).map(([id, outfit]) => [id, outfit.name]))))
  skin.append(...optionList(Object.fromEntries(Object.entries(skinTones).map(([id, tone]) => [id, tone.name]))))

  const fitting = bindMirror(dialog, form, () => preview, () => draft, refreshDraft)
  for (const key of appearancePartKeys) {
    const { label, choices } = appearanceParts[key]
    const row = document.createElement('label')
    const caption = document.createElement('span')
    caption.textContent = label
    const select = document.createElement('select')
    select.name = key
    select.append(...optionList({ default: 'Crew default', ...choices }))
    row.append(caption, select)
    const group = Object.hasOwn(fittings, key) ? '#lens-parts' : ['hair', 'hairColor', 'whiskers'].includes(key) ? '#hair-parts' : pieceSlots.some((slot) => slot === key) ? '#everyday-pieces' : '#personal-parts'
    control(dialog, group).append(row)
  }
  control(dialog, '#lens-parts').append(control(dialog, '#wear-design'))
  const paintChoices = palettes(form)
  const pieceSelects = pieceSlots.map((slot) => ({ slot, field: control<HTMLSelectElement>(dialog, `[name=${slot}]`) }))
  const trousers = control<HTMLSelectElement>(dialog, '[name=trousers]')

  function refreshAccess() {
    for (const option of uniform.options) {
      const id = option.value as Uniform
      const locked = outfitRequirement(id, mission, owned.includes('angler'), qualifiedFarmer)
      option.textContent = id === 'default' ? 'Everyday clothes' : uniforms[id].name + (locked ? ' · Locked' : '')
    }
    for (const { slot, field } of pieceSelects) {
      for (const option of field.options) {
        const item = shopItemFor(slot, option.value)
        if (item) option.textContent = clothingCatalog[item].name + (owned.includes(item) ? '' : ' · Locked')
      }
    }
    const item = isEveryday(draft.uniform)
      ? pieceSelects
          .filter(({ field }) => !field.disabled)
          .map(({ slot }) => shopItemFor(slot, draft[slot]))
          .find((id) => id && !owned.includes(id))
      : undefined
    const reason = outfitRequirement(draft.uniform, mission, owned.includes('angler'), qualifiedFarmer)
      ?? (item ? `Buy the ${clothingCatalog[item].name} at the Seabrook clothing counter.` : undefined)
    const note = wearsSwimsuit(draft)
      ? 'The swimsuit covers your top and bottoms.'
      : isEveryday(draft.uniform) ? '' : 'Your everyday clothes are saved for when you change back.'
    availability.textContent = reason ?? note
    applyButton.disabled = Boolean(reason)
    paintChoices()
  }

  function refreshDraft() {
    // Disabled everyday selects still hold the pieces to restore after wearing a work outfit.
    draft = readAppearance(Object.fromEntries(Array.from(form.querySelectorAll<HTMLSelectElement | HTMLInputElement>('select,#wrap-code'), (select) => [select.name, select.value])))
    fitting.pin.textContent = '★ Save favourite'
    everyday.disabled = !isEveryday(draft.uniform)
    trousers.disabled = wearsSwimsuit(draft)
    refreshAccess()
    preview?.show(draft)
  }

  function update(state: Snapshot, player: Player) {
    const next = clothingIds.filter((id) => ownsClothing(player, id))
    const farmAccess = farmingQualified(state.farmWork.progress.stage)
    if (state.mission === mission && next.join() === owned.join() && farmAccess === qualifiedFarmer) return
    mission = state.mission
    qualifiedFarmer = farmAccess
    owned = next
    if (dialog.open) refreshAccess()
  }

  function open(state: Snapshot, player: Player) {
    update(state, player)
    fitting.open(player)
    previewStatus.hidden = true
    front.disabled = back.disabled = false
    dialog.showModal()
    try {
      preview = createWardrobePreview(canvas, player.appearanceBase ?? player.id)
      preview.show(draft)
    }
    catch {
      previewStatus.hidden = false
      front.disabled = back.disabled = true
    }
  }

  form.addEventListener('change', refreshDraft)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (applyButton.disabled) return
    apply(draft)
    dialog.close()
  })
  control(dialog, '[data-close]').addEventListener('click', () => dialog.close())
  front.addEventListener('click', () => preview?.view(false))
  back.addEventListener('click', () => preview?.view(true))
  dialog.addEventListener('close', () => {
    preview?.dispose()
    preview = undefined
  })
  return { open, update }
}

function coinAmount(coins: number) {
  return `${coins} ${coins === 1 ? 'coin' : 'coins'}`
}

export function createClothingCounter(dialog: HTMLDialogElement, buy: (id: ClothingId) => void, wear: (look: CrewAppearance) => void) {
  const owner = control(dialog, '#counter-owner')
  const balance = control(dialog, '#counter-balance')
  const note = control(dialog, '#counter-note')
  const stock = control(dialog, '#counter-stock')
  const category = control<HTMLSelectElement>(dialog, '#counter-category')
  const confirm = control<HTMLButtonElement>(dialog, '#counter-pay')
  const itemName = control(dialog, '#counter-selection')
  let pending: ClothingId | undefined, selected: ClothingId | undefined
  let preview: ReturnType<typeof createWardrobePreview> | undefined
  let shopper: Player
  let clock = 0, coins = 0, here = false
  const rows = clothingIds.map((id) => {
    const { name, price, slot } = clothingCatalog[id]
    const { src, alt } = thumbnail(id)
    const card = document.createElement('li')
    const button = document.createElement('button')
    button.className = 'counter-item'
    button.type = 'button'
    button.dataset.clothingItem = id
    const image = new Image(swatchPreviewSize, swatchPreviewSize)
    image.src = src
    image.alt = alt
    const label = document.createElement('span')
    button.onclick = () => {
      selected = id
      note.textContent = ''
      preview?.show(fitting(shopper.appearance ?? defaultAppearance, id))
      refresh()
    }
    button.append(image, label)
    card.append(button)
    stock.append(card)
    return { id, slot, card, button, name, label, price }
  })
  function refresh() {
    balance.textContent = 'Crew bank · ' + coinAmount(coins)
    for (const { id, button, card, slot, label, name, price } of rows) {
      const owned = ownsClothing(shopper, id)
      card.hidden = (!owned && !onRail(id, clock)) || (category.value !== 'all' && category.value !== slot)
      button.setAttribute('aria-pressed', String(selected === id))
      label.textContent = name + ' · ' + (owned ? 'Owned' : coinAmount(price))
    }
    confirm.hidden = !selected
    if (!selected) {
      itemName.textContent = 'Choose a piece to try it on.'
      return
    }
    const owned = ownsClothing(shopper, selected)
    const { name, price } = clothingCatalog[selected]
    itemName.textContent = name + (owned ? '' : ' · for you')
    confirm.textContent = owned ? 'Wear now' : !onRail(selected, clock) ? 'Returns another day' : 'Spend ' + coinAmount(price) + ' from crew bank'
    confirm.disabled = !!pending || !here || (!owned && (coins < price || !onRail(selected, clock)))
  }
  confirm.onclick = () => {
    if (!selected || pending || !here) return
    if (ownsClothing(shopper, selected)) {
      wear(fitting(shopper.appearance ?? defaultAppearance, selected))
      dialog.close()
    }
    else {
      pending = selected
      confirm.disabled = true
      buy(selected)
    }
  }
  category.onchange = () => {
    selected = undefined
    preview?.show(shopper.appearance ?? defaultAppearance)
    stock.scrollTop = 0
    refresh()
  }
  function update(state: Snapshot, player: Player, atCounter: boolean) {
    if (!dialog.open) return
    const changed = coins !== state.crewCoins || here !== atCounter || Math.floor(clock / daySeconds) !== Math.floor(state.islandTime / daySeconds) || shopper.ownedClothes?.length !== player.ownedClothes?.length || shopper.ownsAngler !== player.ownsAngler
    shopper = player
    coins = state.crewCoins
    here = atCounter
    clock = state.islandTime
    if (changed)refresh()
  }
  function open(state: Snapshot, player: Player, atCounter: boolean) {
    owner.textContent = 'For ' + (player.name || 'Crew ' + (player.id + 1)) + ' · Work clothes change daily and return.'
    note.textContent = ''
    shopper = player
    selected = pending = undefined
    category.value = 'all'
    dialog.showModal()
    stock.scrollTop = 0
    try {
      preview = createWardrobePreview(control(dialog, 'canvas'), player.appearanceBase ?? player.id)
      preview.show(player.appearance ?? defaultAppearance)
    }
    catch { note.textContent = '3D preview unavailable.' }
    update(state, player, atCounter)
    refresh()
  }
  control(dialog, '[data-close]').onclick = () => dialog.close()
  control(dialog, '[data-turn]').onclick = () => preview?.view(true)
  control(dialog, '[data-front]').onclick = () => preview?.view(false)
  dialog.onclose = () => {
    preview?.dispose()
    preview = undefined
  }
  return {open, update, result(id: ClothingId, result: ClothingPurchaseResult) {
    if (pending === id)pending = undefined
    const { name, price } = clothingCatalog[id]
    const results: Record<ClothingPurchaseResult, string> = {
      'bought': name + ' is in your wardrobe.',
      'already-owned': name + ' is already in your wardrobe.',
      'insufficient-funds': 'The crew bank needs ' + coinAmount(price) + '.',
      'away': 'Step up to the clothing counter with your hands free.',
      'rotated': 'The rail changed. This piece will return. No coins spent.',
    }
    note.textContent = results[result]
    refresh()
  }}
}
