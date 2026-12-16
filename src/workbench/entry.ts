if (new URLSearchParams(location.search).get('view') === 'wildlife') {
  const layout = document.querySelector<HTMLTemplateElement>('#observatory')!
  document.body.replaceChildren(layout.content.cloneNode(true))
  void import('./observatory')
}
else void import('./main')
