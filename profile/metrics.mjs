import { readFile } from 'node:fs/promises'

export async function metrics(login) {
  try {
    const data = JSON.parse(await readFile(new URL('./data/github.json', import.meta.url), 'utf8'))
    if (data.login.toLowerCase() === login.toLowerCase()) return data
    console.warn('Cached data belongs to a different account.')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  console.log('Using clearly labelled sample metrics.')
  return sample()
}

// A deterministic fixture keeps offline renders identical on every run.
function sample() {
  let seed = 111
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const days = Array.from({ length: 365 }, (_, i) => {
    const date = new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10)
    const active = i >= 356 || (i >= 222 && i <= 243) ||
      (i !== 355 && random() < 0.56 + Math.sin(i / 12) * 0.16)
    const contributionCount = active ? 1 + Math.floor(random() ** 2 * 12) : 0
    return { date, contributionCount }
  })
  return { sample: true, days, total: days.reduce((s, d) => s + d.contributionCount, 0),
    commits: 646, prs: 86, issues: 34, stars: 17, repos: 12,
    languages: { Java: 48, TypeScript: 25, JavaScript: 13, HTML: 9, CSS: 5 } }
}

export function streaks(days) {
  let longest = [], current = []
  for (const day of days) {
    if (!day.contributionCount) current = []
    else {
      if (current.length && Date.parse(day.date) - Date.parse(current.at(-1)) !== 86400000) current = []
      current.push(day.date)
      if (current.length > longest.length) longest = current.slice()
    }
  }
  return { longest, current }
}

// Distribute rounding remainders so 100 tiles always represent 100%.
export function proportions(bytes) {
  const entries = Object.entries(bytes).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
  const sum = list => list.reduce((s, [, n]) => s + n, 0)
  const total = sum(entries)
  if (entries.length > 5) entries.push(['Other', sum(entries.splice(4))])
  const shares = entries.map(([name, n]) => {
    const exact = n / total * 100
    return { name, percent: Math.floor(exact), rest: exact % 1 }
  })
  const left = 100 - shares.reduce((s, d) => s + d.percent, 0)
  for (const d of [...shares].sort((a, b) => b.rest - a.rest).slice(0, left)) d.percent++
  return shares.filter(d => d.percent)
}
