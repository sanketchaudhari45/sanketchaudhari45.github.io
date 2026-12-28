import { useCallback, useEffect, useRef, useState } from 'react'
import { Board, FRESH, type Score } from './Board'
import { TILES_PER_REPAIR } from './game'
import { CLOUDS_OPEN, CLOUDS_SHUT, ease, type Hero } from './hero-shared'
import { LINKS } from './content'
import { Cloud, Person } from './Guide'
import { ClusterDemo } from './ClusterDemo'
import { Lakshat } from './Lakshat'
import { Mystic } from './Mystic'
import { Brand } from './Brand'
import { CloudNews } from './CloudNews'
import { Contact } from './Contact'
import { Hire } from './Hire'
import { Work } from './Work'
import { Studio } from './Studio'
import station from './station.json'

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** Scroll stops, in screen heights. */
const INTRO = 3.05, BOARD_IN = 3.3, BOARD_OUT = 4.8, TOUR = 5.05, END = 6.25, PLAY = 3.85
const ITEMS = [
  { id: 'benches', say: 'Benches fixed. Somewhere to sit at last!' },
  { id: 'garden', say: 'The flowers are back!' },
  { id: 'kiosk', say: 'The kiosk is open. Tea, anyone?' },
  { id: 'clock', say: 'The clock is ticking again!' },
  { id: 'house', say: 'New roof, warm lights. Maplewick is open!' },
] as const
const FACTS = [
  'I\'m building this game in Unity. Swap two tiles to match three!',
  'I made this art in Blender with Python scripts.',
  'A bot plays every level hundreds of times to set how hard it is.',
  'The full game has 120 levels and 86 passing tests.',
  'It runs at 60 frames a second on a real phone.',
  'You rebuilt my station!',
]
const ORDER = ['house', 'kiosk', 'clock', 'benches', 'garden'] // back to front
const boxes = station.boxes as Record<string, number[]>
const boxStyle = (n: string) => { const [l, t, w, h] = boxes[n]; return { left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` } }

function whistle() {
  const a = new AudioContext(), g = a.createGain(), t = a.currentTime
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.06); g.gain.setValueAtTime(0.09, t + 0.55); g.gain.exponentialRampToValueAtTime(0.0005, t + 1.1); g.connect(a.destination)
  for (const f of [523, 659, 784]) { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.96, t); o.frequency.linearRampToValueAtTime(f, t + 0.1); o.connect(g); o.start(t); o.stop(t + 1.15) }
  setTimeout(() => void a.close(), 1400)
}

const go = (screens: number) => scrollTo({ top: screens * innerHeight, behavior: calm ? 'auto' : 'smooth' })

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDialogElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'still'>('loading')
  const [near, setNear] = useState(false), [boardOn, setBoardOn] = useState(false), [introOn, setIntroOn] = useState(false), [away, setAway] = useState(false), [toured, setToured] = useState(0), [atHero, setAtHero] = useState(true)
  const [score, setScore] = useState<Score>(FRESH), [round, setRound] = useState(0), [extra, setExtra] = useState(0)
  const onScore = useCallback((s: Score) => setScore(s), [])
  const fixed = Math.max(score.repairs, toured)

  useEffect(() => {
    let hero: Hero | null = null, gone = false, frame = 0, view = scrollY / innerHeight, mx = 0, my = 0, px = 0, py = 0, last = performance.now()
    const el = stage.current!, set = (k: string, v: number, unit = '') => el.style.setProperty(k, v.toFixed(4) + unit)
    import('./hero').then((m) => m.createHero(canvas.current!, calm)).then((h) => {
      if (gone) return h.dispose()
      hero = h; h.scroll(scrollY / innerHeight); setState('ready')
      setTimeout(() => setNear(true), 900)
    }).catch((e) => { console.warn('3D is not available, showing a picture instead.', e); if (!gone) { setState('still'); setNear(true) } })

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000), raw = scrollY / innerHeight; last = now
      hero?.scroll(raw)
      view = calm ? raw : view + (raw - view) * (1 - Math.exp(-dt * 7))
      px += (mx - px) * (1 - Math.exp(-dt * 4)); py += (my - py) * (1 - Math.exp(-dt * 4))
      set('--info', 1 - ease(0.1, 0.55, view))
      set('--veil', ease(1.55, 1.85, view) * (1 - ease(CLOUDS_SHUT + 0.05, 2.4, view)))
      set('--sky', view < CLOUDS_SHUT ? 1 : 0)
      set('--title', ease(2.45, 2.85, view) * (1 - ease(BOARD_IN, BOARD_IN + 0.3, view)))
      set('--facts', ease(5.5, 5.8, view))
      set('--board', ease(BOARD_IN, BOARD_IN + 0.35, view) * (1 - ease(BOARD_OUT, BOARD_OUT + 0.3, view)))
      const zoom = 1.16 - ease(2.1, 3.1, view) * 0.12 + ease(BOARD_OUT, END, view) * 0.2
      set('--zoom', zoom); set('--px', px); set('--py', py)
      set('--shift', ease(BOARD_OUT, END - 0.3, view))
      const path = station.train, d = (1 - (1 - clamp((view - 2.35) / 0.95)) ** 2.4), k = (1 - d) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(k)), f = k - i
      const at = [0, 1, 2].map((n) => path[i][n] + (path[i + 1][n] - path[i][n]) * f)
      set('--tx', (at[0] - path[0][0]) * 100, 'cqw'); set('--ty', (at[1] - path[0][1]) * 100, 'cqh'); set('--ts', at[2] / path[0][2])
      setAtHero(raw < 1.6)
      if (raw > 0.4) setNear(true)
      setIntroOn(raw > 2.5 && raw < BOARD_IN + 0.2)
      setBoardOn(raw > BOARD_IN - 0.1 && raw < BOARD_OUT + 0.1)
      setToured(clamp(Math.floor((view - TOUR) / 0.11) + 1, 0, ITEMS.length))
    }
    frame = requestAnimationFrame(loop)

    const free = (e: Event) => !(e.target as Element).closest?.('button, a, dialog, .board, .scene, section.news, .work, .hire, .end')
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      mx = (e.clientX / innerWidth) * 2 - 1; my = 1 - (e.clientY / innerHeight) * 2
      hero?.pointer(mx, my)
      el.style.cursor = scrollY < innerHeight * 1.2 && free(e) && hero?.hit(e.clientX, e.clientY) ? 'pointer' : ''
    }
    const click = (e: MouseEvent) => { if (scrollY < innerHeight * 1.2 && free(e) && hero?.tap(e.clientX, e.clientY) === 'train') whistle() }
    addEventListener('pointermove', move); addEventListener('click', click)
    return () => { gone = true; cancelAnimationFrame(frame); hero?.dispose(); removeEventListener('pointermove', move); removeEventListener('click', click) }
  }, [])

  // The Maplewick scene sits inside the tall ride, so its link needs a real scroll position.
  useEffect(() => {
    const jump = (e: MouseEvent) => { if ((e.target as Element).closest?.('a[href="#maplewick"]')) { e.preventDefault(); go(INTRO) } }
    addEventListener('click', jump)
    // The page is drawn after the browser looks for the address, so shared links like /#cluster need a push.
    const land = () => { if (location.hash === '#maplewick') scrollTo({ top: INTRO * innerHeight, behavior: 'instant' }) }
    addEventListener('hashchange', land); land()
    if (location.hash !== '#maplewick' && /^#[a-z]+$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView({ behavior: 'instant' })
    return () => { removeEventListener('click', jump); removeEventListener('hashchange', land) }
  }, [])

  // The menu steps aside while reading down and returns on the way up.
  useEffect(() => {
    let last = scrollY
    const watch = () => { const y = scrollY; if (Math.abs(y - last) < 6) return; setAway(y > last && y > (END + 0.6) * innerHeight); last = y }
    addEventListener('scroll', watch, { passive: true })
    return () => removeEventListener('scroll', watch)
  }, [])

  // Unpack the repaired pictures early, so the first repair does not stutter.
  useEffect(() => {
    if (near) stage.current?.querySelectorAll<HTMLImageElement>('.maple img').forEach((i) => void i.decode().catch(() => {}))
  }, [near])

  const again = () => { setExtra(0); setScore(FRESH); setRound((r) => r + 1) }
  const say = score.won ? 'You did it!' : score.lost ? 'So close! Take five more moves?' : score.repairs ? ITEMS[score.repairs - 1].say : 'Match 3 tiles and I\'ll rebuild the station! Match 4 for a rocket, then tap it.'

  return (
    <>
      <a className="skip" href="#contact">Skip to contact</a>
      <header className={`nav ${away ? 'away' : ''}`}>
        <Brand home={() => go(0)} />
        <nav aria-label="Main">
          <a href="#maplewick">Projects</a>
          <a href="#cluster">DevOps</a>
          <a href="#work">Work</a>
          <a href="#contact">Contact</a>
        </nav>
        <button className="pass" aria-label="30-second recruiter view" onClick={() => dialog.current?.showModal()}><span className="stub">30<small>sec</small></span><span className="slip"><b><span className="wide">Recruiter view</span><span className="tiny">Recruiter</span></b><small className="wide">My story, the fast way</small></span></button>
      </header>

      <main>
        <div className="ride" id="top" style={{ height: `${(END + 1) * 100}vh` }}>
          <div className={`stage ${state}`} ref={stage}>
            <section className="maple" id="maplewick" aria-label="Maplewick Station" inert={atHero}>
              {near && (
                <div className="frame">
                  <div className="world back"><img src="/art/st-hills.webp" alt="" /></div>
                  <div className="world">
                    <img src="/art/st-ground.webp" alt="" />
                    <img className="piece train" src="/art/st-train.webp" alt="" style={{ ...boxStyle('train'), transformOrigin: `${((station.train[0][0] * 100 - boxes.train[0]) / boxes.train[2]) * 100}% ${((station.train[0][1] * 100 - boxes.train[1]) / boxes.train[3]) * 100}%` }} />
                    {ORDER.map((id) => {
                      const done = ITEMS.findIndex((x) => x.id === id) < fixed
                      return (
                        <div key={id} className={`item ${done ? 'done' : ''}`}>
                          <img className="piece old" src={`/art/st-${id}_0.webp`} alt="" style={boxStyle(`${id}_0`)} />
                          <img className="piece new" src={`/art/st-${id}_1.webp`} alt="" style={boxStyle(`${id}_1`)} />
                          {done && <span className="sparks" style={boxStyle(`${id}_1`)} aria-hidden="true"><img src="/art/sparkle.svg" alt="" /></span>}
                        </div>
                      )
                    })}
                  </div>
                  <div className="world fore"><img src="/art/st-front.webp" alt="" /></div>
                </div>
              )}
              <div className="shade" />
              <div className="title"><h2>Maplewick Station</h2><p>A mobile game I'm building in Unity right now. It's my biggest project: 120 levels, 86 passing tests, 60 fps on a real phone.</p></div>
              <div className="host in greet" inert={!introOn}>
                <Person pose="maple" />
                <Cloud><p>Welcome to Maplewick, the game I'm building right now. I made a small demo for you. Match tiles and rebuild the old station!</p><div className="acts"><button className="btn small" onClick={() => go(PLAY)}>Play the demo</button><a className="btn small plain" href="#lakshat">Next project</a></div></Cloud>
              </div>

              {/* The developer comments on every repair with a fact about the real game. */}
              <div className={`host dev ${boardOn ? 'in' : ''}`}><Person pose={score.won ? 'boss' : 'maple'} /><Cloud key={score.won ? 'won' : score.repairs}><p aria-live="polite">{score.won ? 'You rebuilt my station! Now imagine what I could build for you.' : FACTS[score.repairs]}</p></Cloud></div>
              <div className="play" inert={!boardOn}>
                <div className="board">
                  <div className="top"><h3>Maplewick demo level</h3><span className="moves"><b>{score.moves}</b> moves</span></div>
                  <div className="bar" role="img" aria-label={`${score.repairs} of ${ITEMS.length} repairs done`}>
                    {ITEMS.map((x, i) => <span key={x.id} style={{ '--f': i < score.repairs ? 1 : i === score.repairs ? clamp(1 - score.toNext / TILES_PER_REPAIR) : 0 } as React.CSSProperties} />)}
                  </div>
                  <Board key={round} active={boardOn} extra={extra} calm={calm} onScore={onScore} />
                </div>
                <img className="pip" src="/art/pip.webp" alt="Pip, a red panda in a station cap" width="420" height="420" />
                <div className="bubble">
                  <p aria-live="polite">{say}</p>
                  {score.lost && <button className="btn small" onClick={() => setExtra((x) => x + 5)}>5 more moves</button>}
                  {score.won && <><button className="btn small" onClick={() => go(5.95)}>See the station</button><button className="btn small plain" onClick={again}>Play again</button></>}
                </div>
              </div>

              <div className="facts">
                <h2>Good as new</h2>
                <p>This is a small browser version of one level. For the full Unity game I made the art in Blender with Python scripts, and a bot plays every level hundreds of times to set its difficulty.</p>
                <dl><div><dt>levels</dt><dd>120</dd></div><div><dt>passing tests</dt><dd>86</dd></div><div><dt>frames a second</dt><dd>60</dd></div><div><dt>areas to restore</dt><dd>4</dd></div></dl>
              </div>
            </section>

            <div className="sky" />
            <canvas ref={canvas} aria-hidden="true" />
            <div className="veil" />

            <section className="hero" aria-label="Introduction" inert={!atHero}>
              <h1>Sanket Chaudhari</h1>
              {state === 'loading' && <p className="loading" role="status">Building the railway</p>}
              <div className="host in hey"><Cloud><p>Hi, I'm Sanket! Scroll and I'll show you what I build.</p></Cloud></div>
              <div className="info">
                <p className="claim">DevOps engineer who ships <span>AI-built</span> products</p>
                <dl><div><dt>subscribers</dt><dd>10K+</dd></div><div><dt>video views</dt><dd>1M+</dd></div><div><dt>CGPA, B.Tech</dt><dd>9.02</dd></div></dl>
                <div className="cta"><button className="btn" onClick={() => go(INTRO)}>All aboard</button><a className="btn plain" href="#contact">Hire me</a></div>
              </div>
            </section>
          </div>
        </div>

        <Lakshat />
        <Studio />
        <Mystic />
        <ClusterDemo />
        <CloudNews />
        <Work />
        <Hire />
        <Contact />
      </main>

      <dialog ref={dialog} aria-labelledby="rv" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }}>
        <div className="sheet">
          <button className="close" aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
          <Person pose="hello" />
          <h2 id="rv">Sanket Chaudhari</h2>
          <p>DevOps engineer and AI-assisted developer in Pune, India. Runs pipelines, containers and cloud, and ships products built with Claude Code, Antigravity and Codex.</p>
          <h3>Work</h3>
          <ul>
            <li><b>Freelancer &amp; Founder</b><span>@scromind, AI and automation advisor, open to work</span></li>
            <li><b>Pre-Production Analyst, DevOps Operations</b><span>blkbox.ai, Apr 2026 to Aug 2026</span></li>
            <li><b>DevOps Engineer</b><span>AIQOD, June 2024 to Feb 2025</span></li>
            <li><b>YouTube creator</b><span>10K+ subscribers, 1M+ views, 2016 to 2023</span></li>
          </ul>
          <h3>Tools</h3>
          <p>Kubernetes, Docker, Terraform, Jenkins, GitLab, AWS, Linux, Prometheus, Grafana, Python, Node.js, Claude Code, Antigravity, Codex</p>
          <h3>Built</h3>
          <ul>
            <li><b>Maplewick Station</b><span>Unity mobile game, in development</span></li>
            <li><b>Lakshat</b><span>Family reminder app, live</span></li>
            <li><b>YouTube Automation 2.0</b><span>Video pipeline, in use</span></li>
            <li><b>Mystic Expedition</b><span>Android word game, not released yet</span></li>
          </ul>
          <h3>Degree</h3>
          <p>B.Tech in Computer Engineering, North Maharashtra University, 9.02 CGPA</p>
          <div className="row"><a className="btn" href={LINKS.offer} target="_blank" rel="noreferrer">Offer me a job</a><a className="btn plain" href={LINKS.mail}>Email me</a></div>
        </div>
      </dialog>
    </>
  )
}
