/** Word-search rules for the Mystic Expedition demo. A swipe joins neighbouring letters, corners included. */
export type Level = { id: number; title: string; region: string; grid: string[]; words: string[]; paths: Record<string, number[]>; bonus: string[] }

export const size = (l: Level) => l.grid.length
export const letter = (l: Level, i: number) => l.grid[Math.floor(i / size(l))][i % size(l)]
export const near = (l: Level, a: number, b: number) => {
  const n = size(l), dr = Math.abs(Math.floor(a / n) - Math.floor(b / n)), dc = Math.abs((a % n) - (b % n))
  return a !== b && dr <= 1 && dc <= 1
}

/** Adds a cell to the swipe. Going back one cell undoes it. */
export function extend(l: Level, path: number[], to: number): number[] {
  if (path.at(-1) === to) return path
  if (path.at(-2) === to) return path.slice(0, -1)
  if (!path.length) return [to]
  return path.includes(to) || !near(l, path.at(-1)!, to) ? path : [...path, to]
}

export function check(l: Level, path: number[], found: string[]): { word: string; kind: 'word' | 'bonus' | 'again' | 'none' } {
  const s = path.map((i) => letter(l, i)).join(''), r = [...s].reverse().join('')
  const hit = [...l.words, ...l.bonus].find((w) => w === s || w === r)
  if (!hit) return { word: s, kind: 'none' }
  return { word: hit, kind: found.includes(hit) ? 'again' : l.words.includes(hit) ? 'word' : 'bonus' }
}

/** What a tap does: next to the word it adds a letter, on the last letter it takes it back, elsewhere it starts again. */
export function tap(l: Level, path: number[], to: number): number[] {
  if (path.at(-1) === to) return path.slice(0, -1)
  const next = extend(l, path, to)
  return next === path ? [to] : next
}
