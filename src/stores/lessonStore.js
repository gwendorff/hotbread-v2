import { defineStore } from 'pinia'

export const useLessonStore = defineStore('lesson', {
  state: () => ({
    lessonMeta: null,
    slices: [],
    currentSliceIndex: 0,
    currentWordIndex: 0,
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
  }
})
