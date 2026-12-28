import { useEffect, useRef } from 'react'
import { adjacent, COLS, Game, ROCKET, ROWS, START_MOVES, TILES_PER_REPAIR, type Phase, type Tile } from './game'

const NAMES = ['lantern', 'pocket watch', 'maple leaf', 'ticket', 'berry jar', 'hand bell']
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export type Score = { moves: number; repairs: number; toNext: number; won: boolean; lost: boolean; started: boolean }
export const FRESH: Score = { moves: START_MOVES, repairs: 0, toNext: TILES_PER_REPAIR, won: false, lost: false, started: false }

const label = (t: Tile, i: number) => `${t.kind === ROCKET ? 'rocket' : NAMES[t.kind]}, row ${Math.floor(i / COLS) + 1}, column ${(i % COLS) + 1}`

/** Draws the board and replays each move. The rules live in game.ts. */
export function Board({ active, extra, calm, onScore }: { active: boolean; extra: number; calm: boolean; onScore(s: Score): void }) {
  const box = useRef<HTMLDivElement>(null), game = useRef<Game>(null), live = useRef(active), given = useRef(0), wake = useRef(() => {})
  live.current = active

  useEffect(() => {
    // `extra` is the running total, so only the new part is added.
    if (game.current) game.current.moves += extra - given.current
    given.current = extra; wake.current()
  }, [extra])
  useEffect(() => wake.current(), [active])

  useEffect(() => {
    const grid = box.current!, g = (game.current = new Game()), els = new Map<number, HTMLButtonElement>()
    let busy = false, chosen = -1, focus = 0, idle = 0, gone = false, started = false, from: { id: number; x: number; y: number; used: boolean } | null = null
    let later: (() => void) | null = null // one move made while tiles still fall
    const speed = calm ? 0.3 : 1

    const index = (el: Element | null) => { const id = Number((el as HTMLElement | null)?.closest<HTMLElement>('.tile')?.dataset.id); return g.cells.findIndex((t) => t?.id === id) }
    const place = (el: HTMLElement, i: number) => { el.style.setProperty('--c', String(i % COLS)); el.style.setProperty('--r', String(Math.floor(i / COLS))) }
    const make = (t: Tile, i: number) => {
      const el = document.createElement('button')
      el.type = 'button'; el.className = 'tile'; el.dataset.id = String(t.id); el.tabIndex = -1
      const img = document.createElement('img')
      img.src = `/art/${t.kind === ROCKET ? 'rocket' : `t${t.kind}`}.webp`; img.alt = ''; img.draggable = false
      if (t.kind === ROCKET && t.row) img.className = 'flat'
      el.append(img); place(el, i); grid.append(el); els.set(t.id, el)
      return el
    }
    const relabel = () => g.cells.forEach((t, i) => {
      const el = els.get(t!.id)!
      el.setAttribute('aria-label', label(t!, i)); el.setAttribute('aria-pressed', String(i === chosen)); el.tabIndex = i === focus ? 0 : -1
    })
    // The rules finish a move at once, so the score waits until the tiles have caught up.
    let shown = FRESH
    const report = () => { shown = { moves: g.moves, repairs: g.repairs, toNext: TILES_PER_REPAIR - (g.cleared % TILES_PER_REPAIR), won: g.won, lost: g.lost, started }; onScore(shown) }
    const unhint = () => grid.querySelectorAll('.hint').forEach((e) => e.classList.remove('hint'))
    const nudge = () => {
      clearTimeout(idle); unhint()
      if (!live.current || g.won || g.lost) return
      idle = window.setTimeout(() => {
        const h = !busy && live.current ? g.hint() : null
        h?.forEach((i) => els.get(g.cells[i]!.id)?.classList.add('hint'))
      }, started ? 5000 : 1600)
    }
    const choose = (i: number) => {
      chosen = i
      grid.querySelectorAll('.on').forEach((e) => e.classList.remove('on'))
      if (i >= 0) els.get(g.cells[i]!.id)?.classList.add('on')
      relabel()
    }

    const play = (a: number, b: number) => {
      if (busy || a < 0 || b < 0) return
      unhint()
      const ea = els.get(g.cells[a]!.id)!, eb = els.get(g.cells[b]!.id)!
      choose(-1)
      const phases = g.swap(a, b)
      if (phases) { place(ea, b); place(eb, a); return void show(phases) }
      if (g.won || g.lost) return
      ea.classList.add('no'); eb.classList.add('no'); setTimeout(() => { ea.classList.remove('no'); eb.classList.remove('no') }, 320)
    }
    const launch = (i: number) => { unhint(); choose(-1); const phases = g.launch(i); if (phases) void show(phases, 0) }

    const show = async (phases: Phase[], first = 170) => {
      busy = true; started = true
      onScore({ ...shown, moves: g.moves, started })
      await wait(first * speed)
      let pace = speed
      for (const p of phases) {
        if (gone) return
        if (p.type === 'clear') {
          for (const r of p.rockets) {
            const beam = document.createElement('i')
            beam.className = r.row ? 'beam row' : 'beam col'; place(beam, r.at); grid.append(beam); setTimeout(() => beam.remove(), 420)
          }
          p.ids.forEach((id) => { const el = els.get(id); el?.classList.add('pop'); els.delete(id); setTimeout(() => el?.remove(), 260) })
          p.born.forEach((x) => make(x.tile, x.at).classList.add('born'))
          await wait(230 * pace)
        } else if (p.type === 'fall') {
          p.added.forEach((x) => { const el = make(x.tile, x.to); el.style.setProperty('--r', String(x.from)); void el.offsetWidth; place(el, x.to) })
          p.moved.forEach((m) => place(els.get(m.id)!, m.to))
          await wait(270 * pace); pace *= 0.86
        } else {
          const keep = new Set(p.cells.map((t) => t.id))
          els.forEach((el, id) => { if (!keep.has(id)) { el.remove(); els.delete(id) } })
          p.cells.forEach((t, i) => { const el = els.get(t.id); el ? place(el, i) : make(t, i) })
          await wait(350 * pace)
        }
      }
      busy = false
      if (gone) return
      relabel(); report()
      const go = later
      later = null; go?.(); nudge()
    }

    // Taps and swipes made while tiles fall are kept and played as soon as the board is still.
    const soon = (id: number, act: (i: number) => void) => {
      const run = () => { const i = g.cells.findIndex((t) => t?.id === id); if (i >= 0 && !g.won && !g.lost) act(i) }
      if (busy) later = run; else run()
    }
    const tileId = (e: Event) => Number((e.target as Element).closest<HTMLElement>('.tile')?.dataset.id ?? -1)
    const down = (e: PointerEvent) => {
      const id = tileId(e)
      if (id < 0 || !e.isPrimary) return
      from = { id, x: e.clientX, y: e.clientY, used: false }
      if (!busy) { focus = index(e.target as Element); nudge() }
    }
    const move = (e: PointerEvent) => {
      if (!from || from.used || !e.isPrimary) return
      const dx = e.clientX - from.x, dy = e.clientY - from.y, need = (grid.clientWidth / COLS) * 0.35
      if (Math.max(Math.abs(dx), Math.abs(dy)) < need) return
      from.used = true
      const x = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0, y = x ? 0 : Math.sign(dy)
      soon(from.id, (i) => { const c = (i % COLS) + x, r = Math.floor(i / COLS) + y; if (c >= 0 && c < COLS && r >= 0 && r < ROWS) play(i, r * COLS + c) })
    }
    const up = () => { const f = from; setTimeout(() => { if (from === f) from = null }, 60) }
    const click = (e: MouseEvent) => {
      if (from?.used) return
      const id = tileId(e)
      if (id < 0) return
      soon(id, (i) => {
        focus = i
        if (chosen === i) g.cells[i]!.kind === ROCKET ? launch(i) : choose(-1)
        else if (chosen < 0 && g.cells[i]!.kind === ROCKET) launch(i)
        else if (chosen >= 0 && adjacent(chosen, i)) play(chosen, i)
        else choose(i)
        nudge()
      })
    }
    const key = (e: KeyboardEvent) => {
      const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]
      if (!d) return
      e.preventDefault()
      if (busy) return
      const r = Math.floor(focus / COLS) + d[0], c = (focus % COLS) + d[1]
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return
      focus = r * COLS + c; relabel(); els.get(g.cells[focus]!.id)?.focus({ preventScroll: true })
    }

    g.cells.forEach((t, i) => make(t!, i))
    relabel(); report(); wake.current = () => { if (!busy) report(); nudge() }; nudge()
    grid.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    grid.addEventListener('click', click); grid.addEventListener('keydown', key)
    return () => {
      gone = true; clearTimeout(idle); wake.current = () => {}
      grid.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up)
      grid.removeEventListener('click', click); grid.removeEventListener('keydown', key); grid.replaceChildren()
    }
  }, [calm, onScore])

  return <div ref={box} className="grid" role="group" aria-label="Match three board. Use the arrow keys to move and Enter to pick two neighbours to swap." />
}
