// The drawing kit the tiles share. Every tile is one SVG that carries all it
// needs: lettering is drawn from JetBrains Mono outlines (data/font.json), so
// nothing depends on the viewer's fonts or on what an image may load.

import { readFileSync } from 'node:fs'

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'))
const FONT = load('font')
const ICONS = load('icons')

/** The site's colours (react/src/index.css, Hero.css, ProjectImpact.css). */
export const C = {
  white: '#ffffff',
  name: '#f4f4f4',
  text: '#e3d3d3',
  soft: '#c8b9b9',
  silver: '#bdbdbd',
  note: '#9c9c9c',
  dim: '#8a8a8a',
  faint: '#6d6d6d',
}

const ADVANCE = FONT.advance / FONT.upem

export const n = (v) => String(Math.round(v * 100) / 100).replace(/^(-?)0\./, '$1.')
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Width of a string: the type is monospaced, so it is only a count. */
export const measure = (str, size, spacing = 0) => [...str].length * size * (ADVANCE + spacing) - (str ? size * spacing : 0)

/** A seeded generator, so a rebuild draws the same picture. */
export function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Breaks "plain **strong** text" into lines of at most `max` characters; \n forces a break. */
export function wrap(source, max) {
  if (source.includes('\n')) return source.split('\n').flatMap((line) => wrap(line, max))
  const words = []
  let strong = false
  for (const part of source.split(/(\*\*)/)) {
    if (part === '**') strong = !strong
    else for (const token of part.split(/(\s+)/)) if (token) words.push({ s: token, strong, space: /^\s+$/.test(token) })
  }
  // Glue tokens without a space between them, so "**AI**," never breaks.
  const units = []
  for (const w of words) {
    if (w.space) units.push({ space: true, strong: w.strong })
    else if (units.length && !units.at(-1).space) units.at(-1).parts.push(w)
    else units.push({ parts: [w] })
  }
  const lines = [[]]
  let length = 0
  let gap = null
  for (const u of units) {
    if (u.space) {
      gap = u
      continue
    }
    const size = u.parts.reduce((s, p) => s + [...p.s].length, 0)
    if (length && length + 1 + size > max) {
      lines.push([])
      length = 0
    } else if (length && gap) {
      lines.at(-1).push({ s: ' ', strong: gap.strong })
      length += 1
    }
    lines.at(-1).push(...u.parts)
    length += size
    gap = null
  }
  // Merge neighbours of the same kind into runs.
  return lines.map((line) =>
    line.reduce((runs, p) => {
      if (runs.length && runs.at(-1).strong === p.strong) runs.at(-1).s += p.s
      else runs.push({ s: p.s, strong: p.strong })
      return runs
    }, []),
  )
}

const ID = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

export class Tile {
  constructor(w, h) {
    this.w = w
    this.h = h
    this.glyphs = new Map()
    this.defs = []
    this.css = ''
    this.body = []
  }

  add(...parts) {
    this.body.push(...parts)
    return this
  }

  def(markup) {
    if (!this.defs.includes(markup)) this.defs.push(markup)
  }

  glyph(ch, weight) {
    const d = FONT.glyphs[weight][ch]
    if (d === undefined) throw new Error(`"${ch}" (${weight}) is not in data/font.json: add it to scripts/font.mjs and rerun`)
    const key = `${weight}${ch}`
    if (!this.glyphs.has(key)) {
      const i = this.glyphs.size
      this.glyphs.set(key, { id: i < 52 ? ID[i] : ID[Math.floor(i / 52) - 1] + ID[i % 52], d })
    }
    return this.glyphs.get(key).id
  }

  /** One line of text; (x, y) is on the baseline. */
  text(x, y, str, { size = 12, weight = 400, fill = C.text, anchor = 'start', spacing = 0, attrs = '', stroke = 0 } = {}) {
    const width = measure(str, size, spacing)
    const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x
    const step = (ADVANCE + spacing) * FONT.upem
    const uses = [...str].map((ch, i) => (ch === ' ' ? '' : `<use href="#${this.glyph(ch, weight)}"${i ? ` x="${n(i * step)}"` : ''}/>`)).join('')
    const paint = stroke ? `fill="none" stroke="${fill}" stroke-width="${n((stroke / size) * FONT.upem)}"` : `fill="${fill}"`
    return `<g ${paint}${attrs && ` ${attrs}`} transform="translate(${n(left)} ${n(y)})scale(${String(size / FONT.upem).replace(/^0/, '')})">${uses}</g>`
  }

  /** A paragraph with **strong** runs, optionally with the site's marker behind them. */
  para(x, y, width, source, { size = 13, lead = 1.6, weight = 400, fill = C.soft, strong = C.white, strongWeight = 500, marker = false, align = 'start' } = {}) {
    const lines = wrap(source, Math.floor(width / (size * ADVANCE) + 1e-6))
    const out = []
    lines.forEach((runs, i) => {
      const total = runs.reduce((s, r) => s + measure(r.s, size), 0)
      let at = align === 'middle' ? x + (width - total) / 2 : x
      const base = y + i * size * lead
      for (const r of runs) {
        const w = measure(r.s, size)
        if (r.strong && marker) out.push(`<path d="M${n(at - 2)} ${n(base + size * 0.12)}h${n(w + 4)}" stroke="#fff" stroke-opacity=".2" stroke-width="${n(size * 0.42)}"/>`)
        out.push(this.text(at, base, r.s, { size, weight: r.strong ? strongWeight : weight, fill: r.strong ? strong : fill }))
        at += w
      }
    })
    return { svg: out.join(''), lines: lines.length, bottom: y + (lines.length - 1) * size * lead }
  }

  /** An icon, fitted into a box and centred in it. */
  icon(name, x, y, box, { fill = C.white, attrs = '', boxH = box } = {}) {
    const mark = ICONS[name]
    if (!mark) throw new Error(`no icon "${name}" in data/icons.json`)
    const [w, h, d, ox = 0, oy = 0] = mark
    const k = Math.min(box / w, boxH / h)
    const id = `i-${name}`
    this.def(`<path id="${id}" fill-rule="evenodd" d="${d}"/>`)
    const place = `translate(${n(x + (box - w * k) / 2)} ${n(y + (boxH - h * k) / 2)})scale(${Math.round(k * 1e5) / 1e5})${ox || oy ? `translate(${ox} ${oy})` : ''}`
    return `<use href="#${id}" fill="${fill}"${attrs && ` ${attrs}`} transform="${place}"/>`
  }

  /** The dotted texture behind the site's big figures. */
  dots(id, gap = 11, opacity = 0.13) {
    this.def(`<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse"><circle cx="${gap / 2}" cy="${gap / 2}" r="1" fill="#fff" fill-opacity="${opacity}"/></pattern>`)
    return `url(#${id})`
  }

  /** A raised cell: the site's Impact card. */
  cell(x, y, w, h, { r = 12, grid = false } = {}) {
    this.def('<linearGradient id="cell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151515"/><stop offset="1" stop-color="#0b0b0b"/></linearGradient>')
    const box = `x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}"`
    let out = `<rect ${box} fill="url(#cell)"/>`
    if (grid) {
      this.def('<linearGradient id="sink" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="#0b0b0b" stop-opacity="0"/><stop offset=".78" stop-color="#0b0b0b"/></linearGradient>')
      out += `<rect ${box} fill="${this.dots('dots')}"/><rect ${box} fill="url(#sink)"/>`
    }
    return `${out}<rect x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${n(w - 1)}" height="${n(h - 1)}" rx="${r - 0.5}" fill="none" stroke="#fff" stroke-opacity=".1"/>`
  }

  /** A window with its title bar. */
  window(x, y, w, h, title, { bar = 34, r = 14, right = '', size = 10.5, dot = 3.6 } = {}) {
    const mid = y + bar / 2
    const dots = [0, 1, 2].map((i) => `<circle cx="${n(x + 18 + i * dot * 3.4)}" cy="${n(mid)}" r="${dot}" fill="#4d4d4d"/>`).join('')
    let at = x + 18 + dot * 10.4
    const label = title
      .map(([s, strong]) => {
        const t = this.text(at, mid + size * 0.34, s, { size, weight: strong ? 700 : 400, fill: strong ? C.white : C.dim })
        at += measure(s, size)
        return t
      })
      .join('')
    return (
      `<rect x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${n(w - 1)}" height="${n(h - 1)}" rx="${r}" fill="#070707" stroke="#fff" stroke-opacity=".13"/>` +
      `<path d="M${n(x + 1)} ${n(y + bar + 0.5)}h${n(w - 2)}" stroke="#fff" stroke-opacity=".1"/>${dots}${label}` +
      (right ? this.text(x + w - 18, mid + size * 0.34, right, { size, fill: C.faint, anchor: 'end' }) : '')
    )
  }

  /** A chip with an optional icon. Returns its markup and width. */
  chip(x, y, label, { icon = '', size = 10.5, h = 24, pad = 10, fill = C.text, solid = false, weight = 400 } = {}) {
    const mark = icon ? size * 1.15 : 0
    const w = pad * 2 + (icon ? mark + 6 : 0) + measure(label, size)
    const shell = solid
      ? `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${h}" rx="${h / 2}" fill="#fff"/>`
      : `<rect x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${n(w - 1)}" height="${h - 1}" rx="${(h - 1) / 2}" fill="#fff" fill-opacity=".03" stroke="#fff" stroke-opacity=".16"/>`
    const ink = solid ? '#000' : fill
    const svg =
      shell +
      (icon ? this.icon(icon, x + pad, y + (h - mark) / 2, mark, { fill: ink }) : '') +
      this.text(x + pad + (icon ? mark + 6 : 0), y + h / 2 + size * 0.35, label, { size, fill: ink, weight })
    return { svg, w }
  }

  /** Chips laid in rows no wider than `width`. */
  chips(x, y, width, items, { gap = 6, rows = Infinity, ...style } = {}) {
    let at = x
    let top = y
    let row = 1
    let svg = ''
    const h = style.h ?? 24
    for (const [label, icon] of items) {
      const probe = this.chip(at, top, label, { icon, ...style })
      if (at > x && at + probe.w > x + width) {
        if (++row > rows) break
        at = x
        top += h + gap
      }
      const placed = this.chip(at, top, label, { icon, ...style })
      svg += placed.svg
      at += placed.w + gap
    }
    return { svg, bottom: top + h }
  }

  /**
   * The tile as an SVG file. The tiles stack into one black page, so each
   * paints past its own edges, stretches to exactly the box it is given, and
   * draws only the parts of the page's outline that fall on it.
   */
  render({ edge = 'lr', corner = '', title = '' } = {}) {
    const { w, h } = this
    const r = 16
    const [tl, tr, br, bl] = ['tl', 'tr', 'br', 'bl'].map((c) => corner.includes(c))
    const over = 4
    const x0 = tl || bl ? 0 : -over
    const x1 = tr || br ? w : w + over
    const y0 = tl || tr ? 0 : -over
    const y1 = bl || br ? h : h + over
    const arc = (on, x, y) => (on ? `A${r} ${r} 0 0 1 ${n(x)} ${n(y)}` : '')
    const page =
      `M${n(tl ? r : x0)} ${n(y0)}H${n(tr ? w - r : x1)}${arc(tr, w, r)}V${n(br ? h - r : y1)}${arc(br, w - r, h)}` +
      `H${n(bl ? r : x0)}${arc(bl, 0, h - r)}V${n(tl ? r : y0)}${arc(tl, r, 0)}Z`
    const s = 0.5
    const q = r - s
    const line = []
    if (edge.includes('l')) line.push(`M${s} ${n(tl ? r : y0)}V${n(bl ? h - r : y1)}`)
    if (edge.includes('r')) line.push(`M${n(w - s)} ${n(tr ? r : y0)}V${n(br ? h - r : y1)}`)
    if (tl) line.push(`M${s} ${r}A${q} ${q} 0 0 1 ${r} ${s}`)
    if (tr) line.push(`M${n(w - r)} ${s}A${q} ${q} 0 0 1 ${n(w - s)} ${r}`)
    if (bl) line.push(`M${r} ${n(h - s)}A${q} ${q} 0 0 1 ${s} ${n(h - r)}`)
    if (br) line.push(`M${n(w - s)} ${n(h - r)}A${q} ${q} 0 0 1 ${n(w - r)} ${n(h - s)}`)
    if (edge.includes('t')) line.push(`M${n(tl ? r : x0)} ${s}H${n(tr ? w - r : x1)}`)
    if (edge.includes('b')) line.push(`M${n(bl ? r : x0)} ${n(h - s)}H${n(br ? w - r : x1)}`)
    const glyphs = [...this.glyphs.values()].map((g) => `<path id="${g.id}" d="${g.d}"/>`).join('')
    const defs = glyphs + this.defs.join('')
    const css = this.css && `<style>${this.css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}" height="${n(h)}" viewBox="0 0 ${n(w)} ${n(h)}" preserveAspectRatio="none" role="img">` +
      `<title>${esc(title)}</title>${css}<defs>${defs}</defs>` +
      `<path d="${page}" fill="#000"/>${this.body.join('')}` +
      `${line.length ? `<path d="${line.join('')}" fill="none" stroke="#fff" stroke-opacity=".14"/>` : ''}</svg>\n`
    )
  }
}
