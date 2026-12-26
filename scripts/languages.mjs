#!/usr/bin/env node
// Draws the languages of my public repositories: a row per language, a column
// per repository from the oldest to the newest, and a heavier mark where there
// is more code. Also writes the figures into the picture's text in README.md.
//
//   GITHUB_TOKEN=... node scripts/languages.mjs

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { GLYPHS, LETTERS, MARKS, THEMES, github, r } from './common.mjs'

const ROWS = 8
// Copies of other people's projects. Their code is not mine to count.
const COPIES = ['rs-procs', 'rs-rdkafka']
// Bytes of one language in one repository from which each mark is used.
const STEPS = [1, 5e3, 25e3, 1e5, 4e5]

const nodes = []
let contributions
for (let after = null; ; ) {
  const { user } = await github(
    `query($login: String!, $after: String) { user(login: $login) {
      contributionsCollection { contributionCalendar { totalContributions } }
      repositories(first: 100, after: $after, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: { field: CREATED_AT, direction: ASC }) {
        pageInfo { hasNextPage endCursor }
        nodes { name createdAt languages(first: 30) { edges { size node { name } } } } } } }`,
    { after }
  )
  contributions = user.contributionsCollection.contributionCalendar.totalContributions
  nodes.push(...user.repositories.nodes)
  if (!user.repositories.pageInfo.hasNextPage) break
  after = user.repositories.pageInfo.endCursor
}

const repos = nodes
  .filter((repo) => !COPIES.includes(repo.name))
  .map((repo) => ({
    created: new Date(repo.createdAt),
    code: new Map(repo.languages.edges.map((e) => [e.node.name, e.size])),
  }))
  .filter((repo) => repo.code.size)

const sizes = new Map()
for (const { code } of repos) for (const [name, size] of code) sizes.set(name, (sizes.get(name) ?? 0) + size)
const total = [...sizes.values()].reduce((a, b) => a + b, 0)
const languages = [...sizes]
  .sort((a, b) => b[1] - a[1])
  .slice(0, ROWS)
  .map(([name, size]) => ({ name, share: `${Math.max(1, Math.round((size / total) * 100))}%` }))

const level = (bytes = 0) => STEPS.filter((step) => bytes >= step).length
const first = languages[0].name
const mostly = repos.filter(({ code }) => (code.get(first) ?? 0) * 2 > [...code.values()].reduce((a, b) => a + b, 0))
const FACTS = [
  `${repos.length} repositories`,
  `${mostly.length} mostly ${first}`,
  `${Math.round(total / 1e6)} MB of code`,
  `${contributions.toLocaleString('en-US')} contributions in the last year`,
]

// The first repository of each quarter, named after its year or its month.
const ticks = repos.flatMap(({ created }, i) => {
  const quarter = (d) => d.getUTCFullYear() * 4 + Math.floor(d.getUTCMonth() / 3)
  if (i && quarter(created) === quarter(repos[i - 1].created)) return []
  const newYear = !i || created.getUTCFullYear() !== repos[i - 1].created.getUTCFullYear()
  const label = newYear ? String(created.getUTCFullYear()) : created.toLocaleString('en', { month: 'short', timeZone: 'UTC' })
  return [{ i, label, year: newYear }]
})

const LAYOUTS = {
  '': { W: 846, text: 14, mark: 14.5, line: 21, left: 112, right: 52, facts: 4 },
  '-phone': { W: 390, text: 12, mark: 9.5, line: 19, left: 84, right: 34, facts: 2 },
}

function picture({ name, quiet, days }, { W, text, mark, line, left, right, facts }) {
  const used = new Map()
  const use = (set, ch) => {
    const key = (set === GLYPHS ? 'm' : 't') + ch.codePointAt(0)
    used.set(key, set[ch])
    return key
  }
  const width = (s) => s.length * 0.6 * text
  const write = (s, x, y, fill, end = false) =>
    `<g fill="${fill}" transform="translate(${r(end ? x - width(s) : x)} ${r(y)})scale(${text / 1000})">` +
    [...s].map((ch, i) => (ch === ' ' ? '' : `<use href="#${use(LETTERS, ch)}" x="${i * 600}"/>`)).join('') +
    '</g>'

  // The figures, in as many columns as fit.
  const head = FACTS.map((fact, i) => {
    const row = Math.floor(i / facts)
    const free = (W - FACTS.slice(row * facts, (row + 1) * facts).reduce((sum, f) => sum + width(f), 0)) / (facts - 1)
    const x = FACTS.slice(row * facts, i).reduce((sum, f) => sum + width(f) + free, 0)
    return write(fact, x, text + row * line, name)
  })
  const top = text + Math.floor((FACTS.length - 1) / facts) * line + line * 2.1

  const pitch = (W - left - right) / repos.length
  const gap = text * 0.6
  // Every year is named, moved left if the next one needs the room. A month is
  // named only where it fits.
  const placed = []
  for (const { i, label, year } of [...ticks].sort((a, b) => b.year - a.year || b.i - a.i)) {
    const x = left + i * pitch
    const next = Math.min(W, ...placed.filter((p) => p.i > i).map((p) => p.x)) - gap - width(label)
    const previous = Math.max(-Infinity, ...placed.filter((p) => p.i < i).map((p) => p.x + width(p.label))) + gap
    if (year) placed.push({ i, label, x: Math.min(x, next) })
    else if (x >= previous && x <= next) placed.push({ i, label, x })
  }
  const dates = placed.map(({ label, x }) => write(label, x, top, quiet))

  const y = (row) => top + line * (1.15 + row)
  const names = languages.map((l, row) => write(l.name, 0, y(row), name) + write(l.share, W, y(row), name, true))
  const columns = repos.map(({ code }, i) => {
    const cells = languages.map((l, row) => {
      const n = level(code.get(l.name))
      return `<use href="#${use(GLYPHS, MARKS[n])}" y="${r((y(row) * 1000) / mark)}" fill="${days[n]}"/>`
    })
    const x = left + i * pitch
    return `<g transform="translate(${r(x)} 0)scale(${mark / 1000})"><g class="c" style="animation-delay:${i * 22}ms">${cells.join('')}</g></g>`
  })

  const H = Math.ceil(y(languages.length - 1) + line * 0.5)
  const body = [...head, ...dates, ...names, ...columns].join('')
  // Each repository settles into place once, oldest first; then the picture is still.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"><title>Languages by repository</title>` +
    '<style>.c{animation:in .7s cubic-bezier(.22,1,.36,1) backwards}@keyframes in{from{opacity:0;transform:translateY(900px)}}@media(prefers-reduced-motion:reduce){.c{animation:none}}</style>' +
    `<defs>${[...used].map(([key, d]) => `<path id="${key}" d="${d}"/>`).join('')}</defs>${body}</svg>\n`
  )
}

mkdirSync('assets', { recursive: true })
for (const [theme, colours] of Object.entries(THEMES))
  for (const [suffix, layout] of Object.entries(LAYOUTS))
    writeFileSync(`assets/languages-${theme}${suffix}.svg`, picture(colours, layout))

// The same facts for whoever cannot see the picture.
const alt = `${FACTS.join(', ')}. By share of code: ${languages.map((l) => `${l.name} ${l.share}`).join(', ')}.`
const readme = readFileSync('README.md', 'utf8')
const image = /(<img src="assets\/languages-light\.svg"[^>]* alt=")[^"]*(")/
if (!image.test(readme)) throw new Error('README.md does not show assets/languages-light.svg')
writeFileSync('README.md', readme.replace(image, (_, before, after) => before + alt + after))
console.log(alt)
