import { useRef, useState } from 'react'
import { Host, Scene } from './Guide'
import levels from './mystic.json'
import { check, extend, letter, size, tap, type Level } from './words'

const LEVELS = levels as unknown as Level[]
const WORLDS = ['forest', 'oasis', 'coast']
/** What each hidden word means, so nobody has to guess blindly. */
const CLUES: Record<string, string> = {
  WIND: 'Moving air', WOOD: 'What trees are made of', DEW: 'Water on morning grass', OAK: 'The tree with acorns',
  DROP: 'A tiny bit of water', POOL: 'A place to swim', MIST: 'Thin fog',
  SHIP: 'It sails the sea', TIDE: 'The sea going in and out', SAND: 'What a beach is made of', GOLD: 'Pirate treasure', OCEAN: 'Bigger than a sea',
}
const DIRS: Record<string, string> = { '0,1': 'right', '0,-1': 'left', '1,0': 'down', '-1,0': 'up', '1,1': 'down to the right', '1,-1': 'down to the left', '-1,1': 'up to the right', '-1,-1': 'up to the left' }

export function Mystic() {
  const [n, setN] = useState(0), [path, setPath] = useState<number[]>([]), [found, setFound] = useState<string[]>([]), [say, setSay] = useState<string>(), [focus, setFocus] = useState(0), [shown, setShown] = useState<string>()
  const l = LEVELS[n], s = size(l), grid = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; y: number; before: number[] } | null>(null), live = useRef<number[]>([])
  const left = l.words.filter((w) => !found.includes(w)), won = !left.length
  const put = (p: number[]) => { live.current = p; setPath(p) }

  const open = (i: number) => { setN(i); setFound([]); put([]); setShown(undefined); setFocus(0); setSay(undefined) }
  const add = (word: string) => {
    const all = [...found, word]
    setFound(all); setShown(undefined); put([])
    setSay(l.words.every((w) => all.includes(w)) ? `${l.title} is clear! The full game has 76 levels like this.` : `${word}! ${l.words.filter((w) => !all.includes(w)).length} to go.`)
  }
  /** Checks a finished swipe. While tapping letter by letter, only a full hit counts. */
  const finish = (p: number[], quiet = false) => {
    const r = check(l, p, found)
    if (r.kind === 'word') return add(r.word)
    if (quiet) return
    put([])
    if (r.kind === 'bonus') { if (!found.includes(r.word)) setFound([...found, r.word]); setSay(`${r.word} is a bonus word. Sharp eyes!`) }
    else if (r.kind === 'again') setSay(`You already have ${r.word}.`)
    else if (p.length > 2) setSay(`${r.word} isn't hidden here. Press any clue and I'll show you the word.`)
  }
  /** Draws a hidden word on the letters and says how to swipe it. */
  const show = (w: string) => {
    const [a, b] = l.paths[w], straight = l.paths[w].every((c, i, p) => i < 2 || c - p[i - 1] === b - a)
    put([]); setShown(w)
    setSay(`It's ${w}. ${straight ? `Start at ${w[0]} in row ${Math.floor(a / s) + 1} and swipe ${DIRS[`${Math.floor(b / s) - Math.floor(a / s)},${(b % s) - (a % s)}`]}.` : 'Swipe along the line, from 1 to the end.'}`)
  }
  const showAll = () => { setFound([...found, ...left]); setShown(undefined); put([]); setSay(n + 1 < LEVELS.length ? 'Here is every word. Now try the next one by yourself!' : 'Here is every word. The full game has 76 levels like this.') }

  /** The letter under the pointer. While swiping, corners are ignored so diagonals work. */
  const spot = (e: React.PointerEvent) => { const b = grid.current!.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * s, y: ((e.clientY - b.top) / b.height) * s } }
  const under = ({ x, y }: { x: number; y: number }, reach = 0.42) => {
    const c = Math.floor(x), r = Math.floor(y)
    return c < 0 || r < 0 || c >= s || r >= s || Math.hypot(x - c - 0.5, y - r - 0.5) > reach ? -1 : r * s + c
  }
  const down = (e: React.PointerEvent) => {
    const p = spot(e), i = under(p, 1)
    if (i < 0 || won || !e.isPrimary) return
    drag.current = { ...p, before: live.current }; grid.current!.setPointerCapture(e.pointerId); setFocus(i); put([i])
  }
  const move = (e: React.PointerEvent) => {
    const from = drag.current
    if (!from || !e.isPrimary) return
    // A fast swipe reports only a few points, so walk along the line between them.
    const to = spot(e), n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * 8))
    let p = live.current
    for (let k = 1; k <= n; k++) { const i = under({ x: from.x + ((to.x - from.x) * k) / n, y: from.y + ((to.y - from.y) * k) / n }); if (i >= 0) p = extend(l, p, i) }
    from.x = to.x; from.y = to.y
    if (p !== live.current) put(p)
  }
  const up = () => {
    const d = drag.current
    if (!d) return
    drag.current = null
    if (live.current.length > 1) return finish(live.current)
    const p = tap(l, d.before, live.current[0])
    put(p); finish(p, true)
  }
  const key = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -s, ArrowDown: s }[e.key]
    if (step) {
      e.preventDefault()
      const to = focus + step
      if (to < 0 || to >= s * s || (Math.abs(step) === 1 && Math.floor(to / s) !== Math.floor(focus / s))) return
      setFocus(to); (grid.current!.querySelectorAll('button')[to] as HTMLElement).focus()
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!won) { const p = tap(l, live.current, focus); put(p); finish(p, true) } } else if (e.key === 'Escape') put([])
  }
  const at = (i: number) => `${(i % s) + 0.5},${Math.floor(i / s) + 0.5}`
  const lit = new Set(found.flatMap((w) => l.paths[w] ?? [])), guide = shown ? l.paths[shown] : []

  return (
    <Scene id="mystic" name="Mystic Expedition" className="mystic" back={<img key={n} src={`/art/my-${WORLDS[n]}.webp`} alt="" loading="lazy" />}>
      <div className="lead">
        <h2>Mystic Expedition hides words in the jungle</h2>
        <p className="kind">Word puzzle game for Android. Built, tested and not released yet.</p>
        <Host pose="mystic" now={say} lines={[
          'This is Mystic Expedition, my word puzzle game. Read a clue, then swipe across the letters to spell the word.',
          'It has 76 levels in 10 regions. A solver checks that every level can really be finished.',
          'I built it in JavaScript with Capacitor for Android. 33 tests and a full CI pipeline guard it.',
        ]}>
          <div className="acts">
            {won ? <button className="btn small" onClick={() => open((n + 1) % LEVELS.length)}>{n + 1 < LEVELS.length ? 'Next level' : 'Play again'}</button> : <>
              {shown ? <button className="btn small" onClick={() => add(shown)}>Fill it in for me</button> : <button className="btn small" onClick={() => show(left[0])}>Show me a word</button>}
              <button className="btn small plain" onClick={showAll}>Reveal all</button>
            </>}
          </div>
        </Host>
      </div>
      <div className="demo hunt">
        <div className="slab">
          <div className="top"><h3>{l.title}</h3><span>{l.region}, level {l.id}</span></div>
          <div className="letters" ref={grid} style={{ '--n': s } as React.CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; put([]) }} onKeyDown={key} onFocus={(e) => { const i = [...grid.current!.querySelectorAll('button')].indexOf(e.target as unknown as HTMLButtonElement); if (i >= 0) setFocus(i) }} role="group" aria-label="Letters. Swipe, or use arrow keys and Enter.">
            {Array.from({ length: s * s }, (_, i) => <button key={`${n}-${i}`} tabIndex={i === focus ? 0 : -1} className={`${path.includes(i) ? 'on' : ''} ${lit.has(i) ? 'lit' : ''} ${guide.includes(i) ? 'show' : ''}`} style={{ '--at': guide.indexOf(i) } as React.CSSProperties} aria-label={`${letter(l, i)}, row ${Math.floor(i / s) + 1}, column ${(i % s) + 1}`}>{letter(l, i)}{guide.includes(i) && <i aria-hidden="true">{guide.indexOf(i) + 1}</i>}</button>)}
            <svg viewBox={`0 0 ${s} ${s}`} aria-hidden="true">{found.map((w) => l.paths[w] && <polyline key={w} className="was" points={l.paths[w].map(at).join(' ')} />)}{shown && <polyline key={shown} className="trail" pathLength={1} points={guide.map(at).join(' ')} />}{path.length > 0 && <polyline points={[...path, path.at(-1)!].map(at).join(' ')} />}</svg>
          </div>
          <ul className="clues">{l.words.map((w) => {
            const ok = found.includes(w), all = ok || shown === w
            return <li key={w}><button className={ok ? 'ok' : ''} disabled={ok} onClick={() => show(w)} aria-label={ok ? `${w}, found` : `${CLUES[w]}, ${w.length} letters, starts with ${w[0]}. Press to see the word.`}><span className="slots">{[...w].map((c, i) => <b key={i}>{all || !i ? c : ''}</b>)}</span><span>{CLUES[w]}</span></button></li>
          })}</ul>
        </div>
      </div>
    </Scene>
  )
}
