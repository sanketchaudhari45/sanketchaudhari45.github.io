import type { RefObject } from 'react'
import { LINKS } from './content'
import { calm, Person } from './Guide'

const STOPS = [
  { when: 'Now', role: 'Freelancer & Founder', place: '@scromind, AI and automation advisor', open: true },
  { when: '2026', role: 'Pre-Production Analyst, DevOps Operations', place: 'blkbox.ai, Apr 2026 to Aug 2026' },
  { when: '2024', role: 'DevOps Engineer', place: 'AIQOD, June 2024 to Feb 2025' },
  { when: '2016', role: 'YouTube creator', place: '10K+ subscribers, 1M+ views, 2016 to 2023' },
]
const BUILT = [
  { id: 'maplewick', name: 'Maplewick Station', what: 'Unity game, in development', art: 'st-house_1' },
  { id: 'lakshat', name: 'Lakshat', what: 'Family reminder app, live', art: 'lk-bird' },
  { id: 'youtube', name: 'YouTube Automation 2.0', what: 'Video pipeline, in use', art: 'p-clapper' },
  { id: 'mystic', name: 'Mystic Expedition', what: 'Word game, not released yet', art: 'p-compass' },
]
const TOOLS = [
  { kind: 'Ship', list: ['Kubernetes', 'Docker', 'Terraform', 'Jenkins', 'GitLab'] },
  { kind: 'Run', list: ['AWS', 'Linux', 'Prometheus', 'Grafana'] },
  { kind: 'Build', list: ['Python', 'Node.js', 'Claude Code', 'Antigravity', 'Codex'] },
]

/** The recruiter ticket from the menu, opened up: who, where, what and how to get in touch. */
export function Recruiter({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  const close = () => ref.current?.close()
  const look = (e: React.PointerEvent<HTMLElement>) => {
    if (calm || e.pointerType === 'touch') return
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--lx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3))
  }
  return (
    <dialog ref={ref} className="ticket" aria-labelledby="rv" onClick={(e) => { if (e.target === ref.current) close() }}>
      <button className="close" aria-label="Close" onClick={close}>×</button>
      <div className="rv-fold" tabIndex={-1}>
        <header className="vista" onPointerMove={look}>
          <div className="rv-view" aria-hidden="true"><i className="puff a" /><i className="puff b" /><i className="puff c" /><span className="hills" /><span className="loco" /></div>
          <Person pose="hello" />
          <div className="rv-who">
            <h2 id="rv">Sanket Chaudhari</h2>
            <p>DevOps engineer and AI-assisted developer in Pune, India. I run pipelines, containers and cloud, and ship products built with AI tools.</p>
          </div>
        </header>
        <div className="rv-inside">
          <section className="rv-depart">
            <h3>Work</h3>
            <ol>{STOPS.map((s, i) => <li key={s.role} style={{ '--i': i } as React.CSSProperties}><span className={s.open ? 'rv-when rv-now' : 'rv-when'}>{s.when}</span><div><b>{s.role}</b><small>{s.place}</small></div>{s.open && <em>Open to work</em>}</li>)}</ol>
          </section>
          <section className="rv-made">
            <h3>Built</h3>
            <ul>{BUILT.map((b) => <li key={b.id}><a className={`rv-card ${b.id}`} href={`#${b.id}`} onClick={close}><img src={`/art/${b.art}.webp`} alt="" /><span><b>{b.name}</b><small>{b.what}</small></span></a></li>)}</ul>
          </section>
          <section className="rv-kit">
            <h3>Tools</h3>
            <dl>{TOOLS.map((t) => <div key={t.kind}><dt>{t.kind}</dt>{t.list.map((x) => <dd key={x}>{x}</dd>)}</div>)}</dl>
          </section>
          <section className="rv-degree">
            <h3>Degree</h3>
            <div><strong>9.02<small>CGPA</small></strong><p><b>B.Tech in Computer Engineering</b>North Maharashtra University</p></div>
          </section>
        </div>
      </div>
      <footer className="rv-end"><p>Like what you see?</p><a className="btn" href={LINKS.offer} target="_blank" rel="noreferrer">Offer me a job</a><a className="btn plain" href={LINKS.mail}>Email me</a></footer>
    </dialog>
  )
}
