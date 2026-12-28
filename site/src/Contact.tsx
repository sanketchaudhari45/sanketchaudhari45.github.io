import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Ask } from './ask'
import { Cloud, Person, useSeen, type Pose } from './Guide'
import { CALLS, LINKS, MAIL_ADDRESS, PHONE } from './content'

const SUBJECTS = ['I want to offer a job', 'AI-Assisted Developer role', 'DevOps Engineer role', 'Automation project', 'AI consultation', 'Premium services', 'General question']
const isMail = (s: string) => /^\S+@\S+\.\S+$/.test(s)
type Field = 'name' | 'email' | 'subject' | 'message' | null

/** What the character does for every state of the form. */
function mood(v: { name: string; email: string; message: string }, on: Field, end: 'sent' | 'missing' | null): { pose: Pose; say: string } {
  const first = v.name.trim().split(/\s+/)[0]?.slice(0, 18), size = v.message.trim().length, ready = !!first && isMail(v.email) && size > 0
  if (end === 'sent') return { pose: 'cheer', say: `Thank you${first ? `, ${first}` : ''}! Press send in WhatsApp and I'll reply soon.` }
  if (end === 'missing') return { pose: 'think', say: 'Almost! Something is still missing.' }
  if (on === 'name') return first ? { pose: 'ok', say: `Nice to meet you, ${first}!` } : { pose: 'hello', say: 'Hi! What should I call you?' }
  if (on === 'email') return isMail(v.email) ? { pose: 'ok', say: 'Got it. I\'ll reply there.' } : { pose: 'think', say: 'Where can I write back to you?' }
  if (on === 'subject') return { pose: 'think', say: 'What is it about?' }
  if (on === 'message') return size > 80 ? { pose: 'cheer', say: 'I like where this is going!' } : size > 0 ? { pose: 'read', say: 'I\'m taking notes. Go on.' } : { pose: 'read', say: 'Tell me what you\'re building.' }
  return ready ? { pose: 'cheer', say: 'All set. Send it!' } : { pose: 'hello', say: 'Hi! Write to me here. I read every message myself.' }
}

function Letter() {
  const [v, setV] = useState({ name: '', email: '', subject: SUBJECTS[0], message: '' }), [on, setOn] = useState<Field>(null), [end, setEnd] = useState<'sent' | 'missing' | null>(null)
  const nod = useRef<HTMLDivElement>(null), [ref, seen] = useSeen<HTMLDivElement>(true, '0px 0px -10% 0px')
  useEffect(() => {
    const fill = (e: Event) => { const d = (e as CustomEvent<Ask>).detail; setEnd(null); setV((x) => ({ ...x, subject: SUBJECTS.includes(d.subject) ? d.subject : x.subject, message: d.message })) }
    addEventListener('ask', fill)
    return () => removeEventListener('ask', fill)
  }, [])
  const set = (k: 'name' | 'email' | 'subject' | 'message') => ({
    name: k, value: v[k], onFocus: () => setOn(k), onBlur: () => setOn(null),
    onChange: (e: { target: { value: string } }) => {
      setV({ ...v, [k]: e.target.value }); setEnd(null)
      // every key makes the character bounce a little
      nod.current?.getAnimations().forEach((a) => a.cancel())
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) nod.current?.animate([{ transform: 'none' }, { transform: 'translateY(-7px) rotate(-1.2deg)' }, { transform: 'none' }], { duration: 170 })
    },
  })
  const send = (e: FormEvent) => {
    e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur()
    open(`https://wa.me/${PHONE}?text=${encodeURIComponent(`Hi Sanket, I'm ${v.name.trim()} (${v.email.trim()}).\nSubject: ${v.subject}\n\n${v.message.trim()}`)}`, '_blank', 'noopener'); setEnd('sent')
  }
  const m = mood(v, on, end)
  return (
    <div ref={ref} className={`letter host ${seen ? 'in' : ''}`}>
      <div className="behind"><div ref={nod}><div className={`pose ${m.pose === 'cheer' ? 'hop' : ''}`} key={m.pose}><Person pose={m.pose} /></div></div><Cloud><p aria-live="polite" key={m.say}>{m.say}</p></Cloud></div>
      <form onSubmit={send} onInvalid={() => setEnd('missing')}>
        <label>Your name<input required autoComplete="name" {...set('name')} /></label>
        <label>Your email<input type="email" required autoComplete="email" {...set('email')} /></label>
        <label className="full">Subject<select {...set('subject')}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="full">Message<textarea required rows={4} {...set('message')} /></label>
        <button className="btn full">Continue in WhatsApp</button>
      </form>
    </div>
  )
}

function Calls() {
  const [pick, setPick] = useState(-1), [ref, seen] = useSeen<HTMLDivElement>(true, '0px 0px -15% 0px')
  return (
    <div ref={ref} className={`booth host ${seen ? 'in' : ''}`}>
      <div className="behind"><div className="ringing" key={pick}><Person pose="call" /></div></div>
      <div className="lines">
        <h2>Book a 30-minute call</h2>
        <Cloud><p aria-live="polite" key={pick}>{pick < 0 ? 'Hello, Sanket here! I recently gave a guest webinar on AWS and DevOps in Pune. What can I help you with?' : CALLS[pick].say}</p></Cloud>
        <ul className="calls" onPointerLeave={() => setPick(-1)}>{CALLS.map((c, i) => <li key={c.link}><a href={c.link} target="_blank" rel="noreferrer" onPointerEnter={() => setPick(i)} onFocus={() => setPick(i)}><b>{c.name}{c.note && <em>{c.note}</em>}</b><span>{c.text}</span><i aria-hidden="true">Book</i></a></li>)}</ul>
      </div>
    </div>
  )
}

export function Contact() {
  return (
    <section className="end" id="contact">
      <div className="wrap">
        <div className="talk">
          <div>
            <h2>Hiring? Let's talk.</h2>
            <p>I'm in Pune, India, and open to AI-assisted development and DevOps roles. The first call is free and takes 15 minutes.</p>
            <div className="row"><a className="btn" href={LINKS.offer} target="_blank" rel="noreferrer">Offer me a job</a><a className="btn plain" href={LINKS.mail}>Email me</a></div>
            <ul className="reach">
              <li><a href={LINKS.mail}>{MAIL_ADDRESS}</a></li><li><a href={`tel:+${PHONE}`}>+91 7620232851</a></li>
              <li><a href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li><li><a href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a></li><li><a href={LINKS.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a></li>
            </ul>
          </div>
          <Letter />
        </div>
        <Calls />
        <footer>© {new Date().getFullYear()} Sanket Chaudhari. I vibe-coded this whole world: my ideas, AI speed, Blender and Three.js.</footer>
      </div>
    </section>
  )
}
