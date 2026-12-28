import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BASE, Cluster, podName } from './cluster.ts'
import { picks, topic } from './picks.ts'
import { check, extend, letter, near, size, tap, type Level } from './words.ts'

const run = (c: Cluster, s: number, watch = () => {}) => { for (let i = 0; i < s * 30; i++) { c.tick(1 / 30); watch() } }
const levels: Level[] = JSON.parse(readFileSync(new URL('./mystic.json', import.meta.url), 'utf8'))

test('a crashed pod is replaced and visitors are still served', () => {
  const c = new Cluster(), before = c.pods.map((p) => p.id)
  let low = 1
  assert.ok(c.crash(before[2]))
  assert.ok(!c.crash(), 'one story at a time')
  run(c, 8, () => { low = Math.min(low, c.served) })
  assert.equal(c.ready.length, BASE)
  assert.ok(!c.pods.some((p) => p.id === before[2]))
  assert.equal(low, 1)
  assert.equal(c.busy, null)
})

test('a bad release is rolled back and never serves', () => {
  const c = new Cluster()
  c.release()
  run(c, 10, () => assert.ok(c.ready.every((p) => p.version === 1)))
  assert.equal(c.version, 1)
  assert.equal(c.pods.length, BASE)
  assert.match(c.log.at(-1)!.text, /Back on v1/)
  assert.ok(podName(c.pods[0]).startsWith('web-v1-'))
})

test('a traffic spike dips, scales out, recovers and scales back', () => {
  const c = new Cluster()
  let low = 1, most = 0
  c.traffic()
  assert.ok(c.served < 1)
  run(c, 8, () => { low = Math.min(low, c.served); most = Math.max(most, c.ready.length) })
  assert.ok(low < 0.7 && most === 10 && c.served === 1)
  run(c, 8)
  assert.equal(c.ready.length, BASE)
  assert.equal(c.busy, null)
})

test('the stories can be repeated for a long time', () => {
  const c = new Cluster()
  for (let i = 0; i < 40; i++) { [() => c.crash(), () => c.release(), () => c.traffic()][i % 3](); run(c, 13); assert.equal(c.ready.length, BASE); assert.equal(c.pods.length, BASE); assert.equal(new Set(c.pods.map((p) => p.slot)).size, BASE) }
  assert.ok(c.log.length <= 60)
})

test('every Mystic word can be swiped on its own path, both ways', () => {
  for (const l of levels) for (const w of l.words) {
    for (const p of [l.paths[w], [...l.paths[w]].reverse()]) {
      const path = p.reduce((a, i) => extend(l, a, i), [] as number[])
      assert.deepEqual(path, p)
      assert.deepEqual(check(l, path, []), { word: w, kind: 'word' })
      assert.equal(check(l, path, [w]).kind, 'again')
    }
    assert.equal(l.paths[w].map((i) => letter(l, i)).join(''), w)
  }
})

test('a swipe cannot jump, repeat a letter, and can go back', () => {
  const l = levels[0]
  assert.deepEqual(extend(l, [0], 2), [0])
  assert.deepEqual(extend(l, [0, 1], 0), [0])
  assert.deepEqual(extend(l, [0, 1, 4], 0), [0, 1, 4])
})

test('a tap adds, takes back, or starts again somewhere else', () => {
  const l = levels[0]
  assert.deepEqual(tap(l, [], 0), [0])
  assert.deepEqual(tap(l, [0], 1), [0, 1])
  assert.deepEqual(tap(l, [0, 1], 1), [0])
  assert.deepEqual(tap(l, [0], 15), [15])
  for (const l of levels) for (const w of l.words) assert.deepEqual(check(l, l.paths[w].reduce((a, i) => tap(l, a, i), [] as number[]), []), { word: w, kind: 'word' })
})

test('every bonus word can be found, and every hidden word has a clue', () => {
  const src = readFileSync(new URL('./Mystic.tsx', import.meta.url), 'utf8')
  for (const l of levels) {
    for (const w of l.words) assert.match(src, new RegExp(`${w}: '`))
    for (const w of l.bonus) {
      const walk = (i: number, k: number, used: number[]): boolean => letter(l, i) === w[k] && (k === w.length - 1 || Array.from({ length: size(l) ** 2 }, (_, j) => j).some((j) => near(l, i, j) && !used.includes(j) && walk(j, k + 1, [...used, j])))
      assert.ok(Array.from({ length: size(l) ** 2 }, (_, i) => i).some((i) => walk(i, 0, [i])), `${w} in ${l.title}`)
    }
  }
})

test('the news shows small groups with a mix of companies, most useful first', () => {
  const p = (source: string, title: string, date = '2026-12-20') => ({ source, title, date, link: `https://x/${title}` })
  const all = [p('AWS', 'New region'), p('AWS', 'Kubernetes on EKS'), p('AWS', 'More regions'), p('GitHub', 'Secret scanning'), p('Azure', 'Office hours'), p('Docker', 'Container builds'), p('Azure', 'Kubernetes news', '2026-08-01')]
  const g = picks(all)
  assert.equal(g.length, 2)
  assert.equal(g[0][0].title, 'Kubernetes on EKS')
  assert.equal(new Set(g[0].map((x) => x.source)).size, 3)
  assert.equal(new Set(g.flat().map((x) => x.link)).size, 6)
  assert.deepEqual(picks([]), [])
  assert.equal(picks(all.slice(0, 2))[0].length, 2)
  assert.equal(topic('Secret scanning adds more'), 'Security')
})
