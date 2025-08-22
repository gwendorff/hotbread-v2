import WaveSurfer from 'wavesurfer.js'

/**
 * WaveSurferService
 * Encapsulates creation/configuration of WaveSurfer v6.6.4
 * This module is framework-agnostic (no Vue imports) and exposes a simple API.
 */
export default class WaveSurferService {
  constructor(options = {}) {
    this.options = options
    this.ws = null
  }

  create(container, moreOptions = {}) {
    if (this.ws) this.destroy()
    const opts = {
      container,
      audioRate: 1.0,
      normalize: true,
      waveColor: '#186cb5',
      cursorColor: 'teal',
      progressColor: 'teal',
      height: 70,
      cursorWidth: 3,
      barWidth: 3,
      responsive: true,
      interact: false,
      ...this.options,
      ...moreOptions,
    }
    this.ws = WaveSurfer.create(opts)
    return this.ws
  }

  load(urlOrBlob) {
    if (!this.ws) throw new Error('WaveSurfer instance not created')
    if (urlOrBlob instanceof Blob) return this.ws.loadBlob(urlOrBlob)
    return this.ws.load(urlOrBlob)
  }

  play(start, end) {
    if (!this.ws) return
    this.ws.play(start, end)
  }

  pause() {
    if (!this.ws) return
    this.ws.pause()
  }

  setVolume(vol) {
    if (!this.ws) return
    this.ws.setVolume(vol)
  }

  setRate(rate) {
    if (!this.ws) return
    this.ws.setPlaybackRate(rate)
  }

  empty() {
    if (!this.ws) return
    if (typeof this.ws.empty === 'function') this.ws.empty()
  }

  on(event, cb) {
    if (!this.ws) return () => {}
    this.ws.on(event, cb)
    return () => this.ws.un(event, cb)
  }

  destroy() {
    if (this.ws) {
      this.ws.destroy()
      this.ws = null
    }
  }
}
