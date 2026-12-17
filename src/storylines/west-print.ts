import type { WestWalk } from '../west-walk.ts'

// A souvenir drawn from the crew's choices, never from a camera or player data.
// Only fixed fragments enter the SVG. Dialogue stays in the HTML caption.
export function westPrint({ print, strips }: Pick<WestWalk, 'print' | 'strips'>) {
  if (!print) return
  const [pine, rock] = strips
  const left = (spot: number | null) => spot === 0 ? '-1' : '1'
  const placement = (spot: number | null) => spot === 0 ? 'before' : 'after'
  const crew = print === 1 ? 'One silhouette' : 'Two silhouettes'
  const alt = `${crew} in the shelter doorway against a glowing sailboat mural. Pennants point left for before and right for after. Your strips were ${placement(pine)} Pine Elbow and ${placement(rock)} Rock Turn.`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 448 224">
<defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#132f4d"/><stop offset=".35" stop-color="#497182"/><stop offset=".62" stop-color="#edaa79"/></linearGradient>
  <radialGradient id="lamp"><stop stop-color="#fffdd5"/><stop offset=".6" stop-color="#ffdc8a"/><stop offset="1" stop-color="#d37540"/></radialGradient>
  <linearGradient id="deck" x2="0" y2="1"><stop stop-color="#88442c"/><stop offset=".66" stop-color="#f6a14c"/><stop offset="1" stop-color="#75382a"/></linearGradient>
  <path id="pine" d="M0 0l-7 24 4-2-9 19 6-2-13 22 10-4-16 24 14-4-18 25 26-7v30h6V95l25 6-18-25 12 3-14-23 11 4L6 38l7 3-9-18 4 2z"/>
  <g id="flag">
    <path d="M-2 57V0h4v57" fill="#141d28" stroke="#dc9855" stroke-width="1"/>
    <path d="M1 4C18 1 24 14 46 8L34 21l12 15C24 32 19 20 1 24Z" fill="#ffead0"/>
    <path d="M1 8C16 5 26 17 42 13L33 21l10 12C24 28 16 17 1 21Z" fill="#e76932"/>
    <path d="M1 8C16 5 26 17 42 13" fill="none" stroke="#165262" stroke-width="5"/>
    <path d="M2 8C16 5 26 17 42 13" fill="none" stroke="#f8dca1" stroke-dasharray="3 3"/>
    <circle r="3" fill="#ffd68e"/>
  </g>
  <g id="walker" fill="#162233">
    <path d="M-5-42q-6-4-4-12 1-8 9-8t9 9q0 7-5 11l1 3q8 2 9 10l2 12-4 1-4-12 2 14-2 23 3 3H3L0-10-4 12h-8l3-4-1-24 2-12-5 13-4-2 4-17q1-4 8-5z" stroke="#f9b561" stroke-width=".9"/>
    <path d="M-9-38q9 4 17 0l-1 5q-7 3-15-1z" fill="#b75833"/>
    <path d="M-6-29q7-4 12 0l1 12H-7z" fill="#2f4149"/>
  </g>
</defs>
<path fill="url(#sky)" d="M0 0h448v224H0z"/>
<g fill="#ffebae"><path d="M330 15a12 12 0 1 0 10 18 15 15 0 0 1-10-18Z"/>
  <circle cx="92" cy="27" r="1.5"/><circle cx="162" cy="19" r="1"/><circle cx="287" cy="27" r="1"/>
  <path d="M117 37l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM244 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>
</g>
<path fill="#425669" d="M0 102l73-29 26 16 45-22 96 33 104-31 45 21 59-15v110H0z"/>
<g fill="#224557"><use xlink:href="#pine" x="85" y="46"/><use xlink:href="#pine" x="119" y="65"/><use xlink:href="#pine" x="359" y="48"/><use xlink:href="#pine" x="331" y="73"/></g>
<g fill="#123142"><use xlink:href="#pine" transform="translate(52 -12) scale(1.7)"/><use xlink:href="#pine" transform="translate(392 -7) scale(1.6)"/></g>
<path fill="#0c2431" d="M0 147q47-20 142 6l163-2q75-19 143-2v75H0z"/>
<path fill="#2e4750" d="M93 164l5-44 24-19 63 58 112-42 45-18 21 56-17 12Z"/>
<path fill="#15222e" d="M108 169l6-91 51-38h124l45 44 5 86Z"/>
<path fill="#70402c" d="M126 81h196v85H126z"/>
<path fill="url(#lamp)" d="M136 73h176v87H136z"/>
<path fill="#fff3ba" d="M151 79h146v64H151z" opacity=".55"/>
<g fill="#bc7143" opacity=".58"><use xlink:href="#pine" transform="translate(167 94) scale(.43)"/><use xlink:href="#pine" transform="translate(182 109) scale(.29)"/><use xlink:href="#pine" transform="translate(278 95) scale(.42)"/><use xlink:href="#pine" transform="translate(262 111) scale(.27)"/></g>
<path d="M205 128q19 4 42-1l-6 7h-29zm17-35q-12 9-16 29l16-3zm5-1q12 9 16 30l-16-3z" fill="#263951"/>
<path d="M224 88v41m0-41 13 3-13 2" fill="#2d726b" stroke="#2d726b" stroke-width="2"/>
<path d="M211 131h31l-2 2h-27z" fill="#df612c"/>
<path d="M202 138h40m-23 3h31" stroke="#edb863" stroke-width="2"/>
<path fill="#3c3230" d="M128 81l25 5-2 66-23 10zm192 0-25 5 2 66 23 10z"/>
<path fill="url(#deck)" d="M151 146h146l31 33H120z"/>
<path d="M144 153h160m-167 8h174m-183 11h192" stroke="#703f35"/>
<path fill="#3e2926" d="M120 179h208v6H120z"/>
<path fill="#344756" d="M101 80l49-41 146 2 51 39z"/>
<path fill="#111f2a" d="M95 85l13-14h227l17 14zm20-19 12-11h189l14 11zm20-16 15-12h145l15 12z"/>
<path fill="#e49048" d="M130 85h189l-4 3H132zM153 146h23v8h-25z"/>
<path fill="#216569" d="M272 146h22l3 8h-26z"/>
<path fill="#9f5834" d="M192 185h64l55 39H128z" opacity=".42"/>
${print === 1 ? '<use xlink:href="#walker" x="190" y="164"/>' : '<use xlink:href="#walker" x="190" y="164"/><use xlink:href="#walker" transform="translate(257 166) scale(-.91 .91)"/>'}
<use xlink:href="#flag" transform="translate(87 126) scale(${left(pine)} 1)"/>
<use xlink:href="#flag" transform="translate(362 133) scale(${left(rock)} 1)"/>
<g fill="#091a25"><use xlink:href="#pine" transform="translate(3 -42) scale(2.1)"/><use xlink:href="#pine" transform="translate(449 -31) scale(2)"/>
<path d="M0 224v-40l47 11-2-13 14 17 5-7 8 9 38 7 28 16zm448 0v-47l-55 18 3-15-12 19-9-9-3 12-32 4-35 18z"/></g>
<path d="M4 4h440v216H4z" fill="none" stroke="#fff1cd" stroke-width="9"/>
</svg>`
  return { alt, src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) }
}
