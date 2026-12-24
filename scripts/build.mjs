#!/usr/bin/env node
// Draws the profile: every tile in assets/ and the README that lays them out.
// Zero dependencies, Node 20+. The activity tile is drawn by stats.mjs, since
// it needs the GitHub API.
//
//   node scripts/build.mjs

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { esc } from './lib/draw.mjs'
import * as T from './content.mjs'
import * as draw from './tiles.mjs'

const ROOT = new URL('../', import.meta.url)
const ASCII = JSON.parse(readFileSync(new URL('./data/ascii-logos.json', import.meta.url), 'utf8'))
mkdirSync(new URL('assets/', ROOT), { recursive: true })

// Phones, and the widths where GitHub's sidebar squeezes the README column.
const COMPACT = '(max-width: 620px), (min-width: 768px) and (max-width: 910px)'

const write = (name, render) => {
  writeFileSync(new URL(`assets/${name}.svg`, ROOT), render(true))
  writeFileSync(new URL(`assets/${name}-m.svg`, ROOT), render(false))
}

/** One tile as a link. Tiles in a row must touch: no whitespace between them. */
const tile = (name, href, alt, width = 100) =>
  `<a href="${esc(href)}"><picture><source media="${COMPACT}" srcset="assets/${name}-m.svg"><img src="assets/${name}.svg" alt="${esc(alt)}" width="${width}%" align="top"></picture></a>`

const plain = (s) => s.replaceAll('**', '').replace(/\s+/g, ' ')
const at = (id) => `${T.SITE}#${id}`
const rows = []
const row = (...tiles) => rows.push(tiles.join(''))
const single = (name, href, alt, render) => {
  if (render) write(name, render)
  row(tile(name, href, alt))
}

// ---- The page, top to bottom ---------------------------------------------------

row(
  ...draw.NAV.map((item) => {
    write(`nav-${item.key}`, (wide) => draw.nav(item, wide))
    return tile(`nav-${item.key}`, item.href, item.alt, item.share)
  }),
)

single('hero', T.SITE, `${T.NAME.join(' ')}. ${T.ROLES.join(' · ')}. ${plain(T.LEAD)}`, draw.hero)
single('about', at('about'), `About me. ${plain(T.ABOUT)}`, draw.about)
single('numbers', at('experience'), `Numbers I stand behind. ${T.NUMBERS.map((c) => `${c.label === 'Up to' ? 'Up to ' : `${c.label}: `}${c.figure} ${c.note}`).join('. ')}.`, draw.numbers)
single('skills', at('skills'), `Skills. ${T.SKILLS.map((s) => `${s.name}: ${s.list.join(', ')}`).join('. ')}.`, draw.skills)

single('title-projects', at('projects'), 'Selected projects', (wide) => draw.title('Selected Projects', wide, { time: 12.3, sub: '~/projects $ ls --sort=impact', h: [126, 100] }))
for (let i = 0; i < T.PROJECTS.length; i += 2)
  row(
    ...T.PROJECTS.slice(i, i + 2).map((p, k) => {
      const name = `project-${p.repo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      write(name, (wide) => draw.project(p, 'lr'[k], wide))
      return tile(name, T.repoUrl(p), `${p.name}. ${plain(p.blurb)} ${plain(p.metrics.map((c) => `${c.figure} ${c.note}`).join('; '))}.`, 50)
    }),
  )
row(
  ...T.MORE.map((p, i) => {
    const name = `more-${p.repo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    write(name, (wide) => draw.more(p, i, wide))
    return tile(name, T.repoUrl(p), `${p.name}. ${p.note}`, draw.THIRDS[i])
  }),
)

single('progress', at('in-progress'), `Projects in progress. ${T.WIP.map((p) => `${p.name}, ${p.desc}: ${Math.round(p.progress * 100)}%`).join('. ')}.`, draw.progress)
single('journey', at('experience'), `Professional journey. ${T.JOURNEY.map((j) => `${j.title}, ${j.at}, ${j.date}`).join('. ')}.`, draw.journey)
single('activity', `https://github.com/BillSharifzade?tab=repositories`, 'GitHub activity over the last year: contributions by day, streaks, repositories, stars, followers and languages. Redrawn every day.')
single('hobbies', at('hobbies'), `Beyond the code. ${T.HOBBIES.map(([h]) => h).join(', ')}.`, draw.hobbies)

single('title-contact', at('contact'), 'Let’s connect', (wide) => draw.title("Let's Connect", wide, { time: 35.8 }))
single('mail', T.LINKS.email, `${T.CONTACT_LEAD.join(' ')} Email ${T.EMAIL}`, draw.mail)
row(
  ...T.CONTACTS.map((c, i) => {
    const name = `contact-${c.name.toLowerCase()}`
    write(name, (wide) => draw.contact(c, i, wide, ASCII))
    return tile(name, c.href, `${c.name}: ${c.handle}`, draw.QUARTERS[i])
  }),
)
single('studio', T.LINKS.mintaka, `Mintaka, my studio. ${T.STUDIO_NOTE}`, (wide) => draw.studio(wide, ASCII))
single('footer', T.SITE, `© ${T.NAME.join(' ')}. ${T.CERTS.join(', ')}.`, draw.footer)

// ---- The same, as text -----------------------------------------------------------

const list = (items) => items.map((s) => `- ${s}`).join('\n')
const text = `
**${T.NAME.join(' ')}** · ${T.ROLES.join(' · ')} · Dushanbe, Tajikistan

${T.LEAD}

${T.ABOUT}

**Now**

${list(T.JOURNEY.filter((j) => j.date.endsWith('Present')).map((j) => `**${j.title}**, ${j.at}: ${j.note}`))}

**Numbers I stand behind**

${list(T.NUMBERS.map((c) => (c.label === 'Up to' ? `**Up to ${c.figure}** ${c.note}` : `**${c.figure}** ${c.note}${c.label === 'Smart City' ? ' (Smart City platform)' : ''}`)))}

**Projects**

${list([
  ...T.PROJECTS.map((p) => `[**${p.name}**](${T.repoUrl(p)}): ${plain(p.blurb)}${p.proof ? ` Figures: [${p.proof[0]}](${p.proof[1]}).` : ''}`),
  ...T.MORE.map((p) => `[**${p.name}**](${T.repoUrl(p)}): ${p.note}`),
])}

**Skills**

${list(T.SKILLS.map((s) => `**${s.name}**: ${s.list.join(', ')}`))}

**Education and certificates**: ${T.CERTS.join(' · ')}

**Contact**: [${T.EMAIL}](${T.LINKS.email}) · [Telegram](${T.LINKS.telegram}) · [Signal](${T.LINKS.signal}) · [LinkedIn](${T.LINKS.linkedin}) · [CV (PDF)](${T.CV})
`.trim()

const readme = `<!-- Generated by scripts/build.mjs from scripts/content.mjs. Edit those, not this file. -->

<div align="center">
${rows.join('\n')}
</div>

<br>

<details>
<summary><b>Read this page as text</b></summary>

<br>

${text}

</details>

<div align="center">
<br>
<img src="https://komarev.com/ghpvc/?username=BillSharifzade&color=1c1c1c&style=flat-square&label=profile+views" alt="Profile views">
</div>
`
writeFileSync(new URL('README.md', ROOT), readme)
console.log(`README.md: ${rows.length} rows, ${readme.length} bytes`)
