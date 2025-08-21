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
})

