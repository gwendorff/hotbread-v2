import WaveSurferService from '../services/audio/WaveSurferService'

/**
 * useAudioPlayer
 * Minimal wrapper to manage a WaveSurferService instance from components
 */
export default function useAudioPlayer() {
  const service = new WaveSurferService()

  function create(container, options = {}) {
    return service.create(container, options)
  }

  function load(urlOrBlob) {
    return service.load(urlOrBlob)
  }

  function play(start, end) {
    return service.play(start, end)
  }

  function pause() {
    return service.pause()
  }

  function setVolume(v) {
    return service.setVolume(v)
  }

  function setRate(r) {
    return service.setRate(r)
  }

  function on(event, cb) {
    return service.on(event, cb)
  }

  function empty() {
    return service.empty()
  }

  function destroy() {
    return service.destroy()
  }

  return { create, load, play, pause, setVolume, setRate, on, empty, destroy }
}
