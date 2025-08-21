import { defineStore } from 'pinia'

export const useAudioStore = defineStore('audio', {
  state: () => ({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 1,
    rate: 1,
  }),
  actions: {
    setPlaying(v) { this.isPlaying = !!v },
    setTime(t) { this.currentTime = t },
    setDuration(d) { this.duration = d },
    setVolume(v) { this.volume = v },
    setRate(r) { this.rate = r },
  }
})
