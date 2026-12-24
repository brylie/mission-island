// Linocut shapes for the seed box and market tickets, in a 72 × 64 frame.
const ink = '#28473e'
const leaf = '#458455'
const light = '#9ebc52'
const ochre = '#e69532'
const clay = '#bf552d'
const cream = '#fff6db'
const blue = '#287774'
const straw = '#f2c56e'
const root = '#87513b'
const plate = 'M6 28 C7 61 63 61 66 28 L64 29 C56 44 14 43 6 28Z'
const rim = 'M6 27 C6 9 66 9 66 27 C66 46 6 46 6 27Z'
const curl = 'M25 29 C34 20 54 28 41 30 C35 31 34 29 36 28'
const bottle = 'M29 9 H43 V21 C43 26 52 28 52 34 V52 Q52 57 45 57 H27 Q20 57 20 52 V34 C20 28 29 26 29 21Z'
const cap = 'M27 13 V7 Q27 5 30 5 H42 Q45 5 45 7 V13Z'
const label = 'M20 33 Q36 36 52 33 V47 Q36 50 20 47Z'
const can = 'M14 20 L18 51 Q36 59 54 51 L58 20Z'
const handle = 'M16 19 C19 -2 54 0 56 19'
const hoop = 'M13 18 Q36 21 59 18 V24 Q36 27 13 24 Z'
const gloss = 'M21 29 L23 43'
const gold = '#daa446'
const bowlShine = 'M16 40 Q20 45 26 46'
const spoon = 'M46 23 L61 6 Q66 4 65 10 L51 25'
const soup = 'M9 29 C16 18 55 18 63 29 C57 41 15 41 9 29Z'
const crumb = 'M28 29 l4 -3 4 4 -5 3Z M44 28 l5 -2 3 4 -7 2Z'
const peas = 'M19 27 a3 3 0 1 1 1 1 M41 32 a3 3 0 1 1 1 1 M33 26 a2 2 0 1 1 1 1'
export const farmSymbols = {
  carrot: [
    ['M45 24 C46 5 63 7 52 19 C71 8 71 27 51 24 C68 31 53 37 45 24Z', leaf],
    ['M36 19 C46 14 55 23 48 32 C39 44 10 58 8 54 C6 50 23 25 36 19Z', '#ef842c'],
    ['M27 28 l7 5 M19 38 l4 3 M32 44 l-3 -4 M44 36 l-5 -3', 'none'],
    ['M42 13 Q40 3 45 6 L47 16', light],
  ],
  peas: [
    ['M12 43 Q22 22 42 17 Q56 15 58 11 C64 40 39 61 9 48Z', leaf],
    ['M12 43 Q39 42 58 11 C62 43 32 54 12 43Z', light],
    ['M52 17 C55 3 64 6 63 13 C62 17 58 13 61 12 M13 44 L7 49', 'none'],
    ['M17 39 a7 7 0 1 1 14 0 a7 7 0 1 1 -14 0 M29 33 a7 7 0 1 1 14 0 a7 7 0 1 1 -14 0 M40 24 a7 7 0 1 1 14 0 a7 7 0 1 1 -14 0', '#bfdb68'],
  ],
  squash: [
    ['M31 22 C37 16 31 5 42 6 L44 10 Q37 12 40 22Z', leaf],
    ['M14 21 C1 29 7 54 23 51 Q37 57 50 51 C68 51 68 18 51 19 C42 16 38 21 32 19 Q24 16 14 21Z', '#ed7d2c'],
    ['M28 19 C7 20 11 57 31 51 C43 58 62 44 53 27 Q47 17 37 21Z', ochre],
    ['M33 20 C22 22 23 53 34 53 C46 55 47 21 37 20Z', '#ffb733'],
    ['M36 15 Q16 18 19 6 Q31 4 36 15Z', light],
  ],
  milk: [[bottle, cream], [cap, blue], [label, blue], ['M28 26 L25 30 M26 51 H33', 'none']],
  goatMilk: [[bottle, cream], [cap, clay], [label, clay], ['M28 26 L25 30 M26 51 H33', 'none']],
  eggs: [
    ['M14 33 C14 15 31 6 36 21 C42 39 35 48 25 48 Q14 46 14 33Z', '#dfa071'],
    ['M32 36 C36 5 62 21 56 40 C52 55 30 54 32 36Z', cream],
    ['M7 36 Q34 42 65 36 L56 52 Q34 57 15 52Z', straw],
    ['M20 40 L23 50 M49 42 L47 50 M36 42 V51', 'none'],
  ],
  basket: [
    ['M18 29 C17 0 53 0 54 28', 'none'],
    ['M12 26 Q21 16 28 25 Q38 13 43 25 Q50 16 61 26', light],
    ['M9 29 L15 52 Q36 58 57 52 L63 29Z', straw],
    ['M7 26 Q36 30 65 26 V32 Q36 36 7 32Z', ochre],
    ['M15 39 Q36 42 58 39 M16 46 Q36 49 56 46 M23 35 L26 53 M36 36 V55 M49 35 L46 53', 'none'],
  ],
  soil: [
    ['M8 49 Q10 40 18 41 Q21 30 30 33 Q43 22 48 37 Q56 35 62 49 Q37 56 8 49Z', root],
    ['M34 34 C37 16 19 28 15 9 Q30 8 36 22 Q39 5 56 10 Q55 22 37 23 L36 32Z', leaf],
    ['M21 45 l2 -2 M32 40 l4 1 M47 44 l3 2', 'none'],
  ],
  lagoon: [[handle, 'none'], [can, blue], [hoop, cream], [gloss, 'none']],
  marigold: [[handle, 'none'], [can, gold], [hoop, cream], [gloss, 'none']],
  soup: [[plate, blue], [rim, cream], [spoon, straw], [soup, leaf], [curl, 'none'], [bowlShine, 'none']],
  mash: [[plate, clay], [rim, cream], [spoon, straw], ['M11 31 Q18 18 24 20 Q36 10 44 18 Q55 17 62 30 Q44 43 11 31Z', ochre], [curl, 'none']],
  slice: [[rim, cream], ['M13 29 L44 13 Q53 13 58 30 L57 38 L15 36Z', straw], ['M14 29 L58 30 L57 38 L15 36Z', ochre], [peas, leaf]],
  stew: [[plate, leaf], [rim, cream], [spoon, straw], [soup, ochre], [crumb, clay], [peas, light]],
  amber: [[plate, clay], [rim, cream], [spoon, straw], [soup, '#ed8a2d'], [curl, 'none'], [bowlShine, 'none']],
  custard: [['M13 26 L18 52 Q36 58 54 52 L59 26Z', cream], ['M11 25 C13 12 59 12 61 25 C59 37 13 37 11 25Z', straw], ['M20 25 C24 18 48 18 52 25 C48 31 24 31 20 25Z', gold], ['M23 38 L26 50 M36 40 V53 M49 38 L46 50', 'none']],
  dumplings: [[plate, leaf], [rim, cream], ['M14 29 a9 8 0 1 1 18 0 a9 8 0 1 1 -18 0 M39 30 a9 8 0 1 1 18 0 a9 8 0 1 1 -18 0 M27 22 a9 8 0 1 1 18 0 a9 8 0 1 1 -18 0', ochre], ['M20 26 l5 -2 M45 27 l5 -2 M33 19 l5 -2', 'none']],
  tart: [['M8 32 C8 15 64 15 64 32 L59 42 Q36 53 13 42Z', '#dc9a4d'], ['M13 31 C14 19 58 19 59 31 C57 41 15 41 13 31Z', cream], [peas, leaf], ['M18 37 l1 4 M28 41 v4 M44 41 v4 M54 37 l-1 4', 'none']],
  loaf: [['M9 32 Q9 18 21 18 H52 Q64 18 64 31 V49 H9Z', root], ['M9 32 Q9 18 21 18 Q33 18 33 32 V49 H9Z', '#dc9a4d'], ['M16 30 l5 2 M24 26 l3 4 M17 40 l5 -3 M26 38 l2 5', '#ef842c'], ['M42 25 l5 4 M52 25 l5 4', 'none']],
  pie: [['M6 34 L13 50 Q36 57 59 50 L66 34Z', blue], ['M5 33 C8 13 64 13 67 33 C58 41 14 41 5 33Z', straw], ['M36 18 V37 M20 21 L27 38 M52 21 L45 38 M10 29 Q36 21 62 29', 'none']],
  hamper: [['M18 26 C18 4 54 4 54 26', 'none'], ['M10 27 H62 L58 54 H14Z', straw], ['M7 20 H65 V29 H7Z', ochre], ['M31 26 H41 V36 H31Z', clay], ['M14 38 H60 M15 46 H58 M24 30 V54 M48 30 V54', 'none']],
  mulch: [['M7 49 Q12 38 36 38 Q60 38 65 49 Q36 56 7 49Z', root], ['M10 44 L30 36 L27 42 L48 35 L43 42 L63 45 Q36 53 10 44Z', straw], ['M36 38 V20', 'none'], ['M36 26 C24 26 20 18 20 12 C32 11 37 18 36 26 C37 17 44 10 54 12 C54 21 46 27 36 26Z', leaf]],
  nest: [['M12 28 L36 10 L60 28 V54 H12Z', '#dc9a4d'], ['M6 30 L36 6 L66 30 L61 35 L36 15 L11 35Z', blue], ['M22 48 V38 Q36 24 50 38 V48Z', ink], ['M19 46 Q36 40 53 46 L50 54 H22Z', straw]],
  lid: [['M13 28 H59 V54 H13Z', root], ['M9 24 L58 8 L62 16 L13 32Z', '#dc9a4d'], ['M13 37 H59 M13 46 H59', 'none'], ['M29 26 C27 20 34 19 32 12 M41 23 C39 17 46 16 44 9', 'none']],
  windbreak: [['M10 14 H15 V56 H10Z M27 12 H32 V56 H27Z M43 13 H48 V56 H43Z M58 12 H63 V56 H58Z', root], ['M6 22 Q20 15 31 22 T67 22 V28 Q52 35 42 28 T6 28Z', '#dc9a4d'], ['M6 36 Q20 43 31 36 T67 36 V42 Q52 35 42 42 T6 42Z', ochre]],
  benches: [['M8 22 H64 V30 H8Z', '#dc9a4d'], ['M14 30 H20 V52 H14Z M52 30 H58 V52 H52Z', root], ['M20 40 H52', 'none'], ['M12 22 H60 V17 H12Z', clay]],
} as const
export const farmDishIcons = ['soup', 'mash', 'slice', 'stew', 'amber', 'custard', 'dumplings', 'tart', 'loaf', 'pie'] as const
export const farmInk = ink
