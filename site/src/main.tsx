import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'
import './scenes.css'

/** A dropped connection should not leave a hole in the page, so a failed picture hides and tries again. */
const tries = new WeakMap<HTMLImageElement, number>()
addEventListener('error', ({ target: img }) => {
  if (!(img instanceof HTMLImageElement)) return
  const n = tries.get(img) ?? 0, src = img.src
  img.style.visibility = 'hidden'
  if (n >= 6) return
  tries.set(img, n + 1)
  setTimeout(() => { if (img.src === src) img.src = `${src.split('?')[0]}?try=${n + 1}` }, 800 * 2 ** n)
}, true)
addEventListener('load', ({ target: img }) => { if (img instanceof HTMLImageElement && tries.delete(img)) img.style.visibility = '' }, true)

createRoot(document.getElementById('root')!).render(<App />)
