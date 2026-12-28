// Copies a few real levels out of the Mystic Expedition source, so the demo plays the same boards as the app.
import { writeFile } from 'node:fs/promises'
import { REGIONS } from 'file:///D:/Ai%20Agent/Mystic%20expediation%20Game/src/config/levels.js'
const all = REGIONS.flatMap((r) => r.levels.map((l) => ({ ...l, region: r.name })))
const out = [1, 7, 45].map((id) => all.find((l) => l.id === id)).map((l) => ({ id: l.id, title: l.title, region: l.region, grid: l.grid.map((r) => r.join('')), words: l.words, paths: Object.fromEntries(l.words.map((w) => [w, l.wordPaths[w].map((p) => p.r * l.gridSize + p.c)])), bonus: l.bonusWords ?? [] }))
await writeFile(new URL('../src/mystic.json', import.meta.url), JSON.stringify(out))
console.log(JSON.stringify(out[0]))
