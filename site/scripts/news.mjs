// Collects fresh posts from official cloud feeds into public/news.json. No key needed. Run: npm run news
import { writeFile } from 'node:fs/promises'

const FEEDS = [
  ['AWS', 'https://aws.amazon.com/about-aws/whats-new/recent/feed/', 3],
  ['Kubernetes', 'https://kubernetes.io/feed.xml', 2],
  ['Google Cloud', 'https://cloudblog.withgoogle.com/rss/', 2],
  ['Azure', 'https://azure.microsoft.com/en-us/blog/feed/', 2],
  ['GitHub', 'https://github.blog/changelog/feed/', 2],
  ['HashiCorp', 'https://www.hashicorp.com/blog/feed.xml', 1],
  ['Docker', 'https://www.docker.com/blog/feed/', 1],
]
const names = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '-', mdash: ', ' }
const text = (s = '') => {
  let t = s.replace(/<!\[CDATA\[|\]\]>/g, '')
  for (let i = 0; i < 2; i++) t = t.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&([a-z]+);/gi, (m, n) => names[n] ?? m)
  return t.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}
const day = (s) => { const d = new Date(s.replace(/(\.\d{3})\d+/, '$1')); return Number.isNaN(+d) ? '' : d.toISOString() }
const tag = (x, n) => x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`))?.[1]

const results = await Promise.all(FEEDS.map(async ([source, url, keep]) => {
  try {
    const get = () => fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; news-reader)', Accept: 'application/rss+xml, application/xml, text/xml, */*' } })
    const r = await get().catch(get)
    if (!r.ok) throw new Error(`status ${r.status}`)
    const items = (await r.text()).match(/<(item|entry)[\s>][\s\S]*?<\/\1>/g) ?? []
    return items.map((x) => ({
      source, title: text(tag(x, 'title')), link: text(tag(x, 'link')) || x.match(/<link[^>]*href="([^"]+)"/)?.[1] || '',
      date: day(text(tag(x, 'pubDate') ?? tag(x, 'published') ?? tag(x, 'updated') ?? tag(x, 'dc:date'))),
    })).filter((x) => x.title && x.date && /^https:\/\//.test(x.link)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, keep)
  } catch (e) { console.warn(`${source}: ${e.message}`); return [] }
}))
const items = results.flat().sort((a, b) => b.date.localeCompare(a.date))
if (items.length < 5) { console.error('Too few posts, keeping the old file.'); process.exit(1) }
await writeFile(new URL('../public/news.json', import.meta.url), JSON.stringify({ updated: new Date().toISOString(), items }, null, 1))
console.log(items.map((x) => `${x.date.slice(0, 10)} ${x.source}: ${x.title.slice(0, 90)}`).join('\n'))
