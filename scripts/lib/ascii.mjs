// The site's backdrop: light over a dark horizon, drawn as characters. This is
// GradientASCII.jsx's shader worked out once per cell, for a still frame.

import { n } from './draw.mjs'

/** Characters from dimmest to brightest. */
export const RAMP = ' =+xX0S8#@'

const CELL_W = 9
const CELL_H = 15
const SIZE = 11.7

const fract = (x) => x - Math.floor(x)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

export function hash12(x, y) {
  let [a, b, c] = [fract(x * 0.1031), fract(y * 0.1031), fract(x * 0.1031)]
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33)
  a += d
  b += d
  c += d
  return fract((a + b) * c)
}

function hash22(x, y) {
  let [a, b, c] = [fract(x * 0.1031), fract(y * 0.103), fract(x * 0.0973)]
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33)
  a += d
  b += d
  c += d
  return [fract((a + b) * c) * 2 - 1, fract((a + c) * b) * 2 - 1]
}

function noise(x, y) {
  const [ix, iy, fx, fy] = [Math.floor(x), Math.floor(y), fract(x), fract(y)]
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)
  const at = (ox, oy) => {
    const [gx, gy] = hash22(ix + ox, iy + oy)
    return gx * (fx - ox) + gy * (fy - oy)
  }
  const [u, v] = [ease(fx), ease(fy)]
  return 0.5 + 0.5 * mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v)
}

// Charcoal through silver to white, mixed as the shader does (OKLab lightness).
const LIGHT = [0x3d, 0x98, 0xc0, 0xff].map((v) => Math.cbrt(((v / 255 + 0.055) / 1.055) ** 2.4))
function tone(t) {
  const x = smooth(0.3, 1, t) * (LIGHT.length - 1)
  const i = Math.floor(x)
  return [mix(LIGHT[i], LIGHT[Math.min(i + 1, LIGHT.length - 1)], fract(x)), smooth(0, 0.38, t)]
}

/** The light at (u, v) of the frame, 0 to 1 from the top left. */
function light(u, v, aspect, time) {
  let x = (u - 0.5) * aspect
  let y = 0.5 - v
  const wx = noise(x * 1.6, y * 1.6 + time * 0.3) - 0.5
  const wy = noise(x * 1.6 + 4.3, y * 1.6 - time * 0.24) - 0.5
  x += wx * 0.09
  y += wy * 0.09
  const span = 0.5 * Math.max(aspect, 1)
  const across = x / span
  const edge = y - (-0.17 - 0.2 * across * across + 0.02 * Math.sin(time * 0.6))
  const rim = 0.38 * smooth(-0.135, 0.42, edge)
  const spread = Math.hypot((x - 0.08 * Math.sin(time * 0.31) * span) / (0.95 * span), (y - 0.58) / 0.75)
  const sky = mix(0.55, 1, smooth(0.2, 0.95, spread))
  const k = smooth(0.18, 0.62, edge)
  const [l1, a1] = tone(rim)
  const [l2, a2] = tone(sky)
  const linear = mix(l1, l2, k) ** 3
  const encoded = linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055
  const alpha = mix(a1, a2, k)
  return [encoded * alpha, alpha]
}

/**
 * Fills the top `h` of a tile. `time` picks the frame, so no two sections show
 * the same one. Cells inside `clear` ([x, y, w, h] boxes) stay empty, so a
 * title never sits on top of characters.
 */
export function field(tile, h, { time = 0, clear = [], gain = 1 } = {}) {
  const { w } = tile
  const frame = h / 0.86
  const cols = Math.ceil(w / CELL_W)
  const rows = Math.ceil(h / CELL_H)
  const x0 = (w - cols * CELL_W) / 2
  const byShade = new Map()
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const cx = x0 + (c + 0.5) * CELL_W
      const cy = (r + 0.5) * CELL_H
      if (clear.some(([x, y, bw, bh]) => cx > x && cx < x + bw && cy > y && cy < y + bh)) continue
      const [value, alpha] = light(cx / w, cy / frame, w / frame, time)
      const seedX = c + Math.round(time * 7)
      const pick = hash12(seedX, r)
      const level = hash12(seedX * 1.73 + 4.1, r * 1.73 + 4.1)
      const t = clamp(value ** 0.75 + (level - 0.5) * 0.14)
      const index = Math.round(t * (RAMP.length - 1))
      if (!index || pick > 0.8 * mix(1, 0.3 + t * 1.1, 0.55)) continue
      const fade = (1 - smooth(h * 0.6, h * 0.97, cy)) * mix(0.35, 1, smooth(0, h * 0.24, cy))
      const cover = 0.85 * smooth(0.03, 0.1, value) * mix(1, 0.35 + 0.65 * level, 0.55) * fade
      const shade = Math.round((value * 0.2 * fade + (value * 0.55 + 0.03 * alpha) * cover) * gain * 14)
      if (shade < 1) continue
      const key = Math.min(14, shade)
      if (!byShade.has(key)) byShade.set(key, [])
      byShade.get(key).push([RAMP[index], c, r])
    }
  tile.def(
    `<radialGradient id="sky" gradientUnits="userSpaceOnUse" cx="${n(w / 2)}" cy="${n(h * 1.25)}" r="1" gradientTransform="translate(${n(w / 2)} ${n(h * 1.25)})scale(${n(w * 0.72)} ${n(h * 1.6)})translate(${n(-w / 2)} ${n(-h * 1.25)})">` +
      '<stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".17"/></radialGradient>',
  )
  tile.def(
    '<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".2" stop-color="#000" stop-opacity="0"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset=".97" stop-color="#000"/></linearGradient>',
  )
  const k = SIZE / 1000
  const glyphs = [...byShade.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([shade, cells]) => {
      const g = Math.round((shade / 14) * 255).toString(16).padStart(2, '0')
      const uses = cells.map(([ch, c, r]) => `<use href="#${tile.glyph(ch, 400)}" x="${Math.round((c * CELL_W) / k)}" y="${Math.round((r * CELL_H) / k)}"/>`).join('')
      return `<g fill="#${g}${g}${g}">${uses}</g>`
    })
    .join('')
  // The shade reaches past the light on every side, so no edge of it shows.
  const box = (over) => `x="${-4 - over}" y="${-4 - over}" width="${n(w + 8 + over * 2)}" height="${n(h + 4 + over * 2)}"`
  return `<rect ${box(0)} fill="url(#sky)"/><rect ${box(3)} fill="url(#dusk)"/><g transform="translate(${n(x0 + 1)} ${n(CELL_H * 0.76)})scale(${k})">${glyphs}</g>`
}
