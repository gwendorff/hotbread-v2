import { describe, it, expect } from 'vitest'
import parseLessonData from '../../src/services/data/LessonParser'
import fixture from '../../src/fixtures/lesson0.json'

describe('LessonParser', () => {
  it('parses fixture into normalized lesson model', () => {
    const lesson = parseLessonData(fixture)
    expect(lesson).toBeTruthy()
    expect(lesson.slices.length).toBeGreaterThan(0)
    expect(typeof lesson.hasHeader).toBe('boolean')
    // Check first slice message and times
    const msgSlice = lesson.slices[0]
    expect(msgSlice.msg).toBeTypeOf('string')
    expect(msgSlice.beginNormal).toBeDefined()
    expect(msgSlice.endNormal).toBeDefined()
    // Find a slice with words and ensure word timing fields exist
    const wordSlice = lesson.slices.find(s => Array.isArray(s.words) && s.words.length > 0)
    expect(wordSlice).toBeTruthy()
    const w = wordSlice.words[0]
    expect(w.text).toBeTruthy()
    expect(w.beginNormal).toBeDefined()
    expect(w.endNormal).toBeDefined()
    expect(w.beginSlow).toBeDefined()
    expect(w.endSlow).toBeDefined()
  })
})

