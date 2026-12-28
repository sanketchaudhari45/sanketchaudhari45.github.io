/** Scroll positions, in screen heights, shared by the 3D scene and the page. Kept apart so the page does not load three.js up front. */
export const CLOUDS_SHUT = 1.95, CLOUDS_OPEN = 2.75

export const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

export type Hero = {
  scroll(s: number): void
  pointer(x: number, y: number): void
  hit(x: number, y: number): 'train' | 'letter' | null
  tap(x: number, y: number): 'train' | 'letter' | null
  dispose(): void
}
