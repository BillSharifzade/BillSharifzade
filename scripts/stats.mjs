#!/usr/bin/env node
// Draws the activity tile (assets/activity.svg and activity-m.svg) from the GitHub GraphQL API.
// Zero dependencies. Node 20+. Needs GITHUB_TOKEN (the default Actions token is enough).

import { writeFile, mkdir } from 'node:fs/promises'
import { activity } from './tiles.mjs'

const LOGIN = process.env.GH_LOGIN || 'BillSharifzade'
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
if (!TOKEN) {
  console.error('GITHUB_TOKEN is not set')
  process.exit(1)
}

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': `${LOGIN}-profile-stats`,
    },
    body: JSON.stringify({ query, variables }),
  })
  const json = await res.json()
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json, null, 2))
  return json.data
}

const PROFILE = `
query($login: String!, $after: String) {
  user(login: $login) {
    createdAt
    followers { totalCount }
    repositories(first: 100, after: $after, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name } }
        }
      }
    }
  }
}`

const CONTRIBUTIONS = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`

async function fetchProfile() {
  let after = null
  let createdAt, followers, totalRepos
  const repos = []
  do {
    const { user } = await gql(PROFILE, { login: LOGIN, after })
    createdAt = user.createdAt
    followers = user.followers.totalCount
    totalRepos = user.repositories.totalCount
    repos.push(...user.repositories.nodes)
    after = user.repositories.pageInfo.hasNextPage ? user.repositories.pageInfo.endCursor : null
  } while (after)
  return { createdAt, followers, totalRepos, repos }
}

// contributionsCollection accepts at most one year per call; walk from account creation to now.
async function fetchContributions(createdAt) {
  const now = new Date()
  const days = new Map()
  let commits = 0
  let total = 0
  let from = new Date(createdAt)
  while (from < now) {
    const to = new Date(Math.min(from.getTime() + 364 * 86400e3, now.getTime()))
    const { user } = await gql(CONTRIBUTIONS, { login: LOGIN, from: from.toISOString(), to: to.toISOString() })
    const c = user.contributionsCollection
    commits += c.totalCommitContributions
    total += c.contributionCalendar.totalContributions
    for (const w of c.contributionCalendar.weeks)
      for (const d of w.contributionDays) days.set(d.date, d.contributionCount)
    from = new Date(to.getTime() + 86400e3)
  }
  const lastYearFrom = new Date(now.getTime() - 365 * 86400e3)
  const { user } = await gql(CONTRIBUTIONS, { login: LOGIN, from: lastYearFrom.toISOString(), to: now.toISOString() })
  return {
    days,
    commitsAllTime: commits,
    totalAllTime: total,
    lastYear: user.contributionsCollection.contributionCalendar.totalContributions,
    weeks: user.contributionsCollection.contributionCalendar.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, n: d.contributionCount }))),
    commitsLastYear: user.contributionsCollection.totalCommitContributions,
  }
}

function streaks(days) {
  const sorted = [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1))
  let longest = 0
  let run = 0
  for (const [, n] of sorted) {
    run = n > 0 ? run + 1 : 0
    if (run > longest) longest = run
  }
  // Current streak: today counts if it has activity, otherwise start from yesterday.
  let i = sorted.length - 1
  if (i >= 0 && sorted[i][1] === 0) i--
  let current = 0
  while (i >= 0 && sorted[i][1] > 0) {
    current++
    i--
  }
  return { current, longest }
}

function languages(repos, limit = 6) {
  const bytes = new Map()
  for (const r of repos)
    for (const e of r.languages.edges) {
      bytes.set(e.node.name, (bytes.get(e.node.name) ?? 0) + e.size)
    }
  const all = [...bytes.entries()].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size)
  const sum = all.reduce((s, l) => s + l.size, 0) || 1
  const top = all.slice(0, limit)
  const rest = all.slice(limit).reduce((s, l) => s + l.size, 0)
  const out = top.map((l) => ({ ...l, share: l.size / sum }))
  if (rest > 0) out.push({ name: 'Other', size: rest, share: rest / sum })
  return out
}

const monthYear = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

const profile = await fetchProfile()
const contrib = await fetchContributions(profile.createdAt)
const { current, longest } = streaks(contrib.days)
const data = {
  ...contrib,
  current,
  longest,
  followers: profile.followers,
  totalRepos: profile.totalRepos,
  stars: profile.repos.reduce((s, r) => s + r.stargazerCount, 0),
  langs: languages(profile.repos),
  since: monthYear(profile.createdAt),
  refreshed: new Date().toISOString().slice(0, 10),
}

await mkdir('assets', { recursive: true })
await writeFile('assets/activity.svg', activity(data, true))
await writeFile('assets/activity-m.svg', activity(data, false))

console.log(
  JSON.stringify(
    {
      lastYear: data.lastYear,
      commitsAllTime: data.commitsAllTime,
      totalAllTime: data.totalAllTime,
      current,
      longest,
      repos: data.totalRepos,
      stars: data.stars,
      followers: data.followers,
      langs: data.langs.map((l) => `${l.name} ${(l.share * 100).toFixed(1)}%`),
    },
    null,
    2,
  ),
)
