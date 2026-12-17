import type { Entry } from './subject'

const narrow = matchMedia('(max-width: 700px)')

export function showSubjectReadout({ id, readout }: Entry) {
  const field = document.getElementById('subject-field')!
  field.hidden = !readout
  document.getElementById('subject-readout')!.textContent = readout ?? ''
  document.getElementById('subject-observations')!.textContent = ''

  // Leave the entire stage clear for a jump, including tall builds in hats.
  function place() {
    if (id === 'crew' && narrow.matches) document.getElementById('asset-description')!.after(field)
    else if (field.parentElement?.id !== 'viewport') document.getElementById('biome-field')!.before(field)
  }
  narrow.onchange = id === 'crew' ? place : null
  place()
}

if (import.meta.hot) import.meta.hot.dispose(() => {
  narrow.onchange = null
})
