import { animate } from 'animejs'

/**
 * AnimationManager
 * Centralized progress bar animations using AnimeJS v4 named exports
 */
export default class AnimationManager {
  constructor() {
    this.current = null
  }

  // Fills the previous bar immediately to 100%
  fillPrevBar(navRootEl, index) {
    if (!navRootEl || index <= 0) return
    const prev = navRootEl.querySelectorAll('nav > div')[index - 1]?.children?.[0]
    if (!prev) return
    if (this.current && typeof this.current.pause === 'function') this.current.pause()
    animate(prev, { ease: 'linear', width: '100%', duration: 0 })
  }

  // Animates target bar from 0% to 100%
  playBar(navRootEl, index, durationMs) {
    const target = navRootEl.querySelectorAll('nav > div')[index]?.children?.[0]
    if (!target) return
    if (this.current && typeof this.current.pause === 'function') this.current.pause()
    this.current = animate(target, { ease: 'linear', width: ['0%', '100%'], duration: durationMs })
    return this.current
  }

  pause() {
    if (this.current && typeof this.current.pause === 'function') this.current.pause()
  }
}
