import { clothingCatalog, type ClothingId } from './clothing-catalog'
import anglerThumb from './assets/harbor-angler.webp'
import coralThumb from './assets/coral-shirt.webp'
import swimsuitThumb from './assets/lagoon-swimsuit.webp'

const starterThumbnails = {
  'angler': { src: anglerThumb, alt: 'Shirt, trousers, cap, and shoes displayed separately' },
  'coral-shirt': { src: coralThumb, alt: 'Coral shirt with pale collar and cuffs' },
  'lagoon-swimsuit': { src: swimsuitThumb, alt: 'Teal one-piece swimsuit with short legs' },
}
const collectionThumbnails = import.meta.glob<string>('./assets/clothing/*.webp', { eager: true, query: '?url', import: 'default' })

export function thumbnail(id: ClothingId) {
  if (id === 'angler' || id === 'coral-shirt' || id === 'lagoon-swimsuit') return starterThumbnails[id]
  if (id === 'oilskin' || id === 'apron' || id === 'fieldcoat' || id === 'signal') return { src: new URL(`./assets/tailoring/${id}.webp`, import.meta.url).href, alt: '' }
  return { src: collectionThumbnails[`./assets/clothing/${id}.webp`], alt: `${clothingCatalog[id].name} shown by itself` }
}
