import { useEffect, useRef, useState } from 'react'
import { ask } from './ask'
import { Host, Scene, calm, useSeen } from './Guide'
import runs from './shorts.json'

const RUNS = runs as { title: string; story: string; code: string[]; peaks: number[]; clip: string }[]
const STAGES = [
  { name: 'Story', tap: 'Write the story', ms: 2600, say: 'It starts with one idea and a scene-by-scene story that works in any language.' },
  { name: 'Animate', tap: 'Animate it', ms: 2600, say: 'Claude Code writes the animation code while I direct. Every character moves by code.' },
  { name: 'Music', tap: 'Make the music', ms: 2200, say: 'Python makes the music and every sound effect from scratch. No samples.' },
  { name: 'Render', tap: 'Render the video', ms: 2400, say: 'Three.js draws every frame and FFmpeg joins them into a vertical video.' },
  { name: 'Upload', tap: 'Upload it', ms: 2000, say: 'A script uploads it to YouTube with its title and tags, and sets the time it goes live.' },
]
const HINTS = ['An office where everyone wears the same smile', 'A walk home with something behind you', 'A crowd that is afraid to stop clapping']
/** How long a finished step waits for a tap before the next one starts alone. */
const PATIENCE = 5000
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>

export function Studio() {
  // step: -1 choosing an idea, 0 to 4 the pipeline, 5 the finished Short. `rest` means the step is done and waits for a tap.
  const [pick, setPick] = useState(-1), [step, setStep] = useState(-1), [part, setPart] = useState(0), [rest, setRest] = useState(false), [muted, setMuted] = useState(true), [paused, setPaused] = useState(false), [bored, setBored] = useState(false)
  const [ref, seen] = useSeen<HTMLDivElement>(), video = useRef<HTMLVideoElement>(null), phone = useRef<HTMLElement>(null)
  const run = RUNS[Math.max(0, pick)], idle = step < 0, made = step === STAGES.length, busy = !idle && !made

  // A step fills up, then waits for the next tap. Nobody gets stuck: after a while it goes on alone.
  useEffect(() => {
    if (!busy || rest) return
    const t0 = performance.now(), id = setInterval(() => {
      const k = (performance.now() - t0) / STAGES[step].ms
      setPart(Math.min(1, k)); if (k >= 1) { clearInterval(id); setRest(true) }
    }, 60)
    return () => clearInterval(id)
  }, [step, busy, rest])
  const next = () => { setRest(false); setPart(0); setStep((x) => x + 1) }
  useEffect(() => {
    if (!rest || !seen) return
    const id = setTimeout(next, PATIENCE)
    return () => clearTimeout(id)
  }, [rest, seen])
  // Visitors who only look get a friendly nudge.
  useEffect(() => {
    if (!idle || !seen) return
    const id = setTimeout(() => setBored(true), 7000)
    return () => clearTimeout(id)
  }, [idle, seen])
  useEffect(() => {
    const v = video.current
    if (!v) return
    v.muted = muted
    if (made && seen && !paused) void v.play().catch(() => { setMuted(true); v.muted = true; void v.play().catch(() => {}) }); else v.pause()
  }, [seen, pick, made, paused, muted])

  const create = (i: number) => {
    setPick(i); setPart(0); setRest(false); setPaused(calm); setStep(0)
    // On a phone the choice sits above the screen where the work happens.
    const r = phone.current!.getBoundingClientRect()
    if (r.bottom > innerHeight + 40) phone.current!.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
  }
  const over = () => { setStep(-1); setPick(-1); setPart(0); setRest(false); setBored(false) }
  const sound = () => { if (paused) setPaused(false); setMuted(!muted) }
  const words = run.story.split(' ')
  const say = made ? `You just made "${run.title}"! Turn the sound on, the music is made by code too.` : busy ? STAGES[step].say : bored ? 'Go on, tap an idea on the phone. You\'ll have a finished Short in 15 seconds!' : undefined

  return (
    <Scene id="youtube" name="YouTube Automation 2.0" className="studio" back={<img src="/art/bg-studio.webp" alt="" loading="lazy" />}>
      <div className="lead">
        <h2>Pick an idea. Make a Short yourself.</h2>
        <p className="kind">YouTube Automation 2.0, my own pipeline. It goes end to end, from the first idea to the scheduled upload on YouTube.</p>
        <Host pose={made ? 'cheer' : 'studio'} now={say} lines={[
          'I built a machine that makes Shorts from one idea. Try it! Choose an idea on the phone and tap through the steps.',
          'Videos with a voice take a second path: a neural voice reads the script, faster-whisper times every word and Remotion draws the captions.',
          'I made YouTube videos by hand for 7 years. So I automated the boring parts.',
        ]}>
          <div className="acts">{made && <button className="btn small" onClick={over}>Make another one</button>}<a className="btn small plain" href="#contact" onClick={() => ask('Automation project', 'I tried your end-to-end video automation and want to build something like it. ')}>Connect with me</a></div>
        </Host>
        <p className="links"><span>The steps are a sped-up replay of the real pipeline. The videos are its real renders.</span></p>
      </div>
      <div className="demo pipe" ref={ref}>
        <ol className={`stages ${idle ? 'off' : ''}`}>{STAGES.map((s, i) => <li key={s.name} className={i < step || (i === step && rest) ? 'ok' : i === step ? 'on' : ''} style={{ '--f': i < step ? 1 : i === step ? part : 0 } as React.CSSProperties}><span>{s.name}</span></li>)}</ol>
        <figure className="phone" ref={phone}>
          <div className={`screen ${rest ? 'rest' : ''}`}>
            {idle && <div className="ideas">
              <h3>What should we make?</h3>
              {RUNS.map((r, i) => <button key={r.title} onClick={() => create(i)} style={{ '--i': i } as React.CSSProperties}><img src={`${r.clip}-idea.webp`} alt="" loading="lazy" /><b>{r.title}</b><span>{HINTS[i]}</span></button>)}
              <p><i aria-hidden="true" />Tap one to start</p>
            </div>}
            {step === 0 && <p className="script">{words.slice(0, Math.ceil(part * words.length * 1.15)).join(' ')}</p>}
            {step === 1 && <pre className="code" aria-hidden="true">{run.code.join('\n').slice(0, Math.ceil(part * 760))}</pre>}
            {step === 2 && <div className="wave">{run.peaks.map((h, i) => <i key={i} className={i / run.peaks.length < part ? 'on' : ''} style={{ height: `${h}%` }} />)}</div>}
            {step === 3 && <div className="draw"><img src={`${run.clip}.webp`} alt="" style={{ clipPath: `inset(0 0 ${(1 - part) * 100}% 0)` }} /><b>{Math.round(part * 100)}%</b></div>}
            {step === 4 && <div className="up"><svg viewBox="0 0 80 80" width="96" height="96" aria-hidden="true"><path d="M40 60V20M22 38l18-18 18 18" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></svg><b>{run.title}</b><span>{part < 0.5 ? 'Uploading as private' : 'Go-live time is set'}</span></div>}
            {busy && <div className="tapbar">{rest ? <button key={step} onClick={next} style={{ '--wait': `${PATIENCE}ms` } as React.CSSProperties}><span>{step < STAGES.length - 1 ? STAGES[step + 1].tap : 'Watch your Short'}</span></button> : <em>{STAGES[step].tap}...</em>}</div>}
            {/* loads while the steps run, so the Short starts at once */}
            {!idle && <video ref={video} key={run.clip} hidden={!made} src={`${run.clip}.mp4`} poster={`${run.clip}.webp`} muted loop playsInline preload="auto" aria-label={`${run.title}, a Short made by the pipeline`} />}
            {made && <>
              <div className="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</div>
              <div className="keys">
                <button onClick={() => setPaused(!paused)} aria-label={paused ? 'Play the video' : 'Pause the video'}><Icon d={paused ? 'M8 5l11 7-11 7z' : 'M8 5v14M16 5v14'} /></button>
                <button className="sound" onClick={sound} aria-pressed={!muted}><Icon d={muted ? 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM16.5 9.5l5 5M21.5 9.5l-5 5' : 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9a4 4 0 0 1 0 6M18.6 6.2a8 8 0 0 1 0 11.6'} /><span>{muted ? 'Sound on' : 'Mute'}</span></button>
              </div>
            </>}
          </div>
        </figure>
      </div>
    </Scene>
  )
}
