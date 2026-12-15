import { starterFeatures } from '../worlds/starter/sites'

export function bindFurnishingList(furnishSelect: HTMLSelectElement) {
  furnishSelect.append(...starterFeatures.map((f) => new Option(f.name, f.site)))
  furnishSelect.addEventListener('change', () => {
    if (furnishSelect.value) location.hash = 'site-' + furnishSelect.value + '?stage=island'
    furnishSelect.value = ''
  })
}
