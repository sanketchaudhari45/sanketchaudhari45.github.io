export type Post = { source: string; title: string; link: string; date: string }

/** What a post is about, most useful to a DevOps engineer first. The number is how much it counts. */
const TOPICS: [string, RegExp, number][] = [
  ['Security', /secret|securit|\bcve|fips|seccomp|ciso|vulnerab|sovereign/i, 3],
  ['Kubernetes', /kubernetes|\beks\b|\bgke\b|\baks\b|\bpods?\b|helm/i, 4],
  ['Containers', /docker|container|\becs\b|\boci\b/i, 3],
  ['Automation', /terraform|pipeline|ci\/cd|github actions|deploy/i, 4],
  ['AI', /\bai\b|agent|copilot|model/i, 2],
  ['Databases', /\brds\b|sql|database|aurora/i, 1],
]
export const topic = (title: string) => TOPICS.find(([, find]) => find.test(title))?.[0] ?? 'Cloud'
const worth = (p: Post, now: number) => (TOPICS.find(([, find]) => find.test(p.title))?.[2] ?? 0) - Math.max(0, now - +new Date(p.date)) / 864e5 / 5

/** Groups of three posts, best first. A group never repeats a company while another one still has something to say. */
export function picks(posts: Post[], groups = 3): Post[][] {
  const now = Math.max(...posts.map((p) => +new Date(p.date)), 0), left = [...posts].sort((a, b) => worth(b, now) - worth(a, now)), out: Post[][] = []
  while (out.length < groups && left.length >= 3) {
    const g: Post[] = []
    while (g.length < 3) { const i = left.findIndex((p) => !g.some((x) => x.source === p.source)); g.push(...left.splice(Math.max(0, i), 1)) }
    out.push(g)
  }
  return out.length || !left.length ? out : [left]
}
