# Handoff – HotBread v2

This document summarizes the current state of the project, key technical decisions, and the next task for the incoming engineer.

## Project status (as of now)

- Stack: Vue 3 + Quasar v2, Pinia, Vite, Vitest.
- Audio: WaveSurfer.js v6.6.4 (encapsulated by src/services/audio/WaveSurferService.js and used via src/composables/useAudioPlayer.js).
- Animation: anime.js v4 with named exports; progress bar animations encapsulated in src/services/animations/AnimationManager.js and used by SlicesBar.vue.
- Event bus: mitt (src/services/event-bus.js).
- Data loading:
  - Fixtures: via src/composables/useLessonData.js and src/services/data/LessonParser.js.
  - Airtable: integrated behind VITE_DATA_SOURCE=airtable using src/services/data/AirtableService.js and src/services/data/airtableMapper.js, then normalized by LessonParser.
- Lesson navigation: LessonNav.vue added; settingsStore persists lastLessonId; deep-link with ?lesson=ID supported; list fetched from VITE_AIRTABLE_INDEX_TABLE or fallback CSV.
- Audio robustness: loadLessonAudio now awaits WaveSurfer ready/error; on decode error or non-audio content it cleans state and falls back from slow to normal when applicable; if both fail it reverts to the previous lesson and notifies.
- Aliases: @ resolves to src in both Quasar/Vite and Vitest; tests updated to use @ imports.
- Unit tests: green (LessonParser, lessonStore, airtableMapper). See `npm run test:unit`.

## Important files and directories

- src/components/lesson/LessonView.vue – main orchestration for lesson UI, audio control, and lesson navigation.
- src/composables/useLessonData.js – switches between fixtures and Airtable source, sets the lesson into lessonStore.
- src/services/data/airtableMapper.js – transforms Airtable REST records to raw rows for LessonParser.
- src/services/data/LessonParser.js – normalizes raw rows into the canonical lesson model.
- src/stores/* – Pinia stores (lesson, audio, settings, ui).
- docs/implementation-plan.md – the living plan; updated and accurate.

## Environment

Ensure a `.env.local` (not committed) with development values like:
- VITE_DATA_SOURCE=airtable | fixtures
- VITE_AIRTABLE_API_KEY={{AIRTABLE_API_KEY}}
- VITE_AIRTABLE_BASE_ID={{AIRTABLE_BASE_ID}}
- VITE_AIRTABLE_VIEW=Grid view (or your view)
- VITE_AIRTABLE_INDEX_TABLE={{INDEX_TABLE_NAME}} (optional but recommended)
- VITE_AIRTABLE_LESSONS_LIST="id1,id2,..." (fallback if no index table)
- VITE_AIRTABLE_DEFAULT_LESSON={{TABLE_ID}} (used as initial selection)

Audio files should exist under public/statics/ and match the names the parser constructs:
- voiceFile: <base>.mp3
- slowVoiceFile: <base>_SLOW.mp3

## Commands
- Dev: quasar dev
- Tests: npm run test:unit
- Build: quasar build
- Lint: npm run lint

## Known considerations
- If a slow audio file is missing or decodes with error, the system automatically falls back to normal audio. If that also fails, it reverts to the prior lesson and notifies the user.
- Router is in hash mode; deep-links are supported via query parameter (?lesson=ID).

## Next task for the incoming agent

Priority: Obtener la lista completa de lecciones desde Airtable y robustecer el índice.

Objetivo: Garantizar que la app recupere y muestre un índice completo y ordenado de lecciones desde Airtable, respetando el orden del view o el campo `order`, filtrando por `active`, y tolerando paginación/offsets.

Alcance propuesto:
1) Revisión/robustecimiento de listLessons():
   - Confirmar que `AirtableService.listLessonsFromIndex()` recorre todas las páginas (offset) del view (ya implementado en fetchAllRecords con loop de offset; verificar límites y errores).
   - Mapear con `mapIndexRecordsToLessonList()` asegurando campos: `table` (id), `title`, `active`, `order`.
   - Ordenar por `order` si está presente; si no, respetar el orden del view.
   - Filtrar `active !== false` (as-is) y validar que no se excluyan lecciones esperadas.
2) UX de la lista:
   - Mostrar total de lecciones y estado de carga.
   - Manejar estado vacío con mensaje/notify y fallback a CSV si no hay index table.
3) Pruebas:
   - Unit test del mapeo del índice (casos: sin order, con order, active false, títulos vacíos).
   - (Opcional) Test de integración simulando múltiples páginas (offset) con fixtures mock.
4) Documentación:
   - Documentar variables de entorno relevantes para el índice (`VITE_AIRTABLE_INDEX_TABLE`, `VITE_AIRTABLE_VIEW`, `VITE_AIRTABLE_LESSONS_LIST`).

Definition of done:
- listLessons() retorna el set completo y ordenado de lecciones, con filtrado por `active`.
- UI muestra la lista completa y permite navegación consistente.
- Pruebas en verde; se agregan unit tests para el index mapper.
- Documentación actualizada (docs/implementation-plan.md y este handoff).

## Quick checklist
- [ ] Validar paginación y robustecer `AirtableService.listLessonsFromIndex()` si fuera necesario
- [ ] Confirmar ordenación/filtrado en `mapIndexRecordsToLessonList()` y `useLessonData.listLessons()`
- [ ] Añadir unit tests del index mapper (orden/active/título)
- [ ] Actualizar docs y ejecutar npm run test:unit

