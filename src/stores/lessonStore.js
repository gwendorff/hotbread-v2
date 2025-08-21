import { defineStore } from 'pinia'

export const useLessonStore = defineStore('lesson', {
  state: () => ({
    lessonMeta: null,
    slices: [],
    currentSliceIndex: 0,
    currentWordIndex: 0,
    // Per-slice UI flags (selection, nextToPlay)
    sliceFlags: []
  }),
  actions: {
    setLesson(lesson) {
      this.lessonMeta = {
        name: lesson.name,
        index: lesson.index,
        voiceFile: lesson.voiceFile,
        slowVoiceFile: lesson.slowVoiceFile,
        hasHeader: lesson.hasHeader,
      }
      this.slices = Array.isArray(lesson.slices) ? lesson.slices : []
      this.currentSliceIndex = 0
      this.currentWordIndex = 0
      // Initialize flags for each slice
      this.sliceFlags = this.slices.map(s => ({
        // boolean[] of per-word selection; default all false
        selected: Array.isArray(s.words) ? s.words.map(() => false) : [],
        // Optional override offsets per word (user-adjusted). null means use lesson default
        offsets: Array.isArray(s.words) ? s.words.map(() => null) : [],
        // computed-like helper storage
        nextToPlay: -1
      }))
    },
    nextSlice() {
      if (this.slices.length === 0) return
      this.currentSliceIndex = (this.currentSliceIndex + 1) % this.slices.length
      this.currentWordIndex = 0
    },
    prevSlice() {
      if (this.slices.length === 0) return
      this.currentSliceIndex = (this.currentSliceIndex - 1 + this.slices.length) % this.slices.length
      this.currentWordIndex = 0
    },
    selectWord(idx) {
      this.currentWordIndex = idx
    },
    // Toggle selection for a word within a slice
    toggleWordSelection(sliceIdx, wordIdx) {
      if (!Array.isArray(this.sliceFlags)) this.sliceFlags = []
      if (!this.sliceFlags[sliceIdx]) {
        const wordsLen = Array.isArray(this.slices?.[sliceIdx]?.words) ? this.slices[sliceIdx].words.length : 0
        this.sliceFlags[sliceIdx] = { selected: Array.from({ length: wordsLen }, () => false), nextToPlay: -1 }
      }
      const flags = this.sliceFlags[sliceIdx]
      if (!Array.isArray(flags.selected)) {
        const wordsLen = Array.isArray(this.slices?.[sliceIdx]?.words) ? this.slices[sliceIdx].words.length : 0
        flags.selected = Array.from({ length: wordsLen }, () => false)
      }
      if (wordIdx >= 0 && wordIdx < flags.selected.length) {
        flags.selected[wordIdx] = !flags.selected[wordIdx]
      }
    },
    // Returns true if there is any selection for a given slice
    hasSelection(sliceIdx) {
      const flags = this.sliceFlags?.[sliceIdx]
      if (!flags || !Array.isArray(flags.selected)) return false
      return flags.selected.some(Boolean)
    },
    // Returns the next selected word index from a starting index; -1 if none
    getNextSelected(sliceIdx, fromIdx = 0) {
      const flags = this.sliceFlags?.[sliceIdx]
      const words = this.slices?.[sliceIdx]?.words
      if (!flags || !Array.isArray(flags.selected) || !Array.isArray(words) || words.length === 0) return -1
      const len = words.length
      const start = Math.max(0, Math.min(fromIdx, len - 1))
      for (let i = start; i < len; i++) {
        if (flags.selected[i]) return i
      }
      for (let i = 0; i < start; i++) {
        if (flags.selected[i]) return i
      }
      return -1
    },
    // Set the next word to play for a slice (used by scheduler)
    setNextToPlay(sliceIdx, wordIdx) {
      if (!Array.isArray(this.sliceFlags)) this.sliceFlags = []
      if (!this.sliceFlags[sliceIdx]) {
        const wordsLen = Array.isArray(this.slices?.[sliceIdx]?.words) ? this.slices[sliceIdx].words.length : 0
        this.sliceFlags[sliceIdx] = { selected: Array.from({ length: wordsLen }, () => false), offsets: Array.from({ length: wordsLen }, () => null), nextToPlay: -1 }
      }
      this.sliceFlags[sliceIdx].nextToPlay = typeof wordIdx === 'number' ? wordIdx : -1
    },
    // Set user-adjusted per-word offset (seconds, negative to advance)
    setWordOffset(sliceIdx, wordIdx, value) {
      if (!Array.isArray(this.sliceFlags)) this.sliceFlags = []
      const wordsLen = Array.isArray(this.slices?.[sliceIdx]?.words) ? this.slices[sliceIdx].words.length : 0
      if (!this.sliceFlags[sliceIdx]) {
        this.sliceFlags[sliceIdx] = { selected: Array.from({ length: wordsLen }, () => false), offsets: Array.from({ length: wordsLen }, () => null), nextToPlay: -1 }
      }
      const flags = this.sliceFlags[sliceIdx]
      if (!Array.isArray(flags.offsets) || flags.offsets.length !== wordsLen) {
        flags.offsets = Array.from({ length: wordsLen }, () => null)
      }
      if (wordIdx >= 0 && wordIdx < wordsLen) {
        flags.offsets[wordIdx] = typeof value === 'number' ? value : null
      }
    },
    // Get effective per-word offset; returns override if set, else lesson default per mode
    getWordOffset(sliceIdx, wordIdx, slowVoice = false) {
      const flags = this.sliceFlags?.[sliceIdx]
      const words = this.slices?.[sliceIdx]?.words
      if (!Array.isArray(words) || wordIdx < 0 || wordIdx >= words.length) return 0
      const override = flags && Array.isArray(flags.offsets) ? flags.offsets[wordIdx] : null
      if (typeof override === 'number') return override
      const w = words[wordIdx]
      return slowVoice ? (w.offsetSlow ?? 0) : (w.offsetNormal ?? 0)
    }
  }
})
