// The tiles themselves. Each function draws one tile twice: `wide` for a
// desktop README column (846 px) and compact for a phone (about 350 px),
// where a scaled-down desktop drawing would be too small to read.

import { C, Tile, measure, n, seeded, wrap } from './lib/draw.mjs'
import { field } from './lib/ascii.mjs'
import { cpu } from './lib/cpu.mjs'
import * as T from './content.mjs'

export const WIDE = 846
export const COMPACT = 360
/** The page's side margin in each layout. */
const M = { wide: 32, compact: 14 }

const YEAR = new Date().getUTCFullYear()
const rule = (x, y, w, o = 0.13) => `<path d="M${n(x)} ${n(y + 0.5)}h${n(w)}" stroke="#fff" stroke-opacity="${o}"/>`
const caps = { weight: 700, spacing: 0.14, fill: C.dim }

// ---- Header ------------------------------------------------------------------

export const NAV = [
  { key: 'logo', share: 28.6, href: T.SITE, alt: 'qwantum, billsharifzade.github.io' },
  { key: 'website', share: 10.8, label: 'Website', icon: 'fa-globe', href: T.SITE, alt: 'Website' },
  { key: 'linkedin', share: 11.6, label: 'LinkedIn', icon: 'fa-linkedin', href: T.LINKS.linkedin, alt: 'LinkedIn' },
  { key: 'telegram', share: 11.6, label: 'Telegram', icon: 'telegram', href: T.LINKS.telegram, alt: 'Telegram' },
  { key: 'email', share: 8.8, label: 'Email', icon: 'fa-envelope', href: T.LINKS.email, alt: 'Email' },
  { key: 'cv', share: 28.6, href: T.CV, alt: 'Download CV (PDF)' },
]

export function nav(item, wide) {
  const w = ((wide ? WIDE : COMPACT) * item.share) / 100
  const h = wide ? 60 : 52
  const t = new Tile(w, h)
  const m = wide ? M.wide : M.compact
  if (item.key === 'logo') t.add(t.text(m, h / 2 + 6, 'qwantum', { size: wide ? 20 : 16, weight: 500, fill: C.white }))
  else if (item.key === 'cv') {
    const label = wide ? 'Download CV' : 'CV'
    const style = { icon: 'fa-download', size: wide ? 11.5 : 12, h: 30, pad: 14, weight: 700 }
    const { w: pw } = t.chip(0, 0, label, style)
    t.add(t.chip(w - m - pw, (h - 30) / 2, label, style).svg)
  } else if (wide) t.add(t.text(w / 2, h / 2 + 4.5, item.label, { size: 13, fill: C.soft, anchor: 'middle' }))
  else {
    // The slices follow the desktop labels; the icons ignore that and sit evenly.
    const links = NAV.filter((l) => l.label)
    const i = links.indexOf(item)
    const span = links.reduce((sum, l) => sum + l.share, 0) * (COMPACT / 100)
    const start = links.slice(0, i).reduce((sum, l) => sum + l.share, 0) * (COMPACT / 100)
    t.add(t.icon(item.icon, ((i + 0.5) * span) / links.length - start - 9, h / 2 - 9, 18, { fill: C.soft }))
  }
  const corner = item.key === 'logo' ? 'tl' : item.key === 'cv' ? 'tr' : ''
  const edge = `tb${item.key === 'logo' ? 'l' : ''}${item.key === 'cv' ? 'r' : ''}`
  return t.render({ corner, edge, title: item.alt })
}

// ---- Hero ----------------------------------------------------------------------

/** The role, typed out, held, deleted, then the next: Hero's TypingSubtitle. */
function typing(t, x, y, size, room) {
  const step = measure('x', size)
  const [KEY, HOLD, DEL, GAP] = [0.09, 2.6, 0.045, 0.35]
  const total = T.ROLES.reduce((s, r) => s + r.length * (KEY + DEL) + HOLD + GAP, 0)
  let at = 0
  const pct = (s) => `${Math.round((s / total) * 1e4) / 100}%`
  const px = (chars) => `${Math.round(chars * step * 100) / 100}px`
  let frames = ''
  const spans = T.ROLES.map((r) => {
    const from = at
    frames += `${pct(at)}{transform:translateX(0);animation-timing-function:steps(${r.length})}`
    at += r.length * KEY
    frames += `${pct(at)}{transform:translateX(${px(r.length)});animation-timing-function:step-end}`
    at += HOLD
    frames += `${pct(at)}{transform:translateX(${px(r.length)});animation-timing-function:steps(${r.length})}`
    at += r.length * DEL
    frames += `${pct(at)}{transform:translateX(0);animation-timing-function:step-end}`
    at += GAP
    return [from, at]
  })
  t.css += `@keyframes type{${frames}to{transform:translateX(0)}}.ty{transform:translateX(${px(T.ROLES[0].length)});animation:type ${n(total)}s infinite}`
  T.ROLES.forEach((_, i) => {
    const [a, b] = spans[i]
    t.css += i === 0 ? `@keyframes r0{0%{opacity:1}${pct(b)},to{opacity:0}}.r0{animation:r0 ${n(total)}s step-end infinite}` : `@keyframes r${i}{0%{opacity:0}${pct(a)}{opacity:1}${pct(b)},to{opacity:${b >= total - 1e-6 ? 1 : 0}}}.r${i}{opacity:0;animation:r${i} ${n(total)}s step-end infinite}`
  })
  t.def(`<clipPath id="role"><rect x="${n(x)}" y="${n(y - size * 1.2)}" width="${n(room)}" height="${n(size * 1.7)}"/></clipPath>`)
  return (
    `<g clip-path="url(#role)">${T.ROLES.map((r, i) => t.text(x, y, r, { size, fill: C.silver, attrs: `class="r${i}"` })).join('')}` +
    `<g class="ty"><rect x="${n(x)}" y="${n(y - size * 1.2)}" width="${n(room)}" height="${n(size * 1.7)}" fill="#000"/>` +
    `<rect x="${n(x + 1.5)}" y="${n(y - size * 0.92)}" width="${n(Math.max(1.2, size * 0.1))}" height="${n(size * 1.2)}" fill="#fff"/></g></g>`
  )
}

function fetchPanel(t, x, y, w, { size, row, logo, gap }) {
  const top = y + row + 10
  const keyX = x + logo + gap
  const valueX = keyX + measure('Packages: ', size)
  const height = T.FETCH.length * row
  return {
    svg:
      rule(x, y, w) +
      t.icon('archlinux', x, y + 10, 10, { fill: C.silver }) +
      t.text(x + 16, y + 18.5, 'tty1', { size: 10, fill: C.dim }) +
      t.text(x + w, y + 18.5, 'fastfetch', { size: 10, fill: C.faint, anchor: 'end' }) +
      (logo ? t.icon('archlinux', x, top + (height - logo) / 2, logo, { fill: C.white }) : '') +
      T.FETCH.map(([k, v], i) => t.text(keyX, top + i * row + row * 0.68, `${k}:`, { size, weight: 700, fill: C.white }) + t.text(valueX, top + i * row + row * 0.68, v, { size, fill: C.silver })).join('') +
      rule(x, top + height + 9, w),
    bottom: top + height + 9,
  }
}

/** One of the board's parts: a small package with pins along its sides. */
function part(t, x, y, w, h, [label, value, sub], { size, pins = 'tb' }) {
  const row = (yy) => `M${n(x + w * 0.2)} ${n(yy)}h${n(w * 0.6)}`
  const legs = `${pins.includes('t') ? row(y - 3) : ''}${pins.includes('b') ? row(y + h + 3) : ''}`
  const pad = size * 0.8
  return (
    `<path d="${legs}" stroke="#a9a9ae" stroke-width="5" stroke-dasharray="3 ${n((w * 0.6 - 27) / 8)}"/>` +
    t.cell(x, y, w, h, { r: 7 }) +
    t.text(x + pad, y + h * 0.27, label.toUpperCase(), { size: size * 0.6, fill: C.dim, spacing: 0.12 }) +
    t.text(x + pad, y + h * 0.58, value, { size, weight: 700, fill: C.white }) +
    t.text(x + pad, y + h * 0.84, sub, { size: size * 0.7, fill: C.dim })
  )
}

export function hero(wide) {
  const m = wide ? M.wide : M.compact
  const W = wide ? WIDE : COMPACT
  const t = new Tile(W, wide ? 640 : 1010)
  const prompt = (x, y, size) =>
    t.icon('archlinux', x, y - size * 0.86, size, { fill: C.name }) + t.text(x + size * 1.5, y, 'qwantum@sudo', { size, fill: '#d6d6d6' }) + t.text(x + size * 1.5 + measure('qwantum@sudo ', size), y, '~ $ whoami', { size, fill: '#8d8d8d' })
  const name = (x, y, size) => {
    const o = { size, weight: 800, spacing: -0.045, fill: C.name }
    const line = size * 0.94
    return t.text(x, y, T.NAME[0].toUpperCase(), o) + t.text(x, y + line, T.NAME[1].toUpperCase(), { ...o, stroke: size > 60 ? 1.5 : 1.3 })
  }

  if (wide) {
    const w = 386
    const size = 69
    t.add(prompt(m, 54, 12), name(m - 3, 122, size))
    const roleX = m + measure('BILOL', size, -0.045) + 18
    t.add(t.text(roleX, 122 + size * 0.94, '~$', { size: 13, fill: C.faint }))
    t.add(typing(t, roleX + measure('~$ ', 13), 122 + size * 0.94, 13, w + m - roleX - measure('~$ ', 13)))
    const panel = fetchPanel(t, m, 216, w, { size: 11.2, row: 20.5, logo: 64, gap: 20 })
    t.add(panel.svg)
    t.add(t.para(m, panel.bottom + 36, w, T.LEAD, { size: 15, lead: 1.75, marker: true }).svg)

    // The board: the processor over a row of parts, wired to its bottom legs.
    const box = 388
    const bx = W - 18 - box
    const by = 30
    const partsY = 518
    const gap = 14
    const pw = (W - m * 2 - gap * 4) / 5
    const centre = bx + box / 2
    const foot = by + box - 14
    const wires = T.SIGNALS.map((_, i) => {
      const from = centre + (i - 2) * 11.2 * 2
      const to = m + i * (pw + gap) + pw / 2
      // Below the text, each wire one lane under its left neighbour: none cross.
      const lane = 474 + (i === 4 ? 0 : i * 7)
      const c = Math.min(6, Math.abs(to - from))
      const dir = Math.sign(to - from)
      return `M${n(from)} ${n(foot)}V${n(lane - c)}L${n(from + dir * c)} ${n(lane)}H${n(to - dir * c)}L${n(to)} ${n(lane + c)}V${partsY - 6}`
    })
    t.add(`<path d="${wires.join('')}" fill="none" stroke="#fff" stroke-opacity=".2"/>`)
    t.css += `.w{animation:run 4.2s steps(42) infinite}@keyframes run{0%{stroke-dashoffset:26}60%,to{stroke-dashoffset:-1000}}`
    wires.forEach((d, i) => t.add(`<path class="w" d="${d}" pathLength="1000" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="26 2000" stroke-dashoffset="26" style="animation-delay:${n(i * 0.8)}s"/>`))
    t.add(cpu(t, bx, by, box, { year: YEAR }))
    T.SIGNALS.forEach((s, i) => t.add(part(t, m + i * (pw + gap), partsY, pw, 70, s, { size: 15 })))
    t.add(t.text(m, 620, 'each number measured on its own project', { size: 10.5, fill: C.dim }), t.text(W - m, 620, 'sb-1 · x86_64', { size: 10.5, fill: C.faint, anchor: 'end' }))
  } else {
    const w = W - m * 2
    const size = 59
    t.add(prompt(m, 38, 12.5), name(m - 2, 94, size))
    const roleY = 94 + size * 0.94 + 30
    t.add(t.text(m, roleY, '~$', { size: 15, fill: C.faint }), typing(t, m + measure('~$ ', 15), roleY, 15, w - measure('~$ ', 15)))
    const box = 316
    t.add(cpu(t, (W - box) / 2, roleY + 16, box, { year: YEAR }))
    const partsY = roleY + 16 + box + 14
    const gap = 12
    const pw = (w - gap) / 2
    T.SIGNALS.slice(0, 4).forEach((s, i) => t.add(part(t, m + (i % 2) * (pw + gap), partsY + Math.floor(i / 2) * 88, pw, 74, s, { size: 17 })))
    const panel = fetchPanel(t, m, partsY + 184, w, { size: 12, row: 22, logo: 0, gap: 0 })
    t.add(panel.svg)
    const lead = t.para(m, panel.bottom + 36, w, T.LEAD, { size: 16, lead: 1.7, marker: true })
    t.add(lead.svg)
    t.h = Math.round(lead.bottom + 34)
  }
  return t.render({ title: 'Sharifzoda Bilol, Backend Architect and Founder of Mintaka' })
}

// ---- Section titles ----------------------------------------------------------------

/** Draws the backdrop and a centred title over the top of a tile. */
function titled(t, title, wide, { time, h = wide ? 118 : 96, sub = '', spill = 20 }) {
  const size = wide ? 32 : 24
  const y = wide ? 66 : 54
  const w = measure(title, size)
  const x = (t.w - w) / 2
  const small = wide ? 12 : 11
  const subY = y + (wide ? 27 : 23)
  const subW = measure(sub, small)
  const clear = [[x - 14, y - size * 0.95, w + 28, size * 1.35]]
  if (sub) clear.push([(t.w - subW) / 2 - 10, subY - 16, subW + 20, 24])
  // The light runs on a little behind whatever follows in the same tile.
  t.add(field(t, h + spill, { time, clear }))
  t.add(t.text(t.w / 2, y, title, { size, weight: 700, fill: C.white, anchor: 'middle' }))
  if (sub) t.add(t.text(t.w / 2, subY, sub, { size: small, fill: C.dim, anchor: 'middle' }))
  return h
}

export function title(text, wide, options) {
  const t = new Tile(wide ? WIDE : COMPACT, options.h?.[wide ? 0 : 1] ?? (wide ? 118 : 96))
  titled(t, text, wide, { ...options, h: t.h, spill: 0 })
  return t.render({ title: text })
}

// ---- About -------------------------------------------------------------------------

export function about(wide) {
  const t = new Tile(wide ? WIDE : COMPACT, 100)
  const m = wide ? 92 : 18
  titled(t, 'About Me', wide, { time: 3.1, h: wide ? 150 : 120 })
  const p = t.para(m, wide ? 122 : 98, t.w - m * 2, T.ABOUT, { size: wide ? 14.5 : 14, lead: wide ? 1.85 : 1.75, marker: true, align: wide ? 'middle' : 'start' })
  t.add(p.svg)
  t.h = Math.round(p.bottom + (wide ? 40 : 30))
  return t.render({ title: 'About me' })
}

export function numbers(wide) {
  const m = wide ? M.wide : M.compact
  const t = new Tile(wide ? WIDE : COMPACT, 100)
  const cols = wide ? 4 : 2
  const gap = wide ? 12 : 10
  const w = (t.w - m * 2 - gap * (cols - 1)) / cols
  const h = wide ? 178 : 184
  const pad = wide ? 16 : 14
  const noteSize = 11
  const lines = Math.max(...T.NUMBERS.map((c) => wrap(c.note, Math.floor((w - pad * 2) / (noteSize * 0.6))).length))
  T.NUMBERS.forEach((c, i) => {
    const x = m + (i % cols) * (w + gap)
    const y = Math.floor(i / cols) * (h + gap)
    const noteY = y + h - 16 - (lines - 1) * noteSize * 1.5
    t.add(t.cell(x, y, w, h, { grid: true }))
    t.add(t.text(x + pad, y + 25, c.label.toUpperCase(), { ...caps, size: 9.5 }))
    t.add(t.text(x + pad - 1, noteY - 22, c.figure, { size: wide ? 38 : 34, weight: 800, fill: C.white, spacing: -0.05 }))
    t.add(t.para(x + pad, noteY, w - pad * 2, c.note, { size: noteSize, lead: 1.5, fill: C.note }).svg)
  })
  t.h = Math.ceil(T.NUMBERS.length / cols) * (h + gap) - gap + (wide ? 34 : 24)
  return t.render({ title: 'Numbers I stand behind' })
}

// ---- Skills ------------------------------------------------------------------------

/** A folder with its sheets showing, as in the site's "My Skills". */
function folder(t, x, y, w, h, s, wide) {
  const r = 11
  const tab = 11
  t.def('<linearGradient id="flap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a4a"/><stop offset=".6" stop-color="#393939"/></linearGradient>')
  const back = `M${n(x + 4)} ${n(y + tab + 14)}V${n(y + r)}a${r} ${r} 0 0 1 ${r} ${-r}H${n(x + w * 0.4)}q${r} 0 ${r} ${tab}H${n(x + w - 4 - r)}a${r} ${r} 0 0 1 ${r} ${r}V${n(y + h - 10)}H${n(x + 4)}Z`
  const sheet = (dy, inset, turn, shade) => `<rect x="${n(x + inset)}" y="${n(y + dy)}" width="${n(w - inset * 2)}" height="${n(h * 0.5)}" rx="4" fill="${shade}" transform="rotate(${turn} ${n(x + w / 2)} ${n(y + dy)})"/>`
  const flapY = y + 46
  const lip = 4
  // The flap leans towards the reader, so its top edge is wider than its foot.
  const flap =
    `M${n(x - lip + r)} ${n(flapY)}H${n(x + w + lip - r)}Q${n(x + w + lip)} ${n(flapY)} ${n(x + w + lip - 0.7)} ${n(flapY + r)}` +
    `L${n(x + w + 0.7)} ${n(y + h - r)}Q${n(x + w)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)}H${n(x + r)}Q${n(x)} ${n(y + h)} ${n(x - 0.7)} ${n(y + h - r)}` +
    `L${n(x - lip + 0.7)} ${n(flapY + r)}Q${n(x - lip)} ${n(flapY)} ${n(x - lip + r)} ${n(flapY)}Z`
  const pad = 14
  const lines = wrap(s.list.map((q) => q.replaceAll(' ', '_')).join(' · '), Math.floor((w - pad * 2) / (10.4 * 0.6)))
  let svg = `<path d="${back}" fill="#262626"/>${sheet(17, 14, -1.6, '#9a9a9a')}${sheet(21, 11, 1, '#b9b9b9')}${sheet(24, 9, -0.4, '#dcdcdc')}`
  const mark = 13
  s.logos.forEach((logo, i) => {
    svg += t.icon(logo, x + 17 + i * (mark + 9), y + 29, mark, { fill: '#1c1c1c' })
  })
  svg += `<path d="${flap}" fill="url(#flap)"/><path d="M${n(x - lip + r)} ${n(flapY + 0.5)}H${n(x + w + lip - r)}" stroke="#fff" stroke-opacity=".12"/>`
  svg += t.icon(s.icon, x + pad, flapY + 13, 20, { fill: '#f5f5f5' })
  svg += t.text(x + pad + 28, flapY + 28, s.name, { size: wide ? 15 : 14, weight: 700, fill: '#f5f5f5' })
  if (s.star) svg += t.icon('fa-star', x + w - 22, flapY + 12, 11, { fill: C.white })
  lines.forEach((runs, i) => {
    // A line never starts or ends on the separator.
    const line = runs.map((q) => q.s).join('').replace(/^· | ·$/g, '').replaceAll('_', ' ')
    svg += t.text(x + pad, flapY + 51 + i * 15, line, { size: 10.4, fill: '#c9c9c9' })
  })
  return svg
}

export function skills(wide) {
  const t = new Tile(wide ? WIDE : COMPACT, 100)
  const m = wide ? M.wide + 4 : M.compact + 4
  const cols = wide ? 4 : 2
  const gapX = wide ? 24 : 20
  const gapY = wide ? 26 : 22
  const w = (t.w - m * 2 - gapX * (cols - 1)) / cols
  const h = wide ? 146 : 160
  const top = titled(t, 'My Skills', wide, { time: 8.4 })
  T.SKILLS.forEach((s, i) => t.add(folder(t, m + (i % cols) * (w + gapX), top + Math.floor(i / cols) * (h + gapY), w, h, s, wide)))
  t.h = top + Math.ceil(T.SKILLS.length / cols) * (h + gapY) - gapY + (wide ? 36 : 28)
  return t.render({ title: 'Skills' })
}

// ---- Projects ----------------------------------------------------------------------

export function project(p, side, wide) {
  const total = wide ? WIDE : COMPACT
  const m = wide ? M.wide : M.compact
  const gap = wide ? 16 : 10
  const t = new Tile(total / 2, 100)
  const x = side === 'l' ? m : gap / 2
  const w = total / 2 - m - gap / 2

  if (wide) {
    const pad = 20
    const h = 290
    t.add(t.window(x, 0, w, h, [['~/projects/'], [p.repo, true]], { right: '↗' }))
    t.add(t.text(x + pad, 64, p.name, { size: 17, weight: 700, fill: C.white }))
    t.add(t.para(x + pad, 90, w - pad * 2, p.blurb, { size: 12, lead: 1.6 }).svg)
    t.add(t.chips(x + pad, 169, w - pad * 2, p.stack, { size: 10, h: 25, pad: 9, gap: 5, rows: 1 }).svg)
    const cells = p.metrics
    const cg = 8
    const unit = (w - pad * 2 - cg * 2) / 3
    let cx = x + pad
    const cy = 208
    const ch = 64
    cells.forEach((c, i) => {
      const cw = cells.length === 2 ? (i === 0 ? unit * 1.3 : unit * 1.7 + cg) : unit
      t.add(t.cell(cx, cy, cw, ch, { r: 10, grid: i === 0 && cells.length === 2 }))
      const size = measure(c.figure, 18) > cw - 22 ? 15 : 18
      if (c.dots) {
        const perRow = c.dots > 10 ? 9 : 5
        for (let k = 0; k < c.dots; k++) t.add(`<circle cx="${n(cx + 16 + (k % perRow) * 10.5)}" cy="${n(cy + ch / 2 - (Math.ceil(c.dots / perRow) - 1) * 5.25 + Math.floor(k / perRow) * 10.5)}" r="3.2" fill="#fff"/>`)
        t.add(t.text(cx + cw - 12, cy + 31, c.figure, { size: 18, weight: 800, fill: C.white, anchor: 'end' }))
        t.add(t.text(cx + cw - 12, cy + 47, c.note, { size: 9.5, fill: C.note, anchor: 'end' }))
      } else {
        const lines = wrap(c.note, Math.floor((cw - 20) / (9.2 * 0.6))).length
        const y0 = cy + (lines > 1 ? 25 : 31)
        t.add(t.text(cx + 11, y0, c.figure, { size, weight: 800, fill: C.white, spacing: -0.02 }))
        t.add(t.para(cx + 11, y0 + 15, cw - 20, c.note, { size: 9.2, lead: 1.35, fill: C.note }).svg)
      }
      cx += cw + cg
    })
    t.h = h + gap
  } else {
    const pad = 12
    const h = 218
    t.add(t.window(x, 0, w, h, [], { bar: 24, r: 12, dot: 2.6, right: '↗', size: 11 }))
    const name = wrap(p.name, Math.floor((w - pad * 2) / (13 * 0.6)))
    name.forEach((runs, i) => t.add(t.text(x + pad, 46 + i * 17, runs.map((r) => r.s).join(''), { size: 13, weight: 700, fill: C.white })))
    const [c] = p.metrics
    t.add(t.cell(x + pad - 2, 106, w - pad * 2 + 4, 68, { r: 9, grid: true }))
    t.add(t.text(x + pad + 8, 138, c.figure, { size: 21, weight: 800, fill: C.white, spacing: -0.03 }))
    t.add(t.para(x + pad + 8, 154, w - pad * 2 - 12, c.note.replace(/\np99.*/, ''), { size: 10, lead: 1.3, fill: C.note }).svg)
    p.stack.forEach(([, icon], i) => t.add(t.icon(icon, x + pad + i * 25, 188, 16, { fill: '#cfcfcf' })))
    t.h = h + gap
  }
  return t.render({ edge: side, title: p.name })
}

/** Three smaller cards. Outer ones carry the page margin, so shares differ. */
export const THIRDS = (() => {
  const gap = 16
  const w = (WIDE - M.wide * 2 - gap * 2) / 3
  const outer = ((M.wide + w + gap / 2) / WIDE) * 100
  return [outer, 100 - outer * 2, outer].map((v) => Math.round(v * 1000) / 1000)
})()

export function more(p, i, wide) {
  const total = wide ? WIDE : COMPACT
  const t = new Tile((total * THIRDS[i]) / 100, wide ? 148 : 84)
  const m = wide ? M.wide : M.compact
  const gap = wide ? 16 : 10
  const x = i === 0 ? m : gap / 2
  const w = t.w - x - (i === 2 ? m : gap / 2)
  const h = wide ? 114 : 58
  const pad = wide ? 16 : 10
  t.add(`<rect x="${n(x + 0.5)}" y=".5" width="${n(w - 1)}" height="${h - 1}" rx="12" fill="#fff" fill-opacity=".02" stroke="#fff" stroke-opacity=".22" stroke-dasharray="4 4"/>`)
  if (wide) {
    t.add(t.text(x + pad, 26, `▸ ${p.repo.length > 24 ? `${p.repo.slice(0, 23)}…` : p.repo}`, { size: 10, fill: C.dim }))
    t.add(t.text(x + pad, 48, p.name, { size: 14.5, weight: 700, fill: C.white }))
    t.add(t.para(x + pad, 68, w - pad * 2, p.note, { size: 10.4, lead: 1.45, fill: C.note }).svg)
  } else {
    t.add(t.text(x + pad, 24, `▸ ${p.lang}`, { size: 9.5, fill: C.dim }))
    t.add(t.text(x + pad, 42, p.name, { size: 12, weight: 700, fill: C.white }))
  }
  return t.render({ edge: i === 0 ? 'l' : i === 2 ? 'r' : '', title: p.name })
}

// ---- In progress ---------------------------------------------------------------------

export function progress(wide) {
  const t = new Tile(wide ? WIDE : COMPACT, 100)
  const m = wide ? M.wide : M.compact
  const w = t.w - m * 2
  const top = titled(t, wide ? 'Projects in Progress' : 'In Progress', wide, { time: 15.7 })
  const pad = wide ? 24 : 16
  const size = wide ? 12.5 : 12
  const step = wide ? 54 : 78
  const bodyY = top + 34 + (wide ? 32 : 28)
  const h = bodyY - top + (wide ? 34 : 32) + T.WIP.length * step - (wide ? 14 : 20)
  t.add(t.window(m, top, w, h, [['bill@coolest_website: ~']], { size: 11 }))
  const x = m + pad
  t.add(t.text(x, bodyY, '$', { size, fill: C.dim }), t.text(x + size * 1.2, bodyY, 'wip --list', { size, fill: C.white }))
  const bar = (bx, by, bw, value) => {
    const cells = wide ? 24 : 20
    const cw = bw / cells
    const lit = Math.round(value * cells)
    return `<path d="M${n(bx)} ${n(by)}h${n(lit * cw)}" stroke="#ededed" stroke-width="9" stroke-dasharray="${n(cw - 1.5)} 1.5"/><path d="M${n(bx + lit * cw)} ${n(by)}h${n((cells - lit) * cw)}" stroke="#2c2c2c" stroke-width="9" stroke-dasharray="${n(cw - 1.5)} 1.5"/>`
  }
  T.WIP.forEach((p, i) => {
    const y = bodyY + (wide ? 34 : 32) + i * step
    t.add(`<circle cx="${n(x + 3)}" cy="${n(y - 4)}" r="3" fill="#fff"/>`)
    t.add(t.text(x + 14, y, p.name, { size, weight: 700, fill: C.white }))
    if (wide) {
      t.add(t.text(x + 14 + measure(`${p.name}  `, size), y, `@ ${p.at}`, { size, fill: C.dim }))
      const bw = 216
      const bx = m + w - pad - 40 - bw
      t.add(bar(bx, y - 4, bw, p.progress), t.text(m + w - pad, y, `${Math.round(p.progress * 100)}%`, { size, weight: 700, fill: C.white, anchor: 'end' }))
      t.add(t.text(x + 14, y + 20, p.desc, { size: 11.5, fill: C.soft }), t.text(m + w - pad, y + 20, p.stack, { size: 10.5, fill: C.dim, anchor: 'end' }))
    } else {
      t.add(t.text(m + w - pad, y, `${Math.round(p.progress * 100)}%`, { size, weight: 700, fill: C.white, anchor: 'end' }))
      t.add(bar(x + 14, y + 15, w - pad * 2 - 14, p.progress))
      const d = t.para(x + 14, y + 38, w - pad * 2 - 14, p.desc, { size: 11.5, lead: 1.35, fill: C.soft })
      t.add(d.svg)
    }
  })
  t.h = Math.round(top + h + (wide ? 34 : 26))
  return t.render({ title: 'Projects in progress' })
}

// ---- Journey ---------------------------------------------------------------------------

export function journey(wide) {
  const t = new Tile(wide ? WIDE : COMPACT, 100)
  const m = wide ? M.wide : M.compact
  const top = titled(t, 'Professional Journey', wide, { time: 21.2 })
  const w = wide ? 340 : t.w - m * 2 - 26
  const h = wide ? 128 : 130
  const pitch = wide ? 104 : h + 14
  const nodes = []
  const cards = T.JOURNEY.map((j, i) => {
    const right = wide && i % 2 === 1
    const x = wide ? (right ? t.w - m - w : m) : m + 26
    const y = top + i * pitch
    nodes.push([wide ? t.w / 2 + (right ? -24 : 24) : m + 7, y + h / 2 - (wide ? 6 : 0)])
    const box = wide ? 54 : 48
    const tx = x + 16 + box + 14
    const room = w - (tx - x) - 14
    let svg = t.cell(x, y, w, h, { r: 14 })
    svg += `<rect x="${n(x + 16.5)}" y="${n(y + 18.5)}" width="${box - 1}" height="${box - 1}" rx="11" fill="#1d1d1d" stroke="#fff" stroke-opacity=".16"/>`
    svg += t.icon(j.logo, x + 16 + box * 0.12, y + 18 + box * 0.14, box * 0.76, { boxH: box * 0.72, fill: '#f2f2f2' })
    svg += t.text(tx, y + 27, j.date, { size: 10, weight: 700, fill: C.white })
    svg += t.text(tx, y + 46, j.title, { size: wide ? 14 : 12.6, weight: 700, fill: C.text })
    svg += t.text(tx, y + 62, j.at, { size: 11, fill: C.silver })
    svg += t.para(tx, y + 81, room, j.note, { size: wide ? 10.6 : 10.4, lead: 1.4, fill: C.note }).svg
    return svg
  })
  const last = nodes.at(-1)
  let d = `M${n(nodes[0][0])} ${n(top - 14)}V${n(nodes[0][1])}`
  for (let i = 1; i < nodes.length; i++) {
    const [a, b] = [nodes[i - 1], nodes[i]]
    const mid = (a[1] + b[1]) / 2
    d += `C${n(a[0])} ${n(mid)} ${n(b[0])} ${n(mid)} ${n(b[0])} ${n(b[1])}`
  }
  d += `V${n(last[1] + (wide ? 74 : 60))}`
  t.def(`<linearGradient id="path" gradientUnits="userSpaceOnUse" x1="0" y1="${n(top)}" x2="0" y2="${n(last[1] + 70)}"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#8f8f8f"/><stop offset="1" stop-color="#8f8f8f" stop-opacity="0"/></linearGradient>`)
  t.add(`<path d="${d}" fill="none" stroke="url(#path)" stroke-width="1.8"/>`, ...cards)
  t.add(nodes.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="5" fill="#000" stroke="#fff" stroke-width="2"/>`).join(''))
  t.h = Math.round(top + (T.JOURNEY.length - 1) * pitch + h + (wide ? 36 : 28))
  return t.render({ title: 'Professional journey' })
}

// ---- Activity --------------------------------------------------------------------------

/** The year's contributions, written in the backdrop's characters. */
export function activity(data, wide) {
  const t = new Tile(wide ? WIDE : COMPACT, 100)
  const m = wide ? M.wide : M.compact
  const top = titled(t, 'Activity', wide, { time: 25.1, sub: wide ? `~ $ git log --since=1.year · refreshed ${data.refreshed}` : `refreshed ${data.refreshed}`, h: wide ? 128 : 104 })
  const w = t.w - m * 2
  const pad = wide ? 24 : 16
  const x = m + pad
  const room = w - pad * 2
  const figures = [
    [data.lastYear, 'contributions, 12 mo'],
    [data.totalRepos, 'public repositories'],
    [data.stars, 'stars earned'],
    [data.followers, 'followers'],
  ]
  const out = []
  const cols = wide ? 4 : 2
  figures.forEach(([value, label], i) => {
    const fx = x + (i % cols) * (room / cols)
    const fy = top + 54 + Math.floor(i / cols) * 66
    out.push(t.text(fx - 1, fy, value.toLocaleString('en-US'), { size: 32, weight: 800, fill: C.white, spacing: -0.04 }), t.text(fx, fy + 20, label, { size: 10.6, fill: C.note }))
  })
  let y = top + (wide ? 92 : 158)
  out.push(rule(m + 1, y, w - 2, 0.1))

  // One column a week, Sunday at the top, as GitHub draws it.
  const weeks = data.weeks.slice(wide ? -53 : -26)
  const pitch = room / weeks.length
  const line = wide ? 15.5 : 14.5
  const size = Math.min(pitch / 0.6, line) * 0.98
  const busiest = Math.max(1, ...weeks.flat().map((d) => d.n))
  const SHADE = ['#333333', '#6a6a6a', '#8f8f8f', '#b4b4b4', '#dadada', '#ffffff']
  const MARKS = ['·', '=', 'x', '0', '8', '@']
  const level = (v) => (v ? Math.min(5, 1 + Math.floor((Math.log(v + 1) / Math.log(busiest + 1)) * 4.999)) : 0)
  const calendar = y + 44
  let month = ''
  weeks.forEach((week, i) => {
    const cx = x + (i + 0.5) * pitch
    const name = new Date(`${week[0].date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
    if (name !== month && i < weeks.length - 2 && (i || new Date(week[0].date).getUTCDate() < 15)) out.push(t.text(x + i * pitch, calendar - 18, name, { size: 10, fill: C.dim }))
    month = name
    week.forEach((d) => {
      const row = new Date(`${d.date}T00:00:00Z`).getUTCDay()
      const l = level(d.n)
      out.push(t.text(cx, calendar + row * line, MARKS[l], { size, weight: l > 3 ? 700 : 400, fill: SHADE[l], anchor: 'middle' }))
    })
  })
  y = calendar + 6 * line + 30
  const days = (v) => `${v} day${v === 1 ? '' : 's'}`
  const streak = [`**${days(data.current)}** current streak`, `**${days(data.longest)}** longest`, `**${data.totalAllTime.toLocaleString('en-US')}** contributions since ${data.since}`]
  if (wide) {
    out.push(t.para(x, y, room, streak.join(' · '), { size: 11.2, fill: C.note, strongWeight: 700 }).svg)
    const legend = measure('less  · = x 0 8 @  more', 10.5)
    let lx = x + room - legend
    out.push(t.text(lx, y, 'less', { size: 10.5, fill: C.dim }))
    lx += measure('less  ', 10.5)
    MARKS.forEach((c, i) => out.push(t.text(lx + i * 12.6, y, c, { size: 10.5, weight: i > 3 ? 700 : 400, fill: i ? SHADE[i] : '#555555' })))
    out.push(t.text(x + room, y, 'more', { size: 10.5, fill: C.dim, anchor: 'end' }))
  } else {
    streak.forEach((line, i) => out.push(t.para(x, y + i * 19, room, line, { size: 11.5, fill: C.note, strongWeight: 700 }).svg))
    y += 38
  }
  y += 24
  out.push(rule(m + 1, y, w - 2, 0.1))

  // Languages: one bar, light to dark, named directly.
  y += 30
  const tones = ['#ffffff', '#cfcfcf', '#a6a6a6', '#828282', '#636363', '#4a4a4a', '#333333']
  const gap = 3
  const free = room - gap * (data.langs.length - 1)
  let lx = x
  data.langs.forEach((l, i) => {
    const lw = free * l.share
    out.push(`<rect x="${n(lx)}" y="${n(y)}" width="${n(Math.max(lw, 1.5))}" height="9" rx="2" fill="${tones[i]}"/>`)
    lx += lw + gap
  })
  y += 32
  let at = x
  data.langs.forEach((l, i) => {
    const share = l.share < 0.01 ? '<1%' : `${Math.round(l.share * 100)}%`
    const lw = 15 + measure(`${l.name} ${share}`, 11)
    if (at > x && at + lw > x + room) {
      at = x
      y += 21
    }
    out.push(`<rect x="${n(at)}" y="${n(y - 8)}" width="8" height="8" rx="2" fill="${tones[i]}"${i > 4 ? ' stroke="#fff" stroke-opacity=".35" stroke-width=".8"' : ''}/>`)
    out.push(t.text(at + 15, y, l.name, { size: 11, fill: C.text }), t.text(at + 15 + measure(`${l.name} `, 11), y, share, { size: 11, fill: C.dim }))
    at += lw + (wide ? 19 : 16)
  })
  const h = Math.round(y + 24 - top)
  t.add(t.cell(m, top, w, h, { r: 18 }), ...out)
  t.h = top + h + (wide ? 36 : 28)
  return t.render({ title: 'GitHub activity' })
}

// ---- Beyond the code ---------------------------------------------------------------------

/** A spiral galaxy in points, as on the "Cosmos & Numbers" card. */
function galaxy(t, x, y, w, h) {
  const rnd = seeded(0x6a1)
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
  const [cx, cy, R] = [x + w / 2, y + h * 0.53, Math.min(w * 0.5, h * 0.98)]
  const groups = [[], [], []]
  for (let i = 0; i < 1900; i++) {
    // Three in four stars belong to an arm; the rest are spread over the disc.
    const arm = i % 4 !== 3
    const s = rnd() ** (arm ? 0.78 : 0.9)
    const a = arm ? (i % 2) * Math.PI + s * 4.9 + gauss() * (0.34 - s * 0.16) : rnd() * Math.PI * 2
    const q = s * R * 1.02 + gauss() * 4
    const px = cx + Math.cos(a) * q
    const py = cy + Math.sin(a) * q * 0.42 + gauss() * 1.4
    if (px < x + 6 || px > x + w - 6 || py < y + 6 || py > y + h - 6) continue
    groups[arm && rnd() > 0.95 ? 2 : arm && (s < 0.4 || rnd() > 0.66) ? 1 : 0].push([px, py])
  }
  for (let i = 0; i < 26; i++) groups[i % 3].push([x + 10 + rnd() * (w - 20), y + 10 + rnd() * (h - 20)])
  t.def('<radialGradient id="core"><stop offset="0" stop-color="#fff"/><stop offset=".16" stop-color="#fff" stop-opacity=".85"/><stop offset=".5" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>')
  const c = 12
  const corner = `M${n(x + 12)} ${n(y + 12 + c)}v${-c}h${c}M${n(x + w - 12)} ${n(y + h - 12 - c)}v${c}h${-c}`
  return (
    `<rect x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${n(w - 1)}" height="${n(h - 1)}" rx="14" fill="#030303" stroke="#fff" stroke-opacity=".12"/>` +
    `<rect x="${n(x + 1)}" y="${n(y + 1)}" width="${n(w - 2)}" height="${n(h - 2)}" rx="13" fill="${t.dots('stars', 18, 0.12)}"/>` +
    groups.map((g, i) => `<path d="${g.map(([px, py]) => `M${Math.round(px * 10) / 10} ${Math.round(py * 10) / 10}h0`).join('')}" stroke="#fff" stroke-linecap="round" stroke-width="${[0.9, 1.1, 1.9][i]}" stroke-opacity="${[0.42, 0.7, 0.95][i]}"/>`).join('') +
    `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(R * 0.34)}" ry="${n(R * 0.18)}" fill="url(#core)"/><path d="${corner}" fill="none" stroke="#fff" stroke-width="1.3"/>`
  )
}

export function hobbies(wide) {
  const t = new Tile(wide ? WIDE : COMPACT, 100)
  const m = wide ? M.wide : M.compact
  const top = titled(t, 'Beyond the Code', wide, { time: 29.5 })
  const w = t.w - m * 2
  const pad = wide ? 28 : 16
  if (wide) {
    const plate = 318
    const room = w - plate - pad * 2 - 20
    const p = t.para(m + pad, top + 74, room, T.HOBBIES_NOTE, { size: 12, lead: 1.65 })
    const chips = t.chips(m + pad, p.bottom + 20, room, T.HOBBIES, { size: 11, h: 27, pad: 10, gap: 7 })
    const h = Math.round(chips.bottom - top + pad - 2)
    t.add(t.cell(m, top, w, h, { r: 22 }))
    t.add(t.text(m + pad, top + 46, T.HOBBIES_TITLE, { size: 17, weight: 700, fill: C.white }), p.svg, chips.svg)
    t.add(galaxy(t, m + w - plate - 20, top + 20, plate, h - 40))
    t.h = top + h + 36
  } else {
    const p = t.para(m + pad, top + 32, w - pad * 2, T.HOBBIES_NOTE, { size: 12.5, lead: 1.6 })
    const chips = t.chips(m + pad, p.bottom + 20, w - pad * 2, T.HOBBIES, { size: 11.5, h: 29, pad: 10, gap: 7 })
    const plateH = 170
    const h = chips.bottom + 16 + plateH + pad - top
    t.add(t.cell(m, top, w, h, { r: 18 }), p.svg, chips.svg, galaxy(t, m + pad, chips.bottom + 16, w - pad * 2, plateH))
    t.h = Math.round(top + h + 28)
  }
  return t.render({ title: 'Beyond the code' })
}

// ---- Contact -------------------------------------------------------------------------------

const PANEL = '#080809'
const LINE = 0.12

/** The card's own outline, for the slices it is cut into. */
function panelTop(x, w, h) {
  const r = 20
  return (
    `<path d="M${n(x)} ${h + 4}V${r}A${r} ${r} 0 0 1 ${n(x + r)} 0H${n(x + w - r)}A${r} ${r} 0 0 1 ${n(x + w)} ${r}V${h + 4}Z" fill="${PANEL}"/>` +
    `<path d="M${n(x + 0.5)} ${h + 4}V${r}A${r - 0.5} ${r - 0.5} 0 0 1 ${n(x + r)} .5H${n(x + w - r)}A${r - 0.5} ${r - 0.5} 0 0 1 ${n(x + w - 0.5)} ${r}V${h + 4}" fill="none" stroke="#fff" stroke-opacity="${LINE}"/>`
  )
}

export function mail(wide) {
  const m = wide ? M.wide : M.compact
  const t = new Tile(wide ? WIDE : COMPACT, 274)
  const w = t.w - m * 2
  const pad = wide ? 36 : 18
  const x = m + pad
  const lead = wide ? null : t.para(x, 80, w - pad * 2, T.CONTACT_LEAD.join(' '), { size: 12.5, lead: 1.6, fill: '#a5a5a5' })
  if (lead) t.h = Math.round(lead.bottom + 122)
  t.add(panelTop(m, w, t.h))
  t.def('<linearGradient id="rise" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#080809"/><stop offset="1" stop-color="#080809" stop-opacity="0"/></linearGradient><radialGradient id="dawn" cx=".26" cy="1.18" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".13"/><stop offset=".75" stop-color="#fff" stop-opacity="0"/></radialGradient>')
  const inner = `x="${n(m + 1)}" y="50" width="${n(w - 2)}" height="${n(t.h - 50)}"`
  t.add(`<rect ${inner} fill="${t.dots('mist', 18, 0.09)}"/><rect ${inner} fill="url(#rise)"/><rect ${inner} fill="url(#dawn)"/>`)
  t.add(`<circle cx="${n(x + 4)}" cy="25" r="8" fill="#fff" fill-opacity=".16"/><circle cx="${n(x + 4)}" cy="25" r="4" fill="#fff"/>`)
  t.add(t.text(x + 20, 29, 'Dushanbe, Tajikistan', { size: 11.5, weight: 700, fill: C.white }))
  t.add(t.text(m + w - pad, 29, 'UTC+5', { size: 11.5, fill: C.dim, anchor: 'end' }))
  t.add(rule(m + 1, 50, w - 2, 0.1))
  const size = (w - pad * 2) / (T.EMAIL.length * 0.6)
  if (wide) {
    t.add(t.text(x, 86, T.CONTACT_LEAD.join(' '), { size: 12.4, fill: '#a5a5a5' }))
    t.add(t.icon('fa-envelope', x, 113, 11, { fill: C.dim }), t.text(x + 18, 122, 'EMAIL', { size: 10.5, fill: C.dim, spacing: 0.16 }))
    t.add(t.text(x - 2, 170, T.EMAIL, { size, weight: 700, fill: C.white }))
    t.add(t.chip(x, 204, 'Write an email', { icon: 'fa-envelope', size: 12.5, h: 38, pad: 20, solid: true, weight: 700 }).svg)
  } else {
    t.add(lead.svg)
    t.add(t.text(x - 1, lead.bottom + 38, T.EMAIL, { size, weight: 700, fill: C.white }))
    t.add(t.chip(x, lead.bottom + 58, 'Write an email', { icon: 'fa-envelope', size: 13, h: 40, pad: 20, solid: true, weight: 700 }).svg)
  }
  return t.render({ title: `Email ${T.EMAIL}` })
}

/** Four equal cells inside a card with a margin, so the outer slices are wider. */
export const QUARTERS = (() => {
  const cell = (WIDE - M.wide * 2) / 4
  const outer = Math.round(((M.wide + cell) / WIDE) * 1e5) / 1e3
  const inner = Math.round((50 - outer) * 1e3) / 1e3
  return [outer, inner, inner, outer]
})()

export function contact(c, i, wide, ascii) {
  const total = wide ? WIDE : COMPACT
  const t = new Tile((total * QUARTERS[i]) / 100, wide ? 164 : 104)
  const m = wide ? M.wide : M.compact
  const x = i === 0 ? m : 0
  const w = t.w - x - (i === 3 ? m : 0)
  t.add(`<rect x="${n(i === 0 ? x : -4)}" y="-4" width="${n(w + (i === 0 || i === 3 ? 4 : 8))}" height="${t.h + 8}" fill="${PANEL}"/>`)
  t.add(rule(i === 0 ? x : -4, 0, w + (i === 0 || i === 3 ? 4 : 8), 0.1))
  t.add(`<path d="M${n(x + 0.5)} ${i === 0 ? -4 : 0}V${t.h + 4}" stroke="#fff" stroke-opacity="${i === 0 ? LINE : 0.1}"/>`)
  if (i === 3) t.add(`<path d="M${n(x + w - 0.5)} -4V${t.h + 4}" stroke="#fff" stroke-opacity="${LINE}"/>`)
  const badge = (bx, by, s) => `<rect x="${n(bx)}" y="${n(by)}" width="${s}" height="${s}" rx="${n(s * 0.26)}" fill="#fff"/>${t.icon(c.icon, bx + s * 0.24, by + s * 0.24, s * 0.52, { fill: '#000' })}`
  if (wide) {
    const pad = 22
    const art = ascii[c.name]
    const size = 7.4
    const handle = measure(c.handle, 11) > w - pad * 1.5 ? 10 : 11
    const words = [[86, measure(c.name, 15)], [106, measure(c.handle, handle)]]
    art.forEach((line, r) => {
      const y = 26 + r * 8.6
      const left = x + w - 10 - measure(line, size)
      const clear = Math.max(0, ...words.filter(([base]) => y > base - 14 && y < base + 10).map(([, ww]) => x + pad + ww + 8))
      const kept = [...line].map((ch, k) => (left + k * size * 0.6 < clear ? ' ' : ch)).join('')
      t.add(t.text(left, y, kept, { size, fill: '#424242' }))
    })
    t.add(badge(x + pad, 22, 34))
    t.add(t.text(x + pad, 86, c.name, { size: 15, weight: 700, fill: C.white }))
    t.add(t.text(x + pad, 106, c.handle, { size: handle, fill: '#a5a5a5' }))
    t.add(t.text(x + pad, 142, `${c.cta.toUpperCase()} ↗`, { size: 10, fill: C.text, spacing: 0.1, weight: 500 }))
  } else {
    t.add(badge(x + w / 2 - 18, 20, 36))
    t.add(t.text(x + w / 2, 80, c.name, { size: 12, weight: 700, fill: C.white, anchor: 'middle' }))
  }
  return t.render({ edge: i === 0 ? 'l' : i === 3 ? 'r' : '', title: c.name })
}

export function studio(wide, ascii) {
  const m = wide ? M.wide : M.compact
  const t = new Tile(wide ? WIDE : COMPACT, 100)
  const w = t.w - m * 2
  const pad = wide ? 22 : 16
  const x = m + pad
  const tx = x + 34 + 18
  const note = t.para(tx, 62, (wide ? 480 : w - (tx - m) - pad), T.STUDIO_NOTE, { size: 11.6, lead: 1.6, fill: '#a5a5a5' })
  const ctaY = note.bottom + 32
  const h = Math.round(ctaY + 26)
  const r = 20
  t.add(`<path d="M${n(m)} -4V${h - r}A${r} ${r} 0 0 0 ${n(m + r)} ${h}H${n(m + w - r)}A${r} ${r} 0 0 0 ${n(m + w)} ${h - r}V-4Z" fill="${PANEL}"/>`)
  t.add(`<path d="M${n(m + 0.5)} -4V${h - r}A${r - 0.5} ${r - 0.5} 0 0 0 ${n(m + r)} ${h - 0.5}H${n(m + w - r)}A${r - 0.5} ${r - 0.5} 0 0 0 ${n(m + w - 0.5)} ${h - r}V-4" fill="none" stroke="#fff" stroke-opacity="${LINE}"/>`)
  t.add(rule(m + 1, 0, w - 2, 0.1))
  t.add(`<rect x="${n(x)}" y="22" width="34" height="34" rx="9" fill="#fff"/>${t.icon('mintaka', x + 7, 27, 20, { fill: '#000', boxH: 24 })}`)
  t.add(t.text(tx, 38, 'Mintaka', { size: 15, weight: 700, fill: C.white }), t.text(tx + measure('Mintaka  ', 15), 38, 'my studio', { size: 11, fill: C.dim }))
  t.add(note.svg, t.text(tx, ctaY, 'START A PROJECT ↗', { size: 10, fill: C.text, spacing: 0.1, weight: 500 }))
  if (wide) ascii.Mintaka.forEach((line, i) => t.add(t.text(m + w - 30, 23 + i * 8.4, line, { size: 7.2, fill: '#424242', anchor: 'end' })))
  t.h = h + (wide ? 34 : 24)
  return t.render({ title: 'Mintaka, my studio' })
}

// ---- Footer --------------------------------------------------------------------------------

export function footer(wide) {
  const t = new Tile(wide ? WIDE : COMPACT, 100)
  const size = wide ? 11.2 : 11.5
  t.add(rule(-4, 0, t.w + 8, 0.12))
  t.add(t.text(t.w / 2, wide ? 40 : 36, `© ${YEAR} ${T.NAME.join(' ')}`, { size: wide ? 12.5 : 13, fill: C.text, anchor: 'middle' }))
  if (wide) {
    t.add(t.text(t.w / 2, 64, T.CERTS.join('  •  '), { size, fill: C.note, anchor: 'middle' }))
    t.h = 92
  } else {
    T.CERTS.forEach((c, i) => t.add(t.text(t.w / 2, 60 + i * 19, c, { size, fill: C.note, anchor: 'middle' })))
    t.h = 60 + T.CERTS.length * 19 + 10
  }
  return t.render({ corner: 'blbr', edge: 'lrb', title: T.NAME.join(' ') })
}
