import { useEffect, useState } from 'react'
import { useSeen } from './Guide'

/* ---------- live cloud status and news */
type State = 'up' | 'slow' | 'down'
type Report = { state: State; text: string; ms: number } | 'loading' | 'failed'
const PROVIDERS: { name: string; page: string; api: string }[] = [
  { name: 'GitHub', page: 'https://www.githubstatus.com', api: 'https://www.githubstatus.com/api/v2/status.json' },
  { name: 'Google Cloud', page: 'https://status.cloud.google.com', api: 'https://status.cloud.google.com/incidents.json' },
  { name: 'Cloudflare', page: 'https://www.cloudflarestatus.com', api: 'https://www.cloudflarestatus.com/api/v2/status.json' },
  { name: 'Docker', page: 'https://www.dockerstatus.com', api: 'https://www.dockerstatus.com/api/v2/status.json' },
  { name: 'HashiCorp', page: 'https://status.hashicorp.com', api: 'https://status.hashicorp.com/api/v2/status.json' },
  { name: 'npm', page: 'https://status.npmjs.org', api: 'https://status.npmjs.org/api/v2/status.json' },
]
async function report(api: string): Promise<Report> {
  const t0 = performance.now()
  try {
    const r = await fetch(api, { signal: AbortSignal.timeout(12000) })
    const ms = Math.round(performance.now() - t0)
    if (!r.ok) return 'failed'
    const j = await r.json()
    if (Array.isArray(j)) { // Google lists incidents; an open one has no end time
      const open = j.filter((x: { end?: string }) => !x.end) as { severity?: string }[]
      return open.length ? { state: open.some((x) => x.severity === 'high') ? 'down' : 'slow', text: `${open.length} open ${open.length === 1 ? 'incident' : 'incidents'}`, ms } : { state: 'up', text: 'No open incidents', ms }
    }
    const s = j.status as { indicator?: string; description?: string } | undefined
    if (!s?.indicator || !s.description) return 'failed'
    return { state: s.indicator === 'none' ? 'up' : s.indicator === 'minor' || s.indicator === 'maintenance' ? 'slow' : 'down', text: s.description, ms }
  } catch { return 'failed' }
}
type News = { updated: string; items: { source: string; title: string; link: string; date: string }[] }
const day = (s: string) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

const PLAIN = { up: 'Working normally', slow: 'Small problem', down: 'Big problem' }

export function CloudNews() {
  const [ref, seen] = useSeen<HTMLElement>(true, '300px'), [got, setGot] = useState<Record<string, Report>>({}), [news, setNews] = useState<News | 'failed'>(), [at, setAt] = useState(''), [from, setFrom] = useState('All')
  const look = () => {
    setGot({}); setAt(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }))
    for (const p of PROVIDERS) void report(p.api).then((r) => setGot((g) => ({ ...g, [p.name]: r })))
  }
  useEffect(() => {
    if (!seen) return
    look()
    fetch('/news.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() }).then(setNews).catch(() => setNews('failed'))
  }, [seen])
  const items = news && news !== 'failed' ? news.items : [], sources = ['All', ...new Set(items.map((x) => x.source))]
  const known = Object.values(got).filter((r) => typeof r === 'object'), fine = known.filter((r) => r.state === 'up').length, all = Object.keys(got).length === PROVIDERS.length
  return (
    <section className="news" id="cloud" ref={ref}>
      <div className="wrap">
        <div className="health">
          <div>
            <h2>Are the big platforms up right now?</h2>
            <p className="intro">A DevOps engineer checks this first when something breaks. This panel reads each company's own status page, live.</p>
            <p className="score" role="status">{all && known.length ? <><b>{fine}<small> of {known.length}</small></b><span>{fine === known.length ? 'services are healthy' : 'services are healthy. The amber or red lights need attention.'}</span></> : <><b className="dots">...</b><span>Asking all six services</span></>}</p>
            <button className="btn small" onClick={look} disabled={!all}>Check again</button>{at && <span className="when-at">Checked at {at}</span>}
            <p className="aside">AWS and Azure don't let other sites read their status. Open <a href="https://health.aws.amazon.com/health/status" target="_blank" rel="noreferrer">AWS status</a> or <a href="https://azure.status.microsoft/en-us/status" target="_blank" rel="noreferrer">Azure status</a>.</p>
          </div>
          <ul className="rack" aria-label="Service status">{PROVIDERS.map((p, i) => {
            const r = got[p.name] ?? 'loading', ok = typeof r === 'object', state = ok ? r.state : r === 'loading' ? 'wait' : 'off'
            return <li key={p.name} className={`is-${state}`} style={{ '--i': i } as React.CSSProperties}><a href={p.page} target="_blank" rel="noreferrer">
              <i className="lamp" /><b>{p.name}</b>
              <span className="note">{ok ? <>{PLAIN[r.state]}{r.state !== 'up' && <small>{r.text}</small>}</> : r === 'loading' ? 'Checking' : 'No answer. Open the page.'}</span>
              <span className="reply">{ok ? `${r.ms} ms` : ''}</span><span className="blink" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} />)}</span>
            </a></li>
          })}</ul>
        </div>

        <div className="news-head"><h2>News from the cloud teams</h2>{sources.length > 2 && <div className="picks" role="group" aria-label="Source">{sources.map((s) => <button key={s} aria-pressed={from === s} onClick={() => setFrom(s)}>{s}</button>)}</div>}</div>
        {news === 'failed' ? <p>The news could not load. Please try again later.</p> : <ul className="posts">{items.filter((x) => from === 'All' || x.source === from).map((x) => <li key={x.link}><a href={x.link} target="_blank" rel="noreferrer"><span>{x.source}, {day(x.date)}</span><b>{x.title}</b></a></li>)}</ul>}
        {news && news !== 'failed' && <p className="aside">Only official blogs. Last updated {day(news.updated)}.</p>}
      </div>
    </section>
  )
}
