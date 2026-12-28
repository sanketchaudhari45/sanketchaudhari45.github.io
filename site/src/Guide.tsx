import { useEffect, useRef, useState, type ReactNode } from 'react'

/** The look for every scene: which hat the photo wears, the prop beside it and the badge colour. */
const LOOKS = {
  hello: ['plain', 'wave', '#ffc21f'], maple: ['station', 'wave', '#ff8a3d'], lakshat: ['plain', 'phone', '#2fc4b2'], studio: ['phones', 'clapper', '#ff5f8f'],
  mystic: ['explorer', 'compass', '#ffc21f'], cluster: ['helmet', 'spanner', '#4aa6ee'], read: ['plain', 'note', '#4aa6ee'], think: ['plain', 'ask', '#b59cff'],
  ok: ['plain', 'thumb', '#2fc48d'], cheer: ['plain', 'party', '#ff8a3d'], call: ['phones', 'wave', '#1c6dc4'], hire: ['plain', 'laptop', '#ff8a3d'], crew: ['helmet', 'spanner', '#ffc21f'], boss: ['station', 'thumb', '#ff8a3d'],
} as const
export type Pose = keyof typeof LOOKS
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

/** True while the element is on screen. With `once` it stays true. */
export function useSeen<T extends Element>(once = false, margin = '0px') {
  const ref = useRef<T>(null), [seen, setSeen] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { setSeen(e.isIntersecting); if (once && e.isIntersecting) o.disconnect() }, { rootMargin: margin })
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [once, margin])
  return [ref, seen] as const
}

/** Sanket's photo popping out of a badge, with a hat and a prop for the scene. Presses make the guide say the next line. */
export function Person({ pose, onPress }: { pose: Pose; onPress?: () => void }) {
  const [hat, prop, tone] = LOOKS[pose]
  const art = (
    <span className="body" style={{ '--tone': tone } as React.CSSProperties}>
      <span className="disc" />
      <img className="me" src={`/art/me-${hat}.webp`} alt={onPress ? '' : 'Sanket Chaudhari'} width={700} height={910} loading="lazy" />
      <img className={`prop p-${prop}`} key={prop} src={`/art/p-${prop}.webp`} alt="" width={320} height={320} loading="lazy" />
    </span>
  )
  return onPress ? <button className="person" onClick={onPress} aria-label="Sanket, your guide. Press to hear more.">{art}</button> : <span className="person">{art}</span>
}

/** A speech bubble shaped like a cloud. */
export function Cloud({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`cloud ${className}`}>
      <span className="puffs" aria-hidden="true">{Array.from({ length: 11 }, (_, i) => <i key={i} />)}</span>
      <div className="words">{children}</div>
    </div>
  )
}

/** The guide with a cloud. `lines` are the things it can say; the first one always introduces the project. */
export function Host({ pose, lines, now, children }: { pose: Pose; lines: string[]; now?: string; children?: ReactNode }) {
  const [ref, seen] = useSeen<HTMLDivElement>(true, '0px 0px -12% 0px'), [n, setN] = useState(0)
  const text = now ?? lines[n % lines.length]
  return (
    <div ref={ref} className={`host ${seen ? 'in' : ''}`}>
      <Person pose={pose} onPress={lines.length > 1 ? () => setN((x) => x + 1) : undefined} />
      <Cloud><p aria-live="polite" key={text}>{text}</p>{children}</Cloud>
    </div>
  )
}

/** Full-screen project scene. Writes --v (-1 below the screen, 0 centred, 1 above) for the parallax. */
export function Scene({ id, name, className = '', children, back }: { id: string; name: string; className?: string; back: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (calm) return
    const el = ref.current!
    let frame = 0
    const write = () => { frame = 0; const r = el.getBoundingClientRect(); el.style.setProperty('--v', Math.max(-1, Math.min(1, -(r.top + r.height / 2 - innerHeight / 2) / innerHeight)).toFixed(4)) }
    const ask = () => { frame ||= requestAnimationFrame(write) }
    const o = new IntersectionObserver(([e]) => { removeEventListener('scroll', ask); if (e.isIntersecting) { addEventListener('scroll', ask, { passive: true }); ask() } }, { rootMargin: '10%' })
    o.observe(el)
    return () => { o.disconnect(); removeEventListener('scroll', ask); cancelAnimationFrame(frame) }
  }, [])
  return <section ref={ref} id={id} className={`scene ${className}`} aria-label={name}><div className="backdrop" aria-hidden="true">{back}</div>{children}</section>
}
