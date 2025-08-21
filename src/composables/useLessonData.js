import parseLessonData from '../services/data/LessonParser'
import lesson0 from '../fixtures/lesson0.json'
import { useUiStore } from '../stores/uiStore'
import { useLessonStore } from '../stores/lessonStore'

export default function useLessonData() {
  const ui = useUiStore()
  const lessonStore = useLessonStore()

  function getFakeLessonByIndex(idx = 0) {
    switch (idx) {
      case 0:
      default:
        return lesson0
    }
  }

  async function loadLessonByIndex(idx = 0) {
    ui.startLoading()
    try {
      const raw = await Promise.resolve(getFakeLessonByIndex(idx))
      const parsed = parseLessonData(raw)
      // Persist in store for global access
      lessonStore.setLesson(parsed)
      return parsed
    } catch (e) {
      ui.setError(e?.message || 'Failed to load lesson')
      throw e
    } finally {
      ui.stopLoading()
    }
  }

  return { loadLessonByIndex }
}
