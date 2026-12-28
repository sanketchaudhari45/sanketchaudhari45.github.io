import { useEffect, useRef, useState } from 'react'
import { Host, Scene, useSeen } from './Guide'
import { Cluster, podName } from './cluster'
import boxes from './pods.json'

const BOX = boxes as number[][]

export function ClusterDemo() {
  const c = useRef<Cluster>(null), [, draw] = useState(0), [touched, setTouched] = useState(false), [ref, seen] = useSeen<HTMLDivElement>()
  c.current ??= new Cluster()
  const k = c.current

  useEffect(() => {
    if (!seen) return
    let frame = 0, last = performance.now(), before = ''
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      k.tick(Math.min(0.1, (now - last) / 1000)); last = now
      const sign = `${k.log.at(-1)?.id}|${k.busy}|${k.load}|${k.pods.map((p) => p.id + p.state).join()}`
      if (sign !== before) { before = sign; draw((x) => x + 1) }
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [seen, k])

  const act = (f: () => boolean) => { if (f()) { setTouched(true); draw((x) => x + 1) } }
  const last = k.log.at(-1)!, served = Math.round(k.served * 100)
  return (
    <Scene id="cluster" name="Break my cluster" className="cluster" back={null}>
      <div className="yard" ref={ref}>
        <div className="yard-in">
          <img className="floor" src="/art/bg-cluster.webp" alt="" loading="lazy" />
          {[...k.pods].sort((a, b) => BOX[b.slot][4] - BOX[a.slot][4]).map((p) => {
            const [l, t, w, h] = BOX[p.slot], bad = p.state === 'failed'
            return (
              <button key={p.id} className={`pod ${p.state} ${p.age < 1 && p.state === 'pending' ? 'new' : ''}`} style={{ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` }} disabled={!!k.busy || p.state !== 'ready'} onClick={() => act(() => k.crash(p.id))} aria-label={`Crash ${podName(p)}`}>
                <img src={`/art/pod-${bad ? 'bad' : p.version > 1 ? 'new' : 'ok'}${p.slot}.webp`} alt="" />
                {bad && <span className="smoke" aria-hidden="true"><i /><i /><i /></span>}
              </button>
            )
          })}
        </div>
      </div>
      <div className="lead">
        <h2>Go on, break my cluster</h2>
        <p className="kind">A small Kubernetes simulation of my day job. Pick any container to crash it.</p>
        <Host pose="cluster" now={touched ? last.text : undefined} lines={[
          'This is what I do as a DevOps engineer: keep apps running when things go wrong. Break something and watch it heal.',
          'Each container is a copy of the app. If one dies, Kubernetes starts a new one and visitors notice nothing.',
          'At work I ran Kubernetes, Docker, Terraform, Jenkins and Prometheus for real products.',
        ]}>
          <div className="acts">
            <button className="btn small red" disabled={!!k.busy} onClick={() => act(() => k.crash())}>Crash a pod</button>
            <button className="btn small" disabled={!!k.busy} onClick={() => act(() => k.release())}>Ship a bad release</button>
            <button className="btn small plain" disabled={!!k.busy} onClick={() => act(() => k.traffic())}>Double the traffic</button>
          </div>
        </Host>
        <div className="gauges">
          <div><b>{k.ready.length}<small> of {k.want}</small></b><span>pods ready</span></div>
          <div className={served < 100 ? 'low' : ''}><b>{served}%</b><span>visitors served</span></div>
          <ol aria-label="Event log">{k.log.slice(-3).map((x) => <li key={x.id} className={`tone-${x.tone}`}><span>{x.t.toFixed(1)}s</span>{x.text}</li>)}</ol>
        </div>
      </div>
    </Scene>
  )
}
