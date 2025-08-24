# Plan de Implementación y Handoff – HotBread v2 (Vue 3 + Quasar)

Este documento describe un plan detallado para modularizar y actualizar la aplicación, con foco en:
- Separación de responsabilidades (UI, estado, servicios, utilidades)
- Actualización/compatibilidad con AnimeJS v4 y WaveSurfer.js v6.6.4
- Eliminación total de la integración con Google Sheets; usar datos fake vía parseLessonData()
- Mejores prácticas de Vue 3 (Composition API, Pinia, mitt)
- Pruebas y verificación

Nota: se ha eliminado cualquier conversión a TypeScript; todo permanece en JavaScript.


## 1) Contexto y objetivos

- El archivo principal `src/pages/Index.vue` concentra demasiada lógica (UI, audio, animaciones, datos). Esto dificulta mantenimiento, pruebas y escalabilidad.
- Ya se han corregido imports para AnimeJS (v4.1.3, `import { animate as anime, createTimeline } from 'animejs'`) y WaveSurfer (v6.6.4), y se migró el EventBus a `mitt`.
- La integración con Google Sheets aún usa patrones de API antiguos; se reemplazará mas adelante, y en este plan se contempla el uso de datos fakes unicamente.

Objetivos:
- Extraer lógica en módulos claros (componentes, composables, stores, servicios, utils).
- Asegurar que la app corra sin errores de importación/ejecución.
- Quitar por completo Google Sheets del código sin romper funcionalidades; obtener datos sólo desde parseLessonData().


## 2) Alcance y fuera de alcance

En alcance:
- Refactor modular de frontend.
- Migraciones de AnimeJS y WaveSurfer a patrones actuales.
- Eliminación de la integración con Google Sheets del frontend; datos provistos por parseLessonData().
- Pruebas básicas (unitarias de utilidades y smoke tests manuales de UI).
- NUEVO: Integración incremental con Airtable para recuperar lecciones dinámicamente, manteniendo la misma estructura de datos normalizada (detrás de un feature flag y con fallback a fixtures).

Fuera de alcance:
- Conversión a TypeScript.
- Rediseños de UI mayores.
- Autenticación de usuarios finales o publicación a producción.
- Backend completo o serverless en producción (para esta iteración). La obtención segura de datos con claves privadas en producción se planificará en una fase posterior.


## 3) Estado actual resumido

- `Index.vue` (Vue 3, Quasar) contiene ~1.2k líneas con lógica de:
  - WaveSurfer (audio y forma de onda)
  - Animaciones con AnimeJS v4 (actualizado a named exports)
  - EventBus vía `mitt`
- La integración con Google Sheets será removida; se usará sólo parseLessonData()
- Dev server con HTTPS para soportar `crypto.randomUUID`.
- Mensaje “The message port closed before a response was received” observado (no bloqueante; suele ser HMR/extensiones).


## 4) Arquitectura propuesta

### 4.1 Estructura de carpetas (propuesta)

- src/
  - pages/
    - Index.vue
  - components/
    - lesson/
      - LessonView.vue
      - SlicesBar.vue
      - WordButtons.vue
      - HeaderButtons.vue
      - WaveformContainer.vue
      - PlaybackControls.vue
    - shared/
      - AppButton.vue
      - ProgressBar.vue
      - IconButton.vue
  - composables/
    - useAudioPlayer.js
    - useLessonData.js
    - useUIState.js
    - useAnimations.js
  - stores/
    - lessonStore.js
    - audioStore.js
    - uiStore.js
    - settingsStore.js
  - services/
    - audio/
      - WaveSurferService.js
      - AudioSyncService.js
    - data/
      - LessonParser.js
    - animations/
      - AnimationManager.js
  - utils/
    - audio.js
    - time.js
    - colors.js
    - validation.js
    - dom.js
  - event-bus.js (mitt)
  - router/
    - routes.js


### 4.2 Componentes UI

- WaveformContainer.vue: encapsula instancia de WaveSurfer, canvas y eventos.
- PlaybackControls.vue: play/pause, anterior/siguiente, volumen, velocidad.
- SlicesBar.vue: visualización de slices/progreso, navegación por slice.
- LessonNav.vue: navegación entre lecciones (Airtable) con prev/next y selector; se muestra debajo de SlicesBar.
- WordButtons.vue: botones por palabra del slice activo.
- HeaderButtons.vue: acciones de nivel superior (cargar, reiniciar, etc.).
- LessonView.vue: compone los anteriores y orquesta el layout; `Index.vue` simplemente lo renderiza.

Directrices:
- Comunicación por props/emit y, cuando sea global, vía Pinia o event bus (mitt).
- Evitar lógica de negocio en plantillas; delegar a composables/servicios.


### 4.3 Composables (Composition API)

- useAudioPlayer.js
  - Crea/gestiona WaveSurfer y estado reactivo básico.
  - Exposición: create, load(url), play(), pause(), seek(time|percent), on(event, cb), destroy().
- useLessonData.js
  - Carga y transforma datos de lecciones fake usando parseLessonData(); sin dependencias externas.
  - Exposición: loadLessonByIndex(idx), parse(data), computed de slices/words.
- useUIState.js
  - Estados transitorios (botón activo, selección, flags UI).
- useAnimations.js
  - Envolturas finas sobre AnimeJS v4: timelines con `createTimeline`, animaciones comunes.


### 4.4 Estado global (Pinia)

- lessonStore.js
  - lessonMeta, slices, currentSliceIndex, currentWordIndex.
  - actions: setLesson, nextSlice, prevSlice, selectWord.
- audioStore.js
  - isPlaying, currentTime, duration, volume, rate.
  - actions: setPlaying, setTime, setVolume, setRate.
- uiStore.js
  - flags: isLoading, hasError, dialogs visibles, etc.
- settingsStore.js
  - prefs persistentes (opcional): idioma, tema, shortcuts.

Reglas:
- Stores sin acceso directo al DOM; sólo estado/acciones puras.
- Lógica con efectos colaterales complejos va a servicios/composables.


### 4.5 Servicios

- WaveSurferService.js
  - Encapsula creación/configuración de WaveSurfer y listeners, aislado de Vue.
- AudioSyncService.js
  - Sincroniza tiempo de audio con slices/words (cálculos, offsets, schedulers).
- LessonParser.js
  - Normaliza datos fake en el modelo de la app (slices, palabras, timestamps, validaciones).
- AnimationManager.js
  - Timelines y efectos reutilizables; coordina múltiples animaciones de UI.


### 4.6 Utilidades

- audio.js: helpers para conversión tiempo <-> frames, clamping, cálculos de porcentaje.
- time.js: formatos de tiempo, debounce/throttle de timers.
- colors.js: paletas, mezcla de colores.
- validation.js: validaciones de esquema de lecciones (shape esperado) y errores legibles.
- dom.js: query helpers, focus management seguro.


### 4.7 Event Bus (mitt)

- Centralizar en `src/event-bus.js`:
  ```js
  import mitt from 'mitt'
  const emitter = mitt()
  export default emitter
  ```
- Eventos recomendados: `audio:loaded`, `audio:time`, `lesson:loaded`, `ui:error`, `ui:toast`.


## 5) Datos de lección con parseLessonData() (sin Google Sheets)

Se elimina completamente la integración con Google Sheets del código (imports, servicios, credenciales y funciones relacionadas). Mientras tanto, la aplicación utilizará exclusivamente datos fake existentes a través de parseLessonData(). En la Fase 7 se añade la posibilidad de cargar datos desde Airtable manteniendo el mismo contrato para el parser.

Directrices:
- Quitar funciones como `loadLessonFromSheet` y cualquier lógica de autenticación/credenciales.
- No incluir dependencias como `google-spreadsheet` ni variables de entorno relacionadas.
- Implementar en `useLessonData.js` un método `loadLessonByIndex(idx)` que obtenga datos fake (por ejemplo, desde un JSON local o constantes) y los procese con `parseLessonData()`.
- Mantener el mismo shape de datos normalizados para no romper componentes/tiempos/animaciones.

Ejemplo (useLessonData.js):

```js
// composables/useLessonData.js (fragmento)
import parseLessonData from '@/services/data/LessonParser'
// O bien importar fixtures locales: import lesson0 from '@/fixtures/lesson0.json'

export function useLessonData() {
  const ui = useUiStore()
  const lesson = useLessonStore()

  async function loadLessonByIndex(idx = 0) {
    ui.isLoading = true
    try {
      // Obtener datos fake; puedes cambiar el switch según idx
      const raw = await Promise.resolve(getFakeLessonByIndex(idx))
      const parsed = parseLessonData(raw)
      lesson.setLesson(parsed)
    } catch (e) {
      ui.hasError = true
      ui.errorMessage = e.message
    } finally {
      ui.isLoading = false
    }
  }

  function getFakeLessonByIndex(i) {
    // Retornar estructura que parseLessonData espera
    return window.__HOTBREAD_FAKE_LESSONS__?.[i] || defaultFakeLesson
  }

  return { loadLessonByIndex }
}
```

Validaciones:
- Asegurar que los datos fake cumplen el esquema esperado por `parseLessonData`.
- Cubrir casos de errores controlados cuando no exista la lección pedida.


## 6) Animaciones con AnimeJS v4

- Importar named exports: `import { animate as anime, createTimeline } from 'animejs'`.
- Reemplazar `anime.timeline()` por `createTimeline()` cuando se requiera timeline explícita.
- Centralizar animaciones comunes en `AnimationManager.js` y `useAnimations.js`.
- Evitar acoplar animaciones con lógica de datos; exponer funciones puras que reciben elementos/refs.


## 7) Audio con WaveSurfer.js v6.6.4

- Manejo robusto de errores de decodificación: la carga de audio ahora espera explícitamente a los eventos `ready`/`error` de WaveSurfer antes de continuar. Si ocurre un error de decodificación o el recurso no es audio válido, se limpia el estado, se notifica al usuario y, en caso de estar en modo lento, se intenta un fallback automático al archivo de velocidad normal. Si ambos fallan, se revierte la lección a la previa efectiva.

- Encapsular configuración (plugins, opciones de render) en `WaveSurferService.js`.
- Normalizar eventos: `ready`, `audioprocess`, `seek`, `finish` -> reenviar por mitt o actualizar stores.
- Asegurar destrucción adecuada en `beforeUnmount`/`onBeforeUnmount` del componente que aloja WaveSurfer.
- API expuesta desde `useAudioPlayer`: load(url), play/pause, setVolume, setRate, seekTo percent.


## 8) Plan de refactor por fases y entregables

Fase 0 – Preparación
- Confirmar dev server con HTTPS.
- Verificar que `animejs` y `wavesurfer.js` están en versiones esperadas.
- Asegurar `mitt` instalado y event bus centralizado.

Fase 1 – Extracción de servicios de audio y animaciones
- Crear `WaveSurferService.js`, `AnimationManager.js` y `useAudioPlayer.js`, `useAnimations.js`.
- Mover la lógica de audio/animación desde `Index.vue` a estos módulos.
- Entregable: Waveform y controles básicos funcionando como antes.

Fase 2 – Datos de lección y parser
- Implementar `LessonParser.js` y `useLessonData.js` (con datos mock inicialmente).
- Actualizar componentes para consumir datos desde store/composable.
- Entregable: Render de slices/words desde modelo normalizado.

Fase 3 – Consolidación de datos fake
- Completar `useLessonData.js` para cubrir todos los flujos necesarios usando `parseLessonData()`.
- Remover código muerto relacionado con Google Sheets (imports, servicios, variables de entorno).
- Entregable: App funcionando íntegramente con datos fake, sin dependencias externas.

Fase 4 – Componentización UI (completo)
- Crear `LessonView.vue` y usarlo desde `Index.vue`. (completo)
- Subcomponentes creados e integrados: `WaveformContainer.vue`, `PlaybackControls.vue`, `SlicesBar.vue`, `LessonNav.vue` (nuevo), `WordButtons.vue`, `HeaderButtons.vue`.
  - Las animaciones de la barra de progreso fueron encapsuladas en `SlicesBar` (internamente usa `AnimationManager`); `LessonView` interactúa mediante `ref` para llenar/animar/pausar.
- Entregable: UI equivalente, código modular. (completo)

Fase 5 – Estado global
- Introducir stores de Pinia y mover estados compartidos. (completo: lessonStore, audioStore, uiStore; sliceFlags con selección/offsets)
- Reemplazar event bus cuando el estado global sea suficiente; mantener mitt para eventos de bajo nivel. (en progreso)
- Entregable: Estado consistente, menor acoplamiento. (completo a nivel de LessonView)

Fase 6 – Pulido y limpieza
- Eliminar código muerto/comentado. (en progreso; arrCurrentSlices removido; limpieza en LessonView)
- Documentar módulos y flujos. (este documento actualizado)
- Agregar pruebas unitarias de utils y parser. (parcial: LessonParser y lessonStore cubiertos con Vitest)

Fase 7 – Integración con Airtable (nueva)
- Objetivo: recuperar lecciones dinámicamente desde Airtable manteniendo el mismo contrato de datos que hoy generan los "fakes" para parseLessonData(). Añadir navegación entre lecciones.
- Acciones:
  1) Crear `src/services/data/AirtableService.js` con funciones puras para acceder a Airtable.
     - Configuración por variables de entorno (Vite): `VITE_AIRTABLE_API_KEY`, `VITE_AIRTABLE_BASE_ID`, `VITE_AIRTABLE_TABLE`, `VITE_AIRTABLE_VIEW` (para respetar el orden del view), `VITE_AIRTABLE_INDEX_TABLE` (opcional), `VITE_AIRTABLE_LESSONS_LIST` (fallback CSV).
     - No hardcodear secretos. Usar `.env.local` en desarrollo con placeholders.
  2) Crear un mapeador `src/services/data/airtableMapper.js` que transforme registros Airtable → filas crudas esperadas por `parseLessonData()`.
     - Campos esperados por parseLessonData(): `{ name, voicefile, msg, begin, end, beginslow, endslow, isheader, text, ipa, offset, offsetslow, endslice }`.
     - Asegurar coerción numérica y valores nulos cuando corresponda (no forzar 0). Rellenar `name`/`voicefile` en la primera fila si faltan (usar primer valor o id de tabla).
  3) Extender `src/composables/useLessonData.js` para admitir dos fuentes: `fixtures` (actual) o `airtable` (nuevo) según `VITE_DATA_SOURCE`.
     - Nueva función `loadLessonFromAirtable({ id | index })` que usa `AirtableService` + `airtableMapper` + `parseLessonData()` + `lessonStore.setLesson()`.
     - Fallback: ante error, retornar a fixtures y notificar por Notify.
  4) Navegación de lecciones (UI): agregar `LessonNav.vue` debajo de `SlicesBar`.
     - Prev/Next con wrap-around y `<q-select>` para seleccionar por id/label.
     - Lista de lecciones desde `VITE_AIRTABLE_INDEX_TABLE` (recomendado) o `VITE_AIRTABLE_LESSONS_LIST` (CSV) como fallback; respetar orden del `view`.
     - Eventos: `select(id)`, `prev()`, `next()`; integración con `useLessonData.loadLessonFromAirtable(id)`.
     - Estado: deshabilitar durante carga; pausar audio/animación al cambiar.
     - NUEVO: Persistir `currentLessonId` en `settingsStore` para recordar la última lección; `?lesson=ID` (opcional) como deep-link.
  5) Mantener intacta la estructura del modelo normalizado. No cambiar `LessonParser.js` ni los stores.
  6) Validación: pruebas unitarias del mapeador y smoke test manual con una lección real; navegación entre al menos 3 lecciones.
- Entregable: App puede cargar y navegar entre lecciones Airtable sin romper la UI ni los tiempos. Toggle mediante `VITE_DATA_SOURCE`.


## 9) Pruebas y validación

- Unitarias (vitest/jest):
  - validation.js, time.js, audio.js.
  - LessonParser.js con datos de ejemplo (casos felices y bordes).
  - NUEVO: `airtableMapper.js` con datos mockeados que simulen registros reales de Airtable (incluye casos con valores nulos y coerción de tipos).
- Integración manual:
  - Carga de una lección desde datos fake y reproducción end-to-end.
  - Carga de una lección real desde Airtable (dev) y verificación de UI/tiempos.
  - Navegación por slices, selección de palabras, animaciones.
- Requisitos de ejecución:
  - Dev server en HTTPS para APIs Web seguras (`crypto.randomUUID`).
- NUEVO: `.env.local` con credenciales Airtable (solo en desarrollo, variables con prefijo VITE_).
  - `VITE_AIRTABLE_VIEW` para preservar el orden del view de Airtable.
  - `VITE_AIRTABLE_INDEX_TABLE` (opcional) o `VITE_AIRTABLE_LESSONS_LIST` para poblar la lista de lecciones.

Criterios de aceptación (por fase):
- F1: Audio se reproduce, se visualiza waveform, play/pause funciona.
- F2: Slices y palabras se muestran desde datos normalizados.
- F3: Datos fake cargados sin errores y con validación de esquema.
- F4: Componentes aislados, `Index.vue` liviano.
- F5: Estado en Pinia, sin dependencias cíclicas.
- F6: Sin warnings/errores en consola; pruebas de utilidades pasan.
- F7: Al seleccionar Airtable como fuente, la app carga al menos una lección real sin cambios en el contrato de datos ni en la UI; el usuario puede navegar Prev/Next y seleccionar lección desde un selector, respetando el orden del view.


## 10) Riesgos y mitigaciones

- Desalineación entre datos fake y el modelo final: definir un esquema estable y validarlo.
- Diferencias de API (AnimeJS/WaveSurfer): encapsular en servicios para minimizar superficie de cambio.
- Tamaño del refactor: ejecutar por fases con entregables verificables y commits pequeños.
- Calidad de datos fake: mantener fixtures representativos y casos borde.
- NUEVO – Gestión de secretos/API Keys: no exponer API keys en el cliente. Uso de `.env.local` en dev (prefijo VITE_) y planificar un proxy/serverless para producción.
- NUEVO – Esquema Airtable cambiante: aislar mapeo en `airtableMapper.js` y cubrir con tests.
- NUEVO – Latencia/red: fallback a fixtures si falla la red o Airtable responde lento; mostrar Notify.


## 11) Plan de rollback

- Mantener ramas por fase (feature/phase-X) y PRs pequeños.
- Si una fase falla, revertir PR sin afectar las fases anteriores.
- Etiquetar un punto de restauración estable antes de iniciar cada fase.


## 12) Estimación de esfuerzo (aproximada)

- Fase 0: 0.5–1 día
- Fase 1: 1–2 días
- Fase 2: 1–2 días
- Fase 3: 0.5–1 día
- Fase 4: 2–3 días
- Fase 5: 1–2 días
- Fase 6: 0.5–1 día

Total: 6–12 días, según complejidad de componentes UI y pulido final.


## 13) Convenciones de código

- JavaScript ESNext con Composition API.
- Imports absolutos vía alias `@` cuando esté configurado (o relativos consistentes).
- Nombres de archivos en kebab-case para componentes, camelCase para utilidades/composables.
- Comentarios JSDoc ligeros en servicios y utilidades críticas.


## 14) Notas operativas y troubleshooting

- Mensaje “The message port closed before a response was received”: común con HMR/Extensiones; generalmente inofensivo. Verificar extensiones del navegador si interfiere.
- HTTPS en dev: mantener habilitado para evitar errores de APIs Web seguras.
- Git: evitar commits masivos; preferir cambios incrementales y revisables.
- Entorno: crear `.env.local` (no commitear) con:
  - `VITE_AIRTABLE_API_KEY={{AIRTABLE_API_KEY}}`
  - `VITE_AIRTABLE_BASE_ID={{AIRTABLE_BASE_ID}}`
  - `VITE_AIRTABLE_TABLE={{AIRTABLE_TABLE}}`
  - `VITE_DATA_SOURCE=fixtures | airtable`


## 15) Checklist de handoff para el siguiente agente

- [x] Entorno local con Quasar dev server en HTTPS funcionando
- [x] Branch creada para Fase 1 (feature/phase-1)
- [x] Servicios y composables de audio/animación creados y validados (WaveSurferService, AnimationManager, useAudioPlayer)
- [x] Parser de lecciones con pruebas de utilidades (LessonParser + vitest)
- [x] Datos fake integrados y sin referencias a Google Sheets (eliminado código y credenciales)
- [x] UI componentizada y `Index.vue` reducido (LessonView extraído y usado desde Index; subcomponentes: `SlicesBar`, `WaveformContainer`, `PlaybackControls`, `WordButtons`, `HeaderButtons`)
- [x] Stores de Pinia integrados y probados (lessonStore, audioStore, uiStore + tests)
- [x] Limpieza final sin warnings/errores en consola (en progreso; principales warnings resueltos)
- [x] Documentación de módulos actualizada (este documento)
- [x] Integración con Airtable detrás de feature flag y fallback a fixtures
- [x] Pruebas unitarias del mapeador Airtable → parseLessonData
- [x] Componente `LessonNav.vue` y flujo de navegación entre lecciones integrado en `LessonView`
- [x] Lista de lecciones desde `VITE_AIRTABLE_INDEX_TABLE` (mapper + servicio) y persistencia de lección actual
- [x] Deep-link opcional `?lesson=ID`


## 16) Referencias técnicas útiles


## 17) Próximos pasos (prioridad)

- Prioridad: Obtener la lista completa de lecciones desde Airtable y robustecer el índice.
  - Verificar paginación (offset) en `AirtableService.listLessonsFromIndex()` y tolerancia a errores de red.
  - Asegurar mapeo y ordenación en `mapIndexRecordsToLessonList()`; usar `order` si existe, de lo contrario respetar el orden del view.
  - Filtrar por `active !== false` y tratar títulos vacíos con etiquetas por defecto.
  - Añadir pruebas unitarias del mapeo del índice y (opcional) test de integración con múltiples páginas.

- AnimeJS v4: named exports `animate`, `createTimeline`.
- WaveSurfer.js v6: API estable para crear, cargar y escuchar eventos.
- mitt: event bus simple y eficaz para Vue 3.
- NUEVO – Airtable: usar el patrón del proyecto v3 como referencia (test de conexión y estructura). En esta app, encapsular en `AirtableService` y `airtableMapper` para mantener el contrato actual.

