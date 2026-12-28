import { useState } from 'react'
import { useSeen } from './Guide'
import { CERTS, JOBS, LINKS, MORE, SKILLS, type Job } from './content'

const COLORS = ['#ffc21f', '#7fc4f5', '#ff8f5a', '#8fd694', '#c3b1f7', '#ffb3c7', '#8fdccf']
const KINDS = ['All', 'AI', 'Automation', 'DevOps'] as const

/** One stop on the route. The sign flips up when the train gets there. */
function Stop({ job, open }: { job: Job; open: boolean }) {
  const [ref, seen] = useSeen<HTMLLIElement>(true, '0px 0px -30% 0px')
  return (
    <li ref={ref} className={`stop ${seen ? 'in' : ''}`}>
      <p className="sign"><b>{job.place}</b><span>{job.date}</span></p>
      <div className="card">
        <h3>{job.role}</h3><p className="long">{job.length}</p>
        <p className="tags">{job.tags.map((t) => <span key={t}>{t}</span>)}</p>
        <details open={open}><summary>{job.ask ? 'What I do' : 'What I did there'}</summary><ul>{job.points.map((p) => <li key={p}>{p}</li>)}</ul></details>
        {job.ask && <p className="ask"><a className="btn small" href="#contact">{job.ask}</a></p>}
      </div>
    </li>
  )
}

export function Work() {
  const [kind, setKind] = useState<(typeof KINDS)[number]>('All')
  return (
    <section className="work" id="work">
      <div className="wrap route">
        <header><h2>The route so far</h2><p className="intro">Newest stop first. Ride along to see where I've worked.</p></header>
        <div className="line">
          <div className="rails" aria-hidden="true"><img src="/art/train-top.webp" alt="" width="240" height="644" loading="lazy" /></div>
          <ol className="stops">
            {JOBS.map((j, i) => <Stop key={j.role} job={j} open={i < 2} />)}
            <li className="stop in last">
              <p className="sign"><b>North Maharashtra University</b><span>Where it started</span></p>
              <div className="card degree"><strong>9.02<small>CGPA</small></strong><div><h3>Bachelor of Technology in Computer Engineering</h3><p>Software development, system design and engineering principles.</p></div></div>
            </li>
          </ol>
        </div>
      </div>

      <div className="cargo">
        <div className="wrap">
          <h2>What I bring with me</h2>
          <dl className="crates">{SKILLS.map(([g, list], i) => <div key={g} style={{ '--tone': COLORS[i] } as React.CSSProperties}><dt>{g}</dt><dd>{list.map((s) => <span key={s}>{s}</span>)}</dd></div>)}</dl>
          <h2 className="mid">Tickets I've collected</h2>
          <ul className="passes">{CERTS.map((c) => <li key={c.name}><span className="date">{c.date}</span><h3>{c.name}</h3><b>{c.by}</b><p>{c.text}</p></li>)}</ul>
        </div>
      </div>

      <div className="wrap toys">
        <div className="news-head"><h2>More things I've built</h2><div className="picks" role="group" aria-label="Kind of project">{KINDS.map((k) => <button key={k} aria-pressed={k === kind} onClick={() => setKind(k)}>{k}</button>)}</div></div>
        <ul className="shelf">{MORE.filter((m) => kind === 'All' || m.kind.includes(kind)).map((m) => (
          <li key={m.name}><div className="stand" style={{ background: m.color }}><img src={`/art/ic-${m.icon}.webp`} alt="" width="300" height="300" loading="lazy" />{m.note && <em>{m.note}</em>}</div><h3>{m.name}</h3><p>{m.text}</p><span>{m.tech.join(', ')}</span></li>
        ))}</ul>
        <div className="row"><a className="btn navy" href={LINKS.github} target="_blank" rel="noreferrer">See my GitHub</a><a className="btn plain" href="#contact">Ask about a project</a></div>
      </div>
    </section>
  )
}
