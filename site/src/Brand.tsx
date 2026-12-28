import { useEffect, useState } from 'react'

/** A train nameplate. Visitors see the real name first; touching it flips the plate to each nickname, with a hanging sign that explains it. */
const NAMES = [['Sanket Chaudhari', ''], ['SanketOps', 'Sanket + DevOps'], ['scroops', 'my online nickname']]
export function Brand({ home }: { home(): void }) {
  const [n, setN] = useState(0), [over, setOver] = useState(false)
  // On a phone nothing "leaves" the plate, so it turns back to the real name by itself.
  useEffect(() => {
    if (!n || over) return
    const t = setTimeout(() => setN(0), 4500)
    return () => clearTimeout(t)
  }, [n, over])
  const mouse = (inside: boolean) => (e: React.PointerEvent) => { if (e.pointerType === 'mouse') { setOver(inside); setN(inside ? 1 : 0) } }
  return (
    <a className="brand" href="#top" aria-label="Sanket Chaudhari, back to the top" onPointerEnter={mouse(true)} onPointerLeave={mouse(false)}
      onClick={(e) => { e.preventDefault(); setN((x) => (x + 1) % NAMES.length); home() }}>
      <span key={n} className={`plate plate-${n}`} aria-hidden="true"><span>{NAMES[n][0]}</span></span>
      {NAMES[n][1] && <small key={`m${n}`} aria-hidden="true">{NAMES[n][1]}</small>}
    </a>
  )
}
