import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, runs, at, adjacent, COLS, ROWS, ROCKET, START_MOVES, type Tile } from './game.ts'

const seeded = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32 }
const board = (rows: string[]): Tile[] => rows.join('').split('').map((k, i) => ({ id: 1000 + i, kind: k === 'R' ? ROCKET : +k, row: true }))
const quiet = ['0123401', '1234012', '2340123', '3401234', '4012340', '0123401']

test('a new board has no ready match and at least one move', () => {
  for (let s = 1; s < 300; s++) {
    const g = new Game(seeded(s))
    assert.equal(runs(g.cells).length, 0)
    assert.ok(g.hint())
  }
})

test('only neighbours can swap, and rows do not wrap', () => {
  assert.ok(adjacent(at(0, 0), at(0, 1)))
  assert.ok(!adjacent(at(0, COLS - 1), at(1, 0)))
  assert.ok(!adjacent(at(0, 0), at(1, 1)))
})

test('a swap that makes no match costs nothing', () => {
  const g = new Game(seeded(1))
  g.cells = board(quiet)
  assert.equal(runs(g.cells).length, 0)
  assert.equal(g.swap(at(0, 0), at(0, 1)), null)
  assert.equal(g.moves, START_MOVES)
})

test('four in a line leaves a rocket, and a rocket clears its whole row', () => {
  const g = new Game(seeded(3))
  g.cells = board(['0010123', ...quiet.slice(1)].map((r, i) => (i === 1 ? '2204012' : r)))
  const phases = g.swap(at(0, 2), at(1, 2))!
  const first = phases[0]
  assert.ok(first.type === 'clear' && first.born.length === 1 && first.born[0].tile.kind === ROCKET)
  g.cells = board(['0123401', '1234012', '2340123', '34R1234', '4012340', '0123401'])
  const fired = g.swap(at(3, 2), at(3, 3))![0]
  assert.ok(fired.type === 'clear' && fired.rockets.length === 1 && fired.ids.length >= COLS)
})

test('the phases always rebuild the same board the rules hold', () => {
  for (let s = 1; s < 120; s++) {
    const g = new Game(seeded(s)), view = new Map<number, number>()
    g.cells.forEach((t, i) => view.set(t!.id, i))
    while (!g.won && !g.lost) {
      const [a, b] = g.hint()!, ta = g.cells[a]!.id, tb = g.cells[b]!.id
      const phases = g.swap(a, b)!
      view.set(ta, b); view.set(tb, a)
      for (const p of phases) {
        if (p.type === 'clear') { p.ids.forEach((id) => view.delete(id)); p.born.forEach((x) => view.set(x.tile.id, x.at)) }
        if (p.type === 'fall') { p.moved.forEach((m) => view.set(m.id, m.to)); p.added.forEach((x) => view.set(x.tile.id, x.to)) }
        if (p.type === 'shuffle') { view.clear(); p.cells.forEach((t, i) => view.set(t.id, i)) }
      }
      assert.equal(view.size, ROWS * COLS)
      g.cells.forEach((t, i) => assert.equal(view.get(t!.id), i))
      assert.equal(runs(g.cells).length, 0)
    }
  }
})

test('the level is friendly: a random player usually wins', () => {
  let random = 0, careful = 0
  const N = 600
  for (let s = 1; s <= N; s++) {
    for (const smart of [false, true]) {
      const r = seeded(s * 7919), g = new Game(r)
      while (!g.won && !g.lost) {
        let m = g.hint()!
        if (!smart) {
          const all: [number, number][] = []
          for (let i = 0; i < ROWS * COLS; i++) for (const j of [i + 1, i + COLS]) if (j < ROWS * COLS && g.legal(i, j)) all.push([i, j])
          m = all[Math.floor(r() * all.length)]
        }
        g.swap(...m)
      }
      if (g.won) smart ? careful++ : random++
    }
  }
  console.log(`win rate: random moves ${Math.round((random / N) * 100)}%, best visible move ${Math.round((careful / N) * 100)}%`)
  assert.ok(random / N > 0.6 && careful / N > 0.9)
})

test('a rocket can be launched where it stands and costs one move', () => {
  const g = new Game(seeded(4))
  g.cells = board(quiet); g.cells[at(2, 3)] = { id: 5000, kind: ROCKET, row: true }
  const p = g.launch(at(2, 3))
  assert.ok(p && p[0].type === 'clear' && p[0].ids.length >= COLS)
  assert.equal(g.moves, START_MOVES - 1)
  assert.equal(g.launch(g.cells.findIndex((t) => t!.kind !== ROCKET)), null)
})
