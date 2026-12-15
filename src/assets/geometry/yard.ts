export const yard = {
  west: -48.73,
  south: 4.12,
  unit: 0.55,
  columns: 12,
  rows: 16,
  invitation: { x: -48.56, z: 3.66, y: 0.035 },
  border: 1.14,
  front: 1.98,
  seats: [2, 3, 4, 6],
  turns: 4,
  colours: [
    { label: 'Bay blue', paint: '#386777', pale: '#92c3bf', edge: '#214150' },
    { label: 'Persimmon', paint: '#ba5334', pale: '#ffb578', edge: '#823f30' },
    { label: 'Pea green', paint: '#658255', pale: '#c6d27c', edge: '#394f44' },
    { label: 'Plum', paint: '#84445c', pale: '#df96a3', edge: '#522f46' },
    { label: 'Marigold', paint: '#e29b39', pale: '#ffe096', edge: '#995035' },
  ],
} as const

// Catalogue keys are stable across reorderings. Columns and rows reserve
// clearance around the actual solid. Each of the two small chairs is its own piece.
export const yardStock = [
  { id: 'rail', name: 'Two by the sea', hint: 'A bench for two', price: 0, span: [4, 2], size: [1.93, 0.86, 0.71], colour: 0 },
  { id: 'runner', name: 'Sunrise rug', hint: 'Slide it under your furniture', price: 0, span: [5, 4], size: [2.67, 0.019, 2.13], colour: 1 },
  { id: 'glow', name: 'Porch light', hint: 'Glows at dusk', price: 0, span: [1, 1], size: [0.47, 1.48, 0.47], colour: 4 },
  { id: 'reads', name: 'Book basket', hint: 'A little travelling library', price: 0, span: [2, 1], size: [0.83, 0.51, 0.49], colour: 2 },
  { id: 'cup', name: 'Tea for two', hint: 'Set the table', price: 0, span: [2, 2], size: [0.93, 0.72, 0.93], colour: 4 },
  { id: 'petals', name: 'Barrel garden', hint: 'A tumble of tiny sails', price: 0, span: [2, 2], size: [0.81, 0.93, 0.81], colour: 3 },
  { id: 'blue', name: 'Captain’s chair', hint: 'Turn it to face a friend', price: 0, span: [2, 2], size: [0.83, 0.86, 0.71], colour: 0 },
  { id: 'gold', name: 'Mate’s chair', hint: 'Room for one', price: 0, span: [2, 2], size: [0.83, 0.86, 0.71], colour: 4 },
  { id: 'wind', name: 'Sail spinner', hint: 'Turns with the breeze', price: 1, span: [2, 1], size: [0.97, 1.54, 0.48], colour: 1 },
  { id: 'looms', name: 'Tide rug', hint: 'Diamond waves', price: 2, span: [4, 3], size: [2.12, 0.019, 1.58], colour: 0 },
  { id: 'bowl', name: 'Bird bath', hint: 'A shell full of sky', price: 2, span: [2, 2], size: [0.91, 0.7, 0.91], colour: 2 },
  { id: 'maps', name: 'Star library', hint: 'A shelf of sea stories', price: 3, span: [3, 1], size: [1.48, 1.27, 0.5], colour: 3 },
  { id: 'house', name: 'Button’s house', hint: 'Bring the little loft passenger home', price: 0, span: [2, 2], size: [0.94, 0.9, 0.95], colour: 1 },
  { id: 'model', name: 'Penny’s cradle', hint: 'Print the little mailboat with Kit', price: 0, span: [3, 2], size: [1.45, 1.17, 0.83], colour: 0 },
] as const
