import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useLessonStore } from '../../src/stores/lessonStore'

function makeLesson(wordCounts = [3, 2]) {
  return {
    name: 'Test',
    index: '0',
    voiceFile: 'a.mp3',
    slowVoiceFile: 'a_SLOW.mp3',
    hasHeader: false,
    slices: wordCounts.map(n => ({ header: false, msg: null, words: Array.from({ length: n }, (_, i) => ({ text: 'w'+i })) }))
  }
}

describe('lessonStore selection helpers', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('initializes sliceFlags on setLesson', () => {
    const store = useLessonStore()
    store.setLesson(makeLesson([2]))
    expect(store.sliceFlags.length).toBe(1)
    expect(store.sliceFlags[0].selected).toEqual([false, false])
    expect(store.sliceFlags[0].nextToPlay).toBe(-1)
  })

  it('toggleWordSelection and hasSelection work', () => {
    const store = useLessonStore()
    store.setLesson(makeLesson([3]))
    expect(store.hasSelection(0)).toBe(false)
    store.toggleWordSelection(0, 1)
    expect(store.hasSelection(0)).toBe(true)
    store.toggleWordSelection(0, 1)
    expect(store.hasSelection(0)).toBe(false)
  })

  it('getNextSelected finds next selected index with wraparound', () => {
    const store = useLessonStore()
    store.setLesson(makeLesson([4]))
    store.toggleWordSelection(0, 2)
    expect(store.getNextSelected(0, 0)).toBe(2)
    // wraparound
    expect(store.getNextSelected(0, 3)).toBe(2)
  })

  it('setNextToPlay sets value per slice', () => {
    const store = useLessonStore()
    store.setLesson(makeLesson([2]))
    store.setNextToPlay(0, 1)
    expect(store.sliceFlags[0].nextToPlay).toBe(1)
  })

  it('setWordOffset/getWordOffset override and default behavior', () => {
    const store = useLessonStore()
    // slow/normal defaults come from lesson words; use 2 words
    const lesson = makeLesson([2])
    // add timing defaults on mocked words
    lesson.slices[0].words[0].beginNormal = 0.1
    lesson.slices[0].words[0].endNormal = 0.5
    lesson.slices[0].words[0].offsetNormal = -0.02
    lesson.slices[0].words[0].beginSlow = 0.2
    lesson.slices[0].words[0].endSlow = 0.6
    lesson.slices[0].words[0].offsetSlow = -0.03

    lesson.slices[0].words[1].beginNormal = 0.6
    lesson.slices[0].words[1].endNormal = 1.0
    lesson.slices[0].words[1].offsetNormal = 0
    lesson.slices[0].words[1].beginSlow = 0.7
    lesson.slices[0].words[1].endSlow = 1.1
    lesson.slices[0].words[1].offsetSlow = 0

    store.setLesson(lesson)
    // default offsets
    expect(store.getWordOffset(0, 0, false)).toBe(-0.02)
    expect(store.getWordOffset(0, 0, true)).toBe(-0.03)
    expect(store.getWordOffset(0, 1, false)).toBe(0)

    // override word 0
    store.setWordOffset(0, 0, -0.1)
    expect(store.getWordOffset(0, 0, false)).toBe(-0.1)
    // clear override by setting non-number
    store.setWordOffset(0, 0, null)
    expect(store.getWordOffset(0, 0, false)).toBe(-0.02)
  })
})

