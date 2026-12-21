import { mkdir, writeFile, rename } from 'node:fs/promises'
import config from './config.json' with { type: 'json' }

const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log('No GITHUB_TOKEN. Skipping GitHub fetch. The renderer can use cached or sample data.')
  process.exit(0)
}

const login = config.username
if (!login) throw new Error('Set username in profile/config.json before fetching GitHub data.')

async function graphql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST', signal: AbortSignal.timeout(45000),
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-cards' },
    body: JSON.stringify({ query, variables })
  })
  if (!res.ok) throw new Error(`GitHub GraphQL HTTP ${res.status}`)
  const { data, errors } = await res.json()
  if (errors?.length) throw new Error(errors.map(e => e.message).join('\n'))
  return data
}

const query = `query Profile($login: String!, $cursor: String, $first: Boolean!) {
  user(login: $login) {
    followers @include(if: $first) { totalCount }
    contributionsCollection @include(if: $first) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
    repositories(first: 50, after: $cursor, privacy: PUBLIC, ownerAffiliations: [OWNER]) {
      totalCount pageInfo { hasNextPage endCursor }
      nodes {
        id stargazerCount isFork
        languages(first: 100) {
          edges { size node { name } }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  }
}`
const nextLanguages = `query Languages($id: ID!, $cursor: String!) {
  node(id: $id) { ... on Repository {
    languages(first: 100, after: $cursor) {
      edges { size node { name } }
      pageInfo { hasNextPage endCursor }
    }
  } }
}`

const output = { login, stars: 0, languages: Object.create(null) }
let cursor = null
do {
  const { user } = await graphql(query, { login, cursor, first: cursor === null })
  if (!user) throw new Error(`GitHub user ${login} not found`)
  if (!cursor) {
    const c = user.contributionsCollection
    Object.assign(output, {
      followers: user.followers.totalCount, repos: user.repositories.totalCount,
      commits: c.totalCommitContributions, prs: c.totalPullRequestContributions,
      issues: c.totalIssueContributions, total: c.contributionCalendar.totalContributions,
      days: c.contributionCalendar.weeks.flatMap(w => w.contributionDays)
    })
  }
  for (const repo of user.repositories.nodes) {
    output.stars += repo.stargazerCount
    if (repo.isFork) continue
    let page = repo.languages
    while (page) {
      for (const { node: { name }, size } of page.edges)
        output.languages[name] = (output.languages[name] ?? 0) + size
      if (!page.pageInfo.hasNextPage) break
      const { node } = await graphql(nextLanguages, { id: repo.id, cursor: page.pageInfo.endCursor })
      page = node.languages
    }
  }
  const info = user.repositories.pageInfo
  cursor = info.hasNextPage ? info.endCursor : null
} while (cursor)

await mkdir(new URL('./data/', import.meta.url), { recursive: true })
const file = new URL('./data/github.json', import.meta.url)
const temp = new URL('./data/github.tmp', import.meta.url)
await writeFile(temp, JSON.stringify(output, null, 2) + '\n')
await rename(temp, file)
console.log(`Fetched ${output.days.length} days and ${output.repos} public repos for ${login}.`)
