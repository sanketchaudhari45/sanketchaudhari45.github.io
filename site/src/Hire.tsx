import { useState } from 'react'
import { ask } from './ask'
import { Cloud, Person, useSeen, type Pose } from './Guide'
import { LINKS, SEATS } from './content'

/** The hiring desk: pick a seat, pick a problem, get an answer with proof. */
export function Hire() {
  const [seat, setSeat] = useState(0), [need, setNeed] = useState(-1), [ref, seen] = useSeen<HTMLDivElement>(true, '0px 0px -15% 0px')
  const s = SEATS[seat], n = s.needs[need]
  return (
    <section className="hire" id="hire">
      <div className="wrap">
        <header><h2>Put me on your team</h2><p className="intro">I'm open to two roles. Pick one, then tell me what you need done.</p></header>
        <div ref={ref} className={`desk host ${seen ? 'in' : ''}`} style={{ '--tone': s.color } as React.CSSProperties}>
          <div className="seat">
            <div className="roles" role="group" aria-label="Role">{SEATS.map((x, i) => <button key={x.role} aria-pressed={i === seat} onClick={() => { setSeat(i); setNeed(-1) }}>{x.role}</button>)}</div>
            <div className="behind" key={s.pose}><Person pose={s.pose as Pose} /></div>
            <div className="top" aria-hidden="true"><b>{s.role}</b><span>Available now</span></div>
          </div>
          <div className="talk-to">
            <Cloud><p aria-live="polite" key={`${seat}${need}`}>{n ? n.answer : s.pitch}</p><div className="acts">{n && <a className="btn small plain" href={n.to}>{n.proof}</a>}<a className="btn small" href="#contact" onClick={() => ask(`${s.role} role`, n ? `We're looking for a ${s.role}. We need help with this: ${n.ask.toLowerCase()}. ` : `We're looking for a ${s.role}. `)}>Message me about this</a></div></Cloud>
            <h3>What do you need done?</h3>
            <div className="needs" role="group" aria-label="What you need">{s.needs.map((x, i) => <button key={x.ask} aria-pressed={i === need} onClick={() => setNeed(i === need ? -1 : i)}>{x.ask}</button>)}</div>
            <h3>My tools for this seat</h3>
            <p className="tags">{s.tools.map((t) => <span key={t}>{t}</span>)}</p>
            <a className="btn navy" href={LINKS.offer} target="_blank" rel="noreferrer">Offer me a job</a>
          </div>
        </div>
      </div>
    </section>
  )
}
