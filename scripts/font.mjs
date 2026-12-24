#!/usr/bin/env node
// Extracts the outlines the tiles are lettered with, so the SVGs carry their
// own type and never ask the viewer for a font. Only needed when a character
// or a weight is added; the result is committed.
//
//   node scripts/font.mjs <dir with JetBrainsMono-{Regular,Medium,Bold,ExtraBold}.ttf>
//
// Zero dependencies: reads cmap (format 4/12), loca and glyf directly.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const DIR = process.argv[2]
if (!DIR) {
  console.error('usage: node scripts/font.mjs <dir with JetBrainsMono-*.ttf>')
  process.exit(1)
}

const WEIGHTS = { 400: 'Regular', 500: 'Medium', 700: 'Bold', 800: 'ExtraBold' }
const ASCII = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i))
const EXTRA = [...'·•—–×≤≥±µ©…’‘“”→←↑↓↗▸●○✓█░−']

function parse(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  const table = {}
  for (let i = 0; i < v.getUint16(4); i++) {
    const o = 12 + i * 16
    table[buf.toString('latin1', o, o + 4)] = v.getUint32(o + 8)
  }
  const upem = v.getUint16(table.head + 18)
  const longLoca = v.getInt16(table.head + 50) === 1
  const loca = (g) => table.glyf + (longLoca ? v.getUint32(table.loca + g * 4) : v.getUint16(table.loca + g * 2) * 2)

  const maps = []
  for (let i = 0; i < v.getUint16(table.cmap + 2); i++) maps.push(table.cmap + v.getUint32(table.cmap + 4 + i * 8 + 4))
  const glyphId = (cp) => {
    for (const s of maps) {
      const format = v.getUint16(s)
      if (format === 12) {
        for (let i = 0, o = s + 16; i < v.getUint32(s + 12); i++, o += 12)
          if (cp >= v.getUint32(o) && cp <= v.getUint32(o + 4)) return v.getUint32(o + 8) + cp - v.getUint32(o)
      }
      if (format === 4) {
        const n = v.getUint16(s + 6)
        for (let i = 0; i < n; i += 2) {
          if (cp > v.getUint16(s + 14 + i)) continue
          const start = v.getUint16(s + 16 + n + i)
          if (cp < start) break
          const delta = v.getUint16(s + 16 + n * 2 + i)
          const at = s + 16 + n * 3 + i
          const range = v.getUint16(at)
          if (!range) return (cp + delta) & 0xffff
          const g = v.getUint16(at + range + (cp - start) * 2)
          return g ? (g + delta) & 0xffff : 0
        }
      }
    }
    return 0
  }

  // Contours as lists of { x, y, on }, composites flattened.
  function contours(g) {
    let p = loca(g)
    if (loca(g + 1) === p) return []
    const count = v.getInt16(p)
    p += 10
    if (count < 0) {
      const out = []
      for (let flags = 0x20; flags & 0x20; ) {
        flags = v.getUint16(p)
        const child = v.getUint16(p + 2)
        p += 4
        const wide = flags & 1
        const dx = wide ? v.getInt16(p) : v.getInt8(p)
        const dy = wide ? v.getInt16(p + 2) : v.getInt8(p + 1)
        p += wide ? 4 : 2
        let [a, b, c, d] = [1, 0, 0, 1]
        const f = () => ((p += 2), v.getInt16(p - 2) / 16384)
        if (flags & 0x08) a = d = f()
        else if (flags & 0x40) [a, d] = [f(), f()]
        else if (flags & 0x80) [a, b, c, d] = [f(), f(), f(), f()]
        for (const path of contours(child))
          out.push(path.map((q) => ({ x: a * q.x + c * q.y + dx, y: b * q.x + d * q.y + dy, on: q.on })))
      }
      return out
    }
    const ends = Array.from({ length: count }, (_, i) => v.getUint16(p + i * 2))
    p += count * 2
    p += 2 + v.getUint16(p)
    const n = count ? ends[count - 1] + 1 : 0
    const flags = []
    while (flags.length < n) {
      const f = v.getUint8(p++)
      flags.push(f)
      if (f & 8) for (let r = v.getUint8(p++); r > 0; r--) flags.push(f)
    }
    const axis = (short, same) => {
      let at = 0
      return flags.map((f) => {
        if (f & short) at += f & same ? v.getUint8(p++) : -v.getUint8(p++)
        else if (!(f & same)) ((at += v.getInt16(p)), (p += 2))
        return at
      })
    }
    const xs = axis(2, 16)
    const ys = axis(4, 32)
    return ends.map((e, i) => {
      const from = i ? ends[i - 1] + 1 : 0
      return Array.from({ length: e - from + 1 }, (_, k) => ({ x: xs[from + k], y: ys[from + k], on: !!(flags[from + k] & 1) }))
    })
  }

  // SVG path data, y down, in the font's units.
  function path(cp) {
    const g = glyphId(cp)
    if (!g) return null
    const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true })
    const at = (q) => `${Math.round(q.x)} ${Math.round(-q.y)}`
    return contours(g)
      .map((pts) => {
        const first = pts.findIndex((q) => q.on)
        const start = first >= 0 ? pts[first] : mid(pts[0], pts[pts.length - 1])
        const ring = first >= 0 ? [...pts.slice(first + 1), ...pts.slice(0, first)] : pts
        let d = `M${at(start)}`
        for (let i = 0; i < ring.length; i++) {
          const q = ring[i]
          if (q.on) d += `L${at(q)}`
          else {
            const next = ring[i + 1] ?? start
            if (next.on) i++
            d += `Q${at(q)} ${at(next.on ? next : mid(q, next))}`
          }
        }
        return `${d}Z`
      })
      .join('')
  }
  return { upem, path }
}

const out = { family: 'JetBrains Mono', license: 'SIL Open Font License 1.1', upem: 1000, advance: 600, glyphs: {} }
for (const [weight, style] of Object.entries(WEIGHTS)) {
  const font = parse(readFileSync(join(DIR, `JetBrainsMono-${style}.ttf`)))
  if (font.upem !== out.upem) throw new Error(`unexpected units per em: ${font.upem}`)
  out.glyphs[weight] = {}
  for (const ch of [...ASCII, ...EXTRA]) {
    const d = font.path(ch.codePointAt(0))
    if (d === null) console.warn(`${style}: no glyph for ${ch}`)
    else out.glyphs[weight][ch] = d
  }
}
const file = new URL('./data/font.json', import.meta.url)
writeFileSync(file, `${JSON.stringify(out)}\n`)
console.log('wrote', file.pathname)
