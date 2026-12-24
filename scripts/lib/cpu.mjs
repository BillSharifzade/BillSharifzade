// The processor from the site's hero (react/src/components/hero/HeroCpu.jsx):
// same geometry, same seed, so this is the same chip. Drawn in the package's
// own units: a 480 body with its legs reaching 40 further on every side.

import { seeded } from './draw.mjs'

const rnd = seeded(0x5b1)
const r1 = (v) => Math.round(v * 10) / 10
const rect = ([x, y, w, h]) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}z`

const DIE = { x: 78, y: 86, w: 244, h: 224 }
const ROWS = 4
const CORE = { w: 84, h: 41, gap: 3, top: 22 }
const COLUMNS = [9, DIE.w - 9 - CORE.w]

const CORES = COLUMNS.flatMap((x, side) =>
  Array.from({ length: ROWS }, (_, r) => {
    const y = CORE.top + r * (CORE.h + CORE.gap)
    const l2w = 28
    const l2x = side ? x + 1.5 : x + CORE.w - l2w - 1.5
    const lx = side ? x + l2w + 4 : x + 1.5
    const lw = CORE.w - l2w - 5.5
    const logic = []
    let yy = y + 2
    while (yy < y + CORE.h - 3) {
      const h = Math.min(5 + Math.floor(rnd() * 7), y + CORE.h - 2 - yy)
      let xx = lx
      while (xx < lx + lw - 3) {
        const w = Math.min(6 + Math.floor(rnd() * 14), lx + lw - xx)
        if (w > 2.5 && h > 2) logic.push([r1(xx), r1(yy), r1(w - 0.9), r1(h - 0.9), Math.floor(rnd() * 4)])
        xx += w
      }
      yy += h
    }
    const l1x = side ? x + l2w + 4 : x + CORE.w - l2w - 10
    return {
      box: [x, y, CORE.w, CORE.h],
      l2: [l2x, y + 1.5, l2w, CORE.h - 3],
      l1: [
        [l1x, y + 3, 5, CORE.h / 2 - 4.5],
        [l1x, y + CORE.h / 2 + 1.5, 5, CORE.h / 2 - 4.5],
      ],
      vec: [side ? x + CORE.w - 22 : x + 3, y + CORE.h - 15, 19, 12],
      logic,
    }
  }),
)

const L3 = { x: COLUMNS[0] + CORE.w + 5, y: CORE.top, h: ROWS * (CORE.h + CORE.gap) - CORE.gap }
L3.w = COLUMNS[1] - 5 - L3.x

const CAPS = [
  { d: [52, 62, 330, 340].map((y) => `M86 ${y + 2.75}h228.4`).join(''), len: 10, wide: 5.5, pitch: 15.6 },
  { d: [52, 62, 330, 340].map((x) => `M${x + 2.75} 94v212.8`).join(''), len: 10, wide: 5.5, pitch: 15.6 },
  { d: [[22, 22], [352, 22], [352, 352]].flatMap(([x, y]) => [0, 1, 2].map((b) => `M${x} ${y + b * 9 + 1.8}h24`)).join(''), len: 6, wide: 3.6, pitch: 9 },
]

// The data-matrix code: an L finder, a clock edge, seeded data.
let MATRIX = ''
for (let y = 0; y < 14; y++)
  for (let x = 0; x < 14; x++) {
    const finder = x === 0 || y === 13
    const clock = (y === 0 && x % 2 === 0) || (x === 13 && y % 2 === 1)
    if (finder || clock || (x > 0 && y > 0 && x < 13 && y < 13 && rnd() < 0.48)) MATRIX += `M${x} ${y}h1v1h-1z`
  }

const TONES = ['url(#cells)', 'url(#cells-b)', '#1b1b1e']

function face(tile, year) {
  const caps = CAPS.map(({ d, len, wide, pitch }) => {
    const end = Math.min(2.2, len * 0.24)
    return (
      `<g stroke-width="${wide}"><path d="${d}" stroke="#7b7b80" stroke-dasharray="${len} ${r1(pitch - len)}"/>` +
      `<path d="${d}" stroke="#242426" stroke-dasharray="${r1(len - 2 * end)} ${r1(pitch - len + 2 * end)}" stroke-dashoffset="${-end}"/></g>`
    )
  }).join('')
  const slices = Array.from({ length: 8 }, (_, i) => L3.y + (i * L3.h) / 8)
  const bumps = [
    [`M5 3.4H${DIE.w - 5}M5 ${DIE.h - 3.4}H${DIE.w - 5}`, (DIE.w - 10) / 45],
    [`M3.4 7V${DIE.h - 7}M${DIE.w - 3.4} 7V${DIE.h - 7}`, (DIE.h - 14) / 41],
  ]
  const boxes = CORES.map((c) => rect(c.box)).join('')
  return (
    '<rect width="400" height="400" rx="8" fill="#0c0c0d"/><rect width="400" height="400" rx="8" fill="url(#vias)"/>' +
    '<rect x=".5" y=".5" width="399" height="399" rx="7.5" fill="none" stroke="#2e2e31"/>' +
    '<g fill="none" stroke="#4a4a4e" stroke-width=".8"><circle cx="12" cy="12" r="2.4"/><circle cx="388" cy="388" r="2.4"/></g>' +
    `<g fill="none">${caps}</g><path d="M12 388V374L26 388Z" fill="#3e3e42"/>` +
    tile.text(34, 376, 'QWANTUM SB-1', { size: 8.4, fill: '#8a8a8e', spacing: 0.06 }) +
    tile.text(34, 387, `x86_64 · RUST · DUSHANBE ${year}`, { size: 6.2, fill: '#606064', spacing: 0.06 }) +
    `<path transform="translate(318 362)scale(1.9)" fill="#505054" d="${MATRIX}"/>` +
    `<rect x="${DIE.x - 5}" y="${DIE.y - 5}" width="${DIE.w + 10}" height="${DIE.h + 10}" rx="4" fill="#161618"/>` +
    `<g transform="translate(${DIE.x} ${DIE.y})"><rect width="${DIE.w}" height="${DIE.h}" fill="url(#silicon)" stroke="#45454a" stroke-width=".8"/>` +
    `<g fill="none" stroke="#3a3a40" stroke-width="1.6">${bumps.map(([d, p]) => `<path d="${d}" stroke-dasharray="1.6 ${r1(p - 1.6)}" stroke-dashoffset=".8"/>`).join('')}</g>` +
    `<path d="${rect([9, 7.5, DIE.w / 2 - 13, 11])}${rect([DIE.w / 2 + 4, 7.5, DIE.w / 2 - 13, 11])}${rect([9, DIE.h - 18.5, DIE.w - 18, 11])}" fill="url(#phy)" stroke="#fff" stroke-opacity=".3" stroke-width=".5"/>` +
    `<path d="${rect([L3.x, L3.y, L3.w, L3.h])}" fill="url(#sram)"/>` +
    `<path d="${slices.slice(1).map((y) => rect([L3.x, y - 0.8, L3.w, 1.6])).join('')}" fill="#101012"/>` +
    `<path d="${slices.map((y) => rect([L3.x + L3.w / 2 - 2, y + 1.5, 4, L3.h / 8 - 3])).join('')}" fill="url(#cells-b)"/>` +
    `<path d="${boxes}" fill="#141417"/>` +
    TONES.map((t, i) => `<path d="${CORES.flatMap((c) => c.logic.filter((l) => l[4] % 3 === i).map(rect)).join('')}" fill="${t}"/>`).join('') +
    `<path d="${CORES.flatMap((c) => [c.l2, ...c.l1].map(rect)).join('')}" fill="url(#sram)"/>` +
    `<path d="${CORES.map((c) => rect(c.vec)).join('')}" fill="#232328"/>` +
    // Powered on.
    `<rect width="${DIE.w}" height="${DIE.h}" fill="url(#lit)"/>` +
    `<path d="${rect([L3.x, L3.y, L3.w, L3.h])}" fill="#fff" fill-opacity=".08" stroke="#fff" stroke-opacity=".55" stroke-width=".7"/>` +
    `<path d="${boxes}" fill="#fff" fill-opacity=".05" stroke="#fff" stroke-opacity=".6" stroke-width=".6"/>` +
    `<path d="${CORES.map((c) => rect(c.l2)).join('')}" fill="#fff" fill-opacity=".1"/>` +
    `<rect width="${DIE.w}" height="${DIE.h}" fill="url(#glare)"/></g>`
  )
}

function defs(tile) {
  const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')
  const pattern = (id, w, h, bg, bits) => `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${bits}</pattern>`
  tile.def(
    pattern('sram', 2.2, 2.2, '#2b2b30', '<rect width="1.5" height="1.5" fill="#4c4c53"/>') +
      pattern('cells', 4, 1.6, '#18181b', '<rect width="4" height=".7" fill="#26262b"/>') +
      pattern('cells-b', 3, 1.3, '#1d1d21', '<rect width="1.8" height=".6" fill="#2e2e34"/>') +
      pattern('phy', 3.2, 12, '#1a1a1d', '<rect width="1.5" height="12" fill="#3f3f46"/>') +
      pattern('vias', 7, 7, '', '<circle cx="3.5" cy="3.5" r=".6" fill="#222225"/>') +
      `<linearGradient id="silicon" x1="0" y1="0" x2="1" y2="1">${stops([[0, '#1e1e22'], [0.5, '#141417'], [1, '#0c0c0e']])}</linearGradient>` +
      `<linearGradient id="glare" x1="0" y1="0" x2="1" y2="1">${stops([[0.12, '#fff', 0], [0.34, '#fff', 0.13], [0.42, '#fff', 0.03], [0.56, '#fff', 0.08], [0.74, '#fff', 0]])}</linearGradient>` +
      `<radialGradient id="lit" cx=".5" cy=".5" r=".7">${stops([[0, '#fff', 0.22], [1, '#fff', 0]])}</radialGradient>` +
      `<linearGradient id="trace" gradientUnits="userSpaceOnUse" x1="0" y1="498" x2="0" y2="518">${stops([[0, '#fff', 0.32], [1, '#fff', 0]])}</linearGradient>` +
      `<linearGradient id="metal" gradientUnits="userSpaceOnUse" x1="0" y1="480" x2="0" y2="495">${stops([[0, '#18181a'], [0.16, '#4a4a4f'], [0.3, '#1d1d20'], [0.44, '#2e2e32'], [0.52, '#87878d'], [0.8, '#d2d2d6'], [1, '#6a6a70']])}</linearGradient>` +
      '<g id="legs" fill="none"><path d="M55.2 508H424.8" stroke-width="20" stroke-dasharray="1.6 14.4" stroke="url(#trace)"/><path d="M51.5 491.5H428.5" stroke-width="13" stroke-dasharray="9 7" stroke="#29292c"/><path d="M52.8 487.5H427.2" stroke-width="15" stroke-dasharray="6.4 9.6" stroke="url(#metal)"/></g>',
  )
}

// The probe's walk over the package: a closed loop on a 6 × 6 grid. It moves
// on a fixed beat and leaves heat behind, cooling a step at a time. Everything
// changes on the beat and holds in between, so the picture is only repainted
// when something actually moved.
const WALK = [
  [4, 4], [4, 3], [3, 3], [3, 2], [2, 2], [1, 2], [1, 1], [0, 1], [0, 2], [0, 3], [1, 3], [1, 4],
  [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [5, 4], [5, 3], [5, 2], [5, 1], [4, 1], [3, 1], [2, 1],
  [2, 0], [1, 0], [0, 0], [0, 4], [2, 4], [3, 4],
]
const HEAT = [0.62, 0.5, 0.38, 0.27, 0.18, 0.1, 0.05]
const BEAT = 0.6
const GRID = { at: 17, size: 446 / 6 }

function heat(tile) {
  const steps = WALK.length
  const total = steps * BEAT
  const pct = (i) => `${Math.round((i / steps) * 1e4) / 100}%`
  const { at, size } = GRID
  tile.css +=
    `@keyframes heat{0%{opacity:0}${HEAT.map((o, i) => `${pct(i + 1)}{opacity:${o}}`).join('')}${pct(HEAT.length + 1)},to{opacity:0}}` +
    `.h{animation:heat ${total}s step-end infinite}` +
    `@keyframes probe{${WALK.map(([x, y], i) => `${pct(i)}{transform:translate(${r1(x * size)}px,${r1(y * size)}px)}`).join('')}to{transform:translate(${r1(WALK[0][0] * size)}px,${r1(WALK[0][1] * size)}px)}}` +
    `.p{transform:translate(${r1(WALK[0][0] * size)}px,${r1(WALK[0][1] * size)}px);animation:probe ${total}s step-end infinite}`
  const cells = WALK.map(([x, y], i) => {
    const back = (steps - i) % steps
    const still = back > 0 && back <= HEAT.length ? HEAT[back - 1] : 0
    return `<rect class="h" x="${r1(at + x * size)}" y="${r1(at + y * size)}" width="${r1(size)}" height="${r1(size)}" fill="#fff" opacity="${still}" style="animation-delay:${r1((i - steps) * BEAT)}s"/>`
  }).join('')
  const lines = [0, 1, 2, 3, 4, 5, 6].map((i) => `M${at} ${r1(at + i * size)}h${r1(size * 6)}M${r1(at + i * size)} ${at}v${r1(size * 6)}`).join('')
  const s = r1(size)
  const c = 13
  const probe =
    `<g class="p"><rect x="${at}" y="${at}" width="${s}" height="${s}" fill="#050505"/>` +
    `<g transform="translate(${at} ${at})" fill="none" stroke="#fff"><path stroke-width="3" d="M1.5 ${c}V1.5H${c}M${r1(s - c)} 1.5H${r1(s - 1.5)}V${c}M${r1(s - 1.5)} ${r1(s - c)}V${r1(s - 1.5)}H${r1(s - c)}M${c} ${r1(s - 1.5)}H1.5V${r1(s - c)}"/>` +
    `<path stroke-width="2" d="M${r1(s / 2 - 5)} ${r1(s / 2)}h10M${r1(s / 2)} ${r1(s / 2 - 5)}v10"/></g></g>`
  return `<path d="${lines}" fill="none" stroke="#fff" stroke-opacity=".16"/>${cells}${probe}`
}

/** Draws the processor with its legs inside a square of side `box`. */
export function cpu(tile, x, y, box, { year }) {
  defs(tile)
  const k = box / 560
  return (
    `<g transform="translate(${r1(x)} ${r1(y)})scale(${Math.round(k * 1e4) / 1e4})translate(40 40)">` +
    `<use href="#legs"/>${[90, 180, 270].map((a) => `<use href="#legs" transform="rotate(${a} 240 240)"/>`).join('')}` +
    `<g transform="scale(1.2)">${face(tile, year)}</g>${heat(tile)}</g>`
  )
}
