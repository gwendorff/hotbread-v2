import parseLessonData from '../services/data/LessonParser'
import lesson0 from '../fixtures/lesson0.json'

export default function useLessonData() {
  function getFakeLessonByIndex(idx = 0) {
    switch (idx) {
      case 0:
      default:
        return lesson0
    }
  }

  async function loadLessonByIndex(idx = 0) {
    const raw = await Promise.resolve(getFakeLessonByIndex(idx))
    const parsed = parseLessonData(raw)
    return parsed
  }

  return { loadLessonByIndex }
}
