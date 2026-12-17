export function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const part = document.createElement(tag)
  part.textContent = text
  part.className = className
  return part
}

export function button(text: string, action: () => void, className = '') {
  const part = element('button', text, className)
  part.type = 'button'
  part.onclick = action
  return part
}

export function byId<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

export function label(id: string) {
  return id.split(/[-_:]/).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}
