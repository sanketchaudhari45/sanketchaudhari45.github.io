/** Match-3 rules for the Maplewick demo. No DOM here, so it can be tested and played by a bot. */
export const COLS = 7, ROWS = 6, KINDS = 5, ROCKET = 9
export const START_MOVES = 14, TILES_PER_REPAIR = 11, REPAIRS = 5

export type Tile = { id: number; kind: number; row?: boolean }
export type Cell = Tile | null
export type Phase =
  | { type: 'clear'; ids: number[]; rockets: { at: number; row: boolean }[]; born: { at: number; tile: Tile }[] }
  | { type: 'fall'; moved: { id: number; to: number }[]; added: { tile: Tile; to: number; from: number }[] }
  | { type: 'shuffle'; cells: Tile[] }

export const at = (r: number, c: number) => r * COLS + c
const rc = (i: number) => [Math.floor(i / COLS), i % COLS] as const
export const adjacent = (a: number, b: number) => {
  const [r1, c1] = rc(a), [r2, c2] = rc(b)
  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1
}

const LINES = [
  ...Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => at(r, c))),
  ...Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => at(r, c))),
]

/** Runs of three or more equal tiles. Rockets never match by colour. */
export function runs(cells: Cell[]): number[][] {
  const out: number[][] = []
  for (const line of LINES) {
    let s = 0
    for (let i = 1; i <= line.length; i++) {
      const a = cells[line[s]], b = i < line.length ? cells[line[i]] : null
      if (a && b && a.kind === b.kind && a.kind !== ROCKET) continue
      if (i - s >= 3 && a) out.push(line.slice(s, i))
      s = i
    }
  }
  return out
}

export class Game {
  cells: Cell[] = []
  moves = START_MOVES
  cleared = 0
  private nextId = 1
  private rnd: () => number

  constructor(rnd: () => number = Math.random) {
    this.rnd = rnd
    this.deal()
  }

  get repairs() { return Math.min(REPAIRS, Math.floor(this.cleared / TILES_PER_REPAIR)) }
  get won() { return this.repairs >= REPAIRS }
  get lost() { return !this.won && this.moves <= 0 }

  private tile(kind = Math.floor(this.rnd() * KINDS)): Tile { return { id: this.nextId++, kind } }

  private deal() {
    do {
      this.cells = []
      for (let i = 0; i < ROWS * COLS; i++) {
        let t = this.tile()
        const [r, c] = rc(i)
        const same = (a: number, b: number) => this.cells[a]?.kind === t.kind && this.cells[b]?.kind === t.kind
        while ((c > 1 && same(i - 1, i - 2)) || (r > 1 && same(i - COLS, i - 2 * COLS))) t = this.tile()
        this.cells.push(t)
      }
    } while (!this.hint())
  }

  private swapCells(a: number, b: number) { [this.cells[a], this.cells[b]] = [this.cells[b], this.cells[a]] }

  legal(a: number, b: number): boolean {
    if (!adjacent(a, b) || !this.cells[a] || !this.cells[b]) return false
    if (this.cells[a]!.kind === ROCKET || this.cells[b]!.kind === ROCKET) return true
    this.swapCells(a, b)
    const ok = runs(this.cells).length > 0
    this.swapCells(a, b)
    return ok
  }

  /** The best available swap, or null when the board is stuck. */
  hint(): [number, number] | null {
    let best: [number, number] | null = null, top = 0
    for (let i = 0; i < this.cells.length; i++) {
      const [r, c] = rc(i)
      for (const j of [c + 1 < COLS ? i + 1 : -1, r + 1 < ROWS ? i + COLS : -1]) {
        if (j < 0 || !this.legal(i, j)) continue
        let score = 3
        if (this.cells[i]!.kind === ROCKET || this.cells[j]!.kind === ROCKET) score = 6
        else { this.swapCells(i, j); score = new Set(runs(this.cells).flat()).size; this.swapCells(i, j) }
        if (score > top) { top = score; best = [i, j] }
      }
    }
    return best
  }

  /** Plays one move and returns every phase, so the view only has to replay them. Null means the swap is not allowed. */
  swap(a: number, b: number): Phase[] | null {
    if (this.won || this.lost || !this.legal(a, b)) return null
    this.swapCells(a, b)
    return this.settle([a, b].filter((i) => this.cells[i]?.kind === ROCKET), [a, b])
  }

  /** Launches a rocket where it stands. Costs one move. */
  launch(i: number): Phase[] | null {
    return this.won || this.lost || this.cells[i]?.kind !== ROCKET ? null : this.settle([i], [i])
  }

  private settle(fired: number[], focus: number[]): Phase[] {
    this.moves--
    const phases: Phase[] = []
    for (;;) {
      const found = runs(this.cells)
      if (!found.length && !fired.length) break
      phases.push(this.clear(found, fired, focus), this.fall())
      fired = []
      focus = []
    }
    if (!this.won && !this.hint()) phases.push(this.shuffle())
    return phases
  }

  private clear(found: number[][], fired: number[], focus: number[]): Phase {
    const gone = new Set(found.flat())
    const rockets: { at: number; row: boolean }[] = []
    const queue = [...fired], seen = new Set<number>()
    while (queue.length) {
      const i = queue.pop()!
      if (seen.has(i)) continue
      seen.add(i)
      const [r, c] = rc(i), row = this.cells[i]?.row ?? true
      rockets.push({ at: i, row })
      const line = row ? Array.from({ length: COLS }, (_, x) => at(r, x)) : Array.from({ length: ROWS }, (_, y) => at(y, c))
      for (const j of line) {
        gone.add(j)
        if (this.cells[j]?.kind === ROCKET) queue.push(j)
      }
    }
    const born: { at: number; tile: Tile }[] = []
    for (const run of found) {
      if (run.length < 4) continue
      const spot = run.find((i) => focus.includes(i)) ?? run[1]
      if (born.some((b) => b.at === spot)) continue
      born.push({ at: spot, tile: { ...this.tile(ROCKET), row: run[1] - run[0] === 1 } })
    }
    const ids = [...gone].filter((i) => this.cells[i]).map((i) => this.cells[i]!.id)
    for (const i of gone) this.cells[i] = null
    for (const b of born) this.cells[b.at] = b.tile
    this.cleared += ids.length
    return { type: 'clear', ids, rockets, born }
  }

  private fall(): Phase {
    const moved: { id: number; to: number }[] = [], added: { tile: Tile; to: number; from: number }[] = []
    for (let c = 0; c < COLS; c++) {
      let w = ROWS - 1
      for (let r = ROWS - 1; r >= 0; r--) {
        const t = this.cells[at(r, c)]
        if (!t) continue
        if (w !== r) { this.cells[at(w, c)] = t; this.cells[at(r, c)] = null; moved.push({ id: t.id, to: at(w, c) }) }
        w--
      }
      for (let r = w; r >= 0; r--) {
        const t = this.tile()
        this.cells[at(r, c)] = t
        added.push({ tile: t, to: at(r, c), from: r - w - 1 })
      }
    }
    return { type: 'fall', moved, added }
  }

  private shuffle(): Phase {
    const tiles = this.cells as Tile[]
    for (let n = 0; n < 200; n++) {
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(this.rnd() * (i + 1));
        [tiles[i], tiles[j]] = [tiles[j], tiles[i]]
      }
      if (!runs(tiles).length && this.hint()) return { type: 'shuffle', cells: [...tiles] }
    }
    this.deal()
    return { type: 'shuffle', cells: [...(this.cells as Tile[])] }
  }
}
