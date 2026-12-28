import { useState } from 'react'

/** Visitors know the real name first. Touching it rolls over to the two nicknames, each with its meaning. */
const NAMES = [['Sanket Chaudhari', ''], ['SanketOps', 'Sanket + DevOps'], ['scroops', 'my nickname online']]
export function Brand({ home }: { home(): void }) {
  const [n, setN] = useState(0)
  return (
    <a className="brand" href="#top" aria-label="Sanket Chaudhari, back to the top" onPointerEnter={(e) => { if (e.pointerType === 'mouse') setN(1) }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setN(0) }}
      onClick={(e) => { e.preventDefault(); setN((x) => (x + 1) % NAMES.length); home() }}>
      <span key={n} className="roll" aria-hidden="true">{[...NAMES[n][0]].map((c, i) => <i key={i} style={{ '--i': i } as React.CSSProperties}>{c === ' ' ? '\u00a0' : c}</i>)}</span>
      {NAMES[n][1] && <small key={`m${n}`} aria-hidden="true">{NAMES[n][1]}</small>}
    </a>
  )
}
