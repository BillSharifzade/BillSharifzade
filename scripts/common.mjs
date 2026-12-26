// What the scripts that draw the README's pictures share: GitHub's API, the
// marks and their colours. Zero dependencies, Node 20+.
//
// All lettering is JetBrains Mono (SIL OFL 1.1), kept as outlines so that no
// picture depends on a font: the name and the marks in glyphs.json, small text
// in letters.json.

import { readFileSync } from 'node:fs'

export const LOGIN = process.env.GH_LOGIN || 'BillSharifzade'
const TOKEN = process.env.GITHUB_TOKEN
if (!TOKEN) throw new Error('GITHUB_TOKEN is not set')

const load = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
export const GLYPHS = load('./glyphs.json')
export const LETTERS = load('./letters.json')

// From nothing to the most, lightest mark first.
export const MARKS = ['·', '=', 'x', '0', '8', '@']
export const THEMES = {
  dark: { name: '#f4f4f4', quiet: '#8f949b', days: ['#3a3f46', '#6e737a', '#8f949b', '#b3b7bc', '#d9dbde', '#ffffff'] },
  light: { name: '#0b0b0c', quiet: '#5a5e63', days: ['#c9ced4', '#a0a5ab', '#7d8288', '#5a5e63', '#36393d', '#000000'] },
}

export const r = (n) => Math.round(n * 100) / 100

/** Runs a query, again if GitHub itself failed. */
export async function github(query, variables = {}) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme' },
      body: JSON.stringify({ query, variables: { login: LOGIN, ...variables } }),
    })
    if (res.status >= 500 && attempt < 4) {
      await new Promise((done) => setTimeout(done, attempt * 5000))
      continue
    }
    const json = await res.json()
    if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json))
    return json.data
  }
}
