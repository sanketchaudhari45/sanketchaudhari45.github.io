/** A tiny Kubernetes-style cluster. It follows the real order of events, but nothing here talks to a server. */
export type PodState = 'pending' | 'ready' | 'failed' | 'leaving'
export type Pod = { id: number; slot: number; version: number; state: PodState; age: number }
export type Line = { id: number; t: number; tone: 'info' | 'bad' | 'warn' | 'good'; text: string }

export const BASE = 6, MAX = 12, MAX_LINES = 60
const START = 2.4, LEAVE = 0.8, PROBE = 2.2
const tail = (id: number) => 'bcdfghjklmnpqrstvwxz'.split('').filter((_, i) => (id * 7 + i * 3) % 5 === 0).slice(0, 4).join('') + (id % 10)
export const podName = (p: Pod) => `web-v${p.version}-${tail(p.id)}`

export class Cluster {
  pods: Pod[] = []
  log: Line[] = []
  time = 0
  want = BASE
  version = 1
  load = 1
  /** The running story, if any. */
  busy: null | 'crash' | 'release' | 'traffic' = null
  private nextPod = 1
  private nextLine = 1
  private jobs: { at: number; run(): void }[] = []
  private trying = 0

  constructor() {
    for (let i = 0; i < BASE; i++) this.pods.push({ id: this.nextPod++, slot: i, version: 1, state: 'ready', age: 9 })
    this.say('good', `All ${BASE} pods are ready. Go on, break something.`)
  }

  get ready() { return this.pods.filter((p) => p.state === 'ready') }
  /** Share of visitors who get an answer, from 0 to 1. */
  get served() { return Math.min(1, this.ready.length / (this.load * (BASE - 1))) }

  private say(tone: Line['tone'], text: string) {
    this.log.push({ id: this.nextLine++, t: this.time, tone, text })
    if (this.log.length > MAX_LINES) this.log.shift()
  }
  private later(s: number, run: () => void) { this.jobs.push({ at: this.time + s, run }) }
  private add(version: number): Pod | null {
    const used = new Set(this.pods.map((p) => p.slot))
    const slot = Array.from({ length: MAX }, (_, i) => i).find((i) => !used.has(i))
    if (slot === undefined) return null
    const p: Pod = { id: this.nextPod++, slot, version, state: 'pending', age: 0 }
    this.pods.push(p)
    return p
  }
  private remove(p: Pod) { p.state = 'leaving'; p.age = 0 }

  crash(id?: number): boolean {
    if (this.busy) return false
    const p = this.ready.find((x) => x.id === id) ?? this.ready[Math.floor(this.ready.length / 2)]
    if (!p) return false
    this.busy = 'crash'
    p.state = 'failed'; p.age = 0
    this.say('bad', `${podName(p)} crashed. Exit code 137, out of memory.`)
    this.later(0.9, () => this.say('warn', 'Prometheus alert: PodDown. Traffic moves to the healthy pods.'))
    this.later(1.8, () => { const n = this.add(this.version); this.remove(p); if (n) this.say('info', `ReplicaSet wants ${this.want}, has ${this.want - 1}. Starting ${podName(n)}.`) })
    this.later(1.8 + START + 0.2, () => { this.say('good', `Healed itself in ${(1.8 + START).toFixed(1)} s. Nobody was woken up.`); this.busy = null })
    return true
  }

  release(): boolean {
    if (this.busy) return false
    this.busy = 'release'
    const bad = this.trying = this.version + 1
    this.say('info', `Rolling out v${bad}, one pod at a time.`)
    this.later(0.7, () => {
      const p = this.add(bad)
      if (!p) return
      p.age = -99 // never becomes ready by itself
      this.say('info', `${podName(p)} started. v${this.version} keeps serving visitors.`)
      this.later(PROBE, () => { p.state = 'failed'; p.age = 0; this.say('bad', `Readiness check failed on ${podName(p)}: HTTP 500.`) })
      this.later(PROBE + 1, () => this.say('warn', `Rollout stopped. No visitor ever reached v${bad}.`))
      this.later(PROBE + 2, () => { this.remove(p); this.say('info', `Rolling back to v${this.version}.`) })
      this.later(PROBE + 3.1, () => { this.say('good', `Back on v${this.version}. The bad release never got traffic.`); this.busy = null })
    })
    return true
  }

  traffic(): boolean {
    if (this.busy) return false
    this.busy = 'traffic'
    this.load = 2
    this.say('warn', 'Traffic doubled. CPU is at 91% on every pod.')
    this.later(1, () => { this.want = MAX - 2; this.say('info', `Autoscaler: from ${BASE} to ${this.want} pods.`) })
    for (let i = 0; i < MAX - 2 - BASE; i++) this.later(1.2 + i * 0.35, () => { this.add(this.version) })
    this.later(1.2 + 4 * 0.35 + START + 0.4, () => this.say('good', 'Scaled out. Everyone gets an answer again.'))
    this.later(9, () => { this.load = 1; this.say('info', 'The rush is over. Scaling down to save money.'); this.want = BASE })
    for (let i = 0; i < MAX - 2 - BASE; i++) this.later(9.6 + i * 0.3, () => { const p = this.ready.at(-1); if (p && this.ready.length > BASE) this.remove(p) })
    this.later(11.8, () => { this.say('good', `Back to ${BASE} pods.`); this.busy = null })
    return true
  }

  tick(dt: number) {
    this.time += dt
    const due = this.jobs.filter((j) => j.at <= this.time)
    this.jobs = this.jobs.filter((j) => j.at > this.time)
    due.sort((a, b) => a.at - b.at).forEach((j) => j.run())
    for (const p of this.pods) {
      p.age += dt
      if (p.state === 'pending' && p.age >= START) { p.state = 'ready'; p.age = 0 }
    }
    this.pods = this.pods.filter((p) => !(p.state === 'leaving' && p.age >= LEAVE))
  }
}
