import parseLessonData from '@/services/data/LessonParser'
import lesson0 from '@/fixtures/lesson0.json'
import { useUiStore } from '@/stores/uiStore'
import { useLessonStore } from '@/stores/lessonStore'
import AirtableService from '@/services/data/AirtableService'
import { mapAirtableRecordsToRawRows, mapIndexRecordsToLessonList } from '@/services/data/airtableMapper'

const DATA_SOURCE = (import.meta.env.VITE_DATA_SOURCE || 'fixtures').toLowerCase()
const DEFAULT_AT_LESSON = import.meta.env.VITE_AIRTABLE_DEFAULT_LESSON || '2.14.1'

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

  function indexToAirtableTable(idx = 0) {
    if (idx === 0) return DEFAULT_AT_LESSON
    return DEFAULT_AT_LESSON // extensible a futuro
  }

  async function loadLessonByIndex(idx = 0) {
    if (DATA_SOURCE === 'airtable') {
      const table = indexToAirtableTable(idx)
      return await loadLessonFromAirtable(table)
    }
    ui.startLoading()
    try {
      const raw = await Promise.resolve(getFakeLessonByIndex(idx))
      const parsed = parseLessonData(raw)
      lessonStore.setLesson(parsed)
      return parsed
    } catch (e) {
      ui.setError(e?.message || 'Failed to load lesson')
      throw e
    } finally {
      ui.stopLoading()
    }
  }

  async function listLessons() {
    if (DATA_SOURCE !== 'airtable') return [{ id: 'lesson0', label: 'Lesson 0' }]
    try {
      const indexRecords = await AirtableService.listLessonsFromIndex()
      const list = mapIndexRecordsToLessonList(indexRecords)
      // si hay order, ordenar por order; si no, mantener orden del view tal como vino
      const ordered = list.some(x => x.order !== null)
        ? [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        : list
      return ordered.filter(x => x.active !== false)
    } catch (e) {
      console.warn('Failed to list lessons, using fallback:', e)
      return [{ id: DEFAULT_AT_LESSON, label: DEFAULT_AT_LESSON }]
    }
  }

  async function loadLessonFromAirtable(tableName) {
    ui.startLoading()
    try {
      const records = await AirtableService.getLessonRecordsByTable(tableName)
      const rawRows = mapAirtableRecordsToRawRows(records, { tableName })
      // TEMP: log raw rows to compare with fixtures structure
      try {
        // eslint-disable-next-line no-console
        console.log('[Airtable] Raw rows for parser (compare to fixtures):\n', JSON.stringify(rawRows, null, 2))
      } catch (_) {}
      const parsed = parseLessonData(rawRows)
      // TEMP: also log normalized just for visibility
      try {
        // eslint-disable-next-line no-console
        console.log('[Airtable] Current lesson (normalized):\n', JSON.stringify(parsed, null, 2))
      } catch (_) {}
      lessonStore.setLesson(parsed)
      return parsed
    } catch (e) {
      console.error('Airtable load failed, falling back to fixtures:', e)
      // Fallback a fixtures
      try {
        const raw = getFakeLessonByIndex(0)
        const parsed = parseLessonData(raw)
        lessonStore.setLesson(parsed)
        ui.$q?.notify?.({ type: 'warning', message: 'Airtable falló, usando datos locales', position: 'top-right' })
        return parsed
      } catch (_) {}
      ui.setError(e?.message || 'Failed to load lesson from Airtable')
      throw e
    } finally {
      ui.stopLoading()
    }
  }

  async function loadLessonById(id) {
    if (DATA_SOURCE === 'airtable') return await loadLessonFromAirtable(id)
    return await loadLessonByIndex(0)
  }

  return { loadLessonByIndex, loadLessonFromAirtable, listLessons, loadLessonById }
}
