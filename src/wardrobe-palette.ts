import { appearanceParts, everydayColors, hairColors, skinTones } from './crew-appearance'
import { salon } from './assets/geometry/salon'
import { shopTops } from './wardrobe-stock'

const palette: Record<string, Record<string, string>> = {
  skin: Object.fromEntries(Object.entries(skinTones).map(([k, v]) => [k, v.color])),
  hairColor: hairColors,
  iris: salon.iris,
  enamel: salon.enamel,
  shirt: Object.fromEntries(Object.entries({ ...everydayColors, ...shopTops }).map(([k, v]) => [k, v.color])),
}
const icons: Record<string, Record<string, string>> = {
  glasses: { none: '∅', round: '○‿○', square: '▢ ▢', wing: '◥ ◤', mono: '◯' },
}
export function palettes(form: HTMLFormElement) {
  const controls: { field: HTMLSelectElement, button: HTMLButtonElement, key: string }[] = []
  for (const field of form.querySelectorAll<HTMLSelectElement>('select[name]')) {
    const colors = palette[field.name], symbols = icons[field.name]
    if (!colors && !symbols) continue
    const group = document.createElement('div')
    group.className = 'dye-row'
    group.role = 'group'
    const title = field.name === 'skin' ? 'Skin tone' : appearanceParts[field.name as keyof typeof appearanceParts].label
    group.setAttribute('aria-label', title + ' choices')
    for (const option of field.options) {
      const key = option.value
      if (key === 'default') continue
      const button = document.createElement('button')
      button.type = 'button'
      if (colors)button.style.setProperty('--swatch', colors[key])
      else button.textContent = symbols[key]
      button.onclick = () => {
        field.value = key
        field.dispatchEvent(new Event('change', { bubbles: true }))
      }
      group.append(button)
      controls.push({ field, button, key })
    }
    field.closest('label')?.after(group)
  }
  return () => {
    for (const { field, button, key } of controls) {
      button.setAttribute('aria-pressed', String((field.value === 'default' ? field.dataset.initial : field.value) === key))
      const option = Array.from(field.options).find((o) => o.value === key)!
      button.title = option.textContent ?? key
      button.setAttribute('aria-label', button.title)
    }
  }
}
