#!/usr/bin/env node
// Draws the README banner: the name, over the last year of contributions
// written in the characters of billsharifzade.github.io's backdrop.
//
//   GITHUB_TOKEN=... node scripts/banner.mjs
//
// Zero dependencies, Node 20+. The lettering is JetBrains Mono (SIL OFL 1.1),
// kept as outlines in glyphs.json so the image never depends on a font.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const LOGIN = process.env.GH_LOGIN || 'BillSharifzade'
const TOKEN = process.env.GITHUB_TOKEN
if (!TOKEN) throw new Error('GITHUB_TOKEN is not set')

const GLYPHS = JSON.parse(readFileSync(new URL('./glyphs.json', import.meta.url), 'utf8'))
const MARKS = ['·', '=', 'x', '0', '8', '@']
const THEMES = {
  dark: { name: '#f4f4f4', days: ['#3a3f46', '#6e737a', '#8f949b', '#b3b7bc', '#d9dbde', '#ffffff'] },
  light: { name: '#0b0b0c', days: ['#c9ced4', '#a0a5ab', '#7d8288', '#5a5e63', '#36393d', '#000000'] },
}

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-banner' },
  body: JSON.stringify({
    query: `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
      weeks { contributionDays { weekday contributionCount } } } } } }`,
    variables: { login: LOGIN },
  }),
})
const json = await res.json()
if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json))
const weeks = json.data.user.contributionsCollection.contributionCalendar.weeks.map((w) => w.contributionDays)

const busiest = Math.max(1, ...weeks.flat().map((d) => d.contributionCount))
const level = (n) => (n ? Math.min(5, 1 + Math.floor((Math.log(n + 1) / Math.log(busiest + 1)) * 4.999)) : 0)
const r = (n) => Math.round(n * 100) / 100

const W = 846
const NAME = 'SHARIFZODA BILOL'
const TRACK = 0.555 // one letter's advance, tightened as on the site
const SIZE = (W - 3) / (NAME.length * TRACK - 0.02) // 3px of room for the outline
const BASE = SIZE * 0.75
const TOP = BASE + 38
const LINE = 15.5
const H = Math.round(TOP + 6 * LINE + 26)

function banner({ name, days }) {
  const id = (ch) => `g${[...Object.keys(GLYPHS)].indexOf(ch)}`
  const k = SIZE / 1000
  const letters = [...NAME]
    .map((ch, i) => {
      if (ch === ' ') return ''
      const hollow = i > NAME.indexOf(' ')
      const paint = hollow ? ` fill="none" stroke="${name}" stroke-width="20"` : ''
      return `<use href="#${id(ch)}" x="${r(i * TRACK * 1000)}"${paint}/>`
    })
    .join('')

  const pitch = W / weeks.length
  const size = 14.5
  const columns = weeks
    .map((week, i) => {
      const x = (i + 0.5) * pitch - size * 0.3
      const cells = week
        .map((d) => {
          const l = level(d.contributionCount)
          return `<use href="#${id(MARKS[l])}" y="${r((d.weekday * LINE * 1000) / size)}" fill="${days[l]}"/>`
        })
        .join('')
      return `<g transform="translate(${r(x)} ${r(TOP)})scale(${size / 1000})"><g class="w" style="animation-delay:${i * 16}ms">${cells}</g></g>`
    })
    .join('')

  // Each week settles into place once, left to right; then the picture is still.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"><title>Sharifzoda Bilol</title>` +
    '<style>.w{animation:in .7s cubic-bezier(.22,1,.36,1) backwards}@keyframes in{from{opacity:0;transform:translateY(900px)}}@media(prefers-reduced-motion:reduce){.w{animation:none}}</style>' +
    `<defs>${Object.entries(GLYPHS).map(([ch, d]) => `<path id="${id(ch)}" d="${d}"/>`).join('')}</defs>` +
    `<g fill="${name}" transform="translate(${r(-SIZE * 0.03)} ${r(BASE)})scale(${r(k * 1e4) / 1e4})">${letters}</g>${columns}</svg>\n`
  )
}

mkdirSync('assets', { recursive: true })
for (const [theme, colours] of Object.entries(THEMES)) writeFileSync(`assets/banner-${theme}.svg`, banner(colours))
console.log(`assets/banner-*.svg: ${W} × ${H}, ${weeks.length} weeks`)
