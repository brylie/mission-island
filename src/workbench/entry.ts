const view = new URLSearchParams(location.search).get('view')
if (view === 'storylines') {
  const layout = document.querySelector<HTMLTemplateElement>('#storylines')!
  document.body.replaceChildren(layout.content.cloneNode(true))
  void import('./storylines')
}
else if (view === 'wildlife') {
  const layout = document.querySelector<HTMLTemplateElement>('#observatory')!
  document.body.replaceChildren(layout.content.cloneNode(true))
  void import('./observatory')
}
else void import('./main')
