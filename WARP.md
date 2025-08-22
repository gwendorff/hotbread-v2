# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Hotbread-v2 is a Quasar-based Vue 3 application for phonetic pronunciation training. It features interactive audio waveforms, IPA-based exercises, slice/word navigation, and synchronized audio playback. Lesson data is loaded from local fixtures and normalized via a LessonParser, and core state is managed with Pinia stores.

## Architecture

### Framework & Stack
- **Framework**: Quasar Framework v2.16.0 with Vue 3
- **Build Tool**: Vite (via @quasar/app-vite)
- **State Management**: Pinia (lesson/audio/ui stores)
- **Audio Processing**: WaveSurfer.js v6.6.4 for waveform visualization
- **Animation**: anime.js v4.1.3 for UI animations
- **Touch/Gesture**: HammerJS v2.0.8 for touch interactions
- **Testing**: Vitest for unit tests

### Core Components Structure
- **Main App**: Single-page application with router-view structure
- **Layout**: `src/layouts/MainLayout.vue` - Standard Quasar layout with header, drawer, and page container
- **Primary Page**: `src/pages/Index.vue` - Minimal container that renders the lesson view
- **Lesson View**: `src/components/lesson/LessonView.vue` - Main lesson interface with audio controls and interactive word buttons
- **Event System**: Custom event bus using mitt library (`src/services/event-bus.js`)
- **Lesson Data**: Local fixtures under `src/fixtures/` normalized by `src/services/data/LessonParser.js` via the `useLessonData` composable

### Key Application Features
- **Audio Playback**: Dual-speed audio (normal/slow) with waveform visualization
- **Interactive Learning**: Button-based word selection with IPA phonetic notation
- **Lesson Navigation**: Previous/next lesson controls with progress tracking
- **Selection/Offsets**: Word selection and per-word offset adjustments persisted via Pinia store helpers
- **Touch Controls**: Swipe gestures for navigation
- **Responsive Design**: Mobile-first design with fullscreen support

## Common Development Commands

### Package Manager
This project uses both npm and yarn. According to user preferences, use `uv` instead of pip for Python packages (if any).

### Development
```bash
# Install dependencies
npm install
# or
yarn

# Start development server with hot reload
quasar dev
# or
npm run dev

# Run unit tests
npm run test:unit

# Run unit tests in watch mode
npm run test:watch

# Build for production
quasar build
# or 
npm run build

# Lint code
npm run lint
# or
yarn lint
```

### Quasar CLI Commands
```bash
# Add Quasar mode (SPA, PWA, Electron, etc.)
quasar mode add <mode>

# Create component/page/layout
quasar new <type> <name>

# Prepare Quasar (usually runs automatically after install)
quasar prepare
```

## Development Workflow

### Audio & Media Files
- Audio files are referenced from Quasar statics (e.g., `statics/…`) and from lesson metadata
- The app supports both normal and slow-speed audio files (with "_SLOW" suffix)
- Waveform visualization uses precise timing data provided by the lesson model (per-slice and per-word begin/end)

### Lesson Data Management
- Lessons are provided via local fixtures in `src/fixtures/` (e.g., `lesson0.json`)
- `src/services/data/LessonParser.js` normalizes raw fixture rows into the app’s lesson model
- `src/composables/useLessonData.js` loads a fixture by index and calls `lessonStore.setLesson(parsed)`

### Event System
The app uses a custom event bus for component communication:
- `EventBus.$emit(event, data)` - Emit events
- `EventBus.$on(event, callback)` - Listen to events  
- Key events: `musicTrackChanged`, `voiceTrackChanged`, `lesson:loaded`, `fileChosen` (legacy `googleSheetLoaded` is used internally as a local load trigger)

### Audio Integration
- WaveSurfer.js handles waveform display and audio playback
- Audio timing is precisely coordinated with word highlighting
- Support for offset adjustments to sync audio with visual cues
- Volume controls for both voice track and background music

## File Structure Context

```
src/
├── components/
│   └── lesson/
│       └── LessonView.vue        # Main lesson UI
├── composables/
│   ├── useAudioPlayer.js         # WaveSurfer wrapper
│   └── useLessonData.js          # Loads fixtures and parses lesson
├── fixtures/
│   └── lesson0.json              # Example lesson data rows
├── pages/
│   └── Index.vue                 # Minimal container for LessonView
├── services/
│   ├── animations/AnimationManager.js
│   ├── data/LessonParser.js      # Normalizes lesson fixtures
│   └── event-bus.js              # mitt event bus
├── stores/
│   ├── audioStore.js
│   ├── lessonStore.js            # lessonMeta, slices, sliceFlags (selection/offsets)
│   └── uiStore.js
└── css/                          # Global styles and Quasar variables
```

## Configuration Notes

### Build Configuration
- `quasar.config.js` contains framework configuration
- Browser targets: ES2022, Firefox 115+, Chrome 115+, Safari 14+
- Vue Router mode set to 'hash' for broader compatibility
- Quasar plugins: Notify for user notifications

### Development Tools
- ESLint configured with Vue and Quasar-specific rules
- PostCSS with Autoprefixer for CSS processing
- Vite dev server with disabled auto-opening
- TypeScript JSDoc configuration for better IDE support

### State Stores (Pinia) Overview
- lessonStore (src/stores/lessonStore.js)
  - State: lessonMeta, slices, currentSliceIndex, currentWordIndex, sliceFlags { selected[], offsets[], nextToPlay }
  - Actions: setLesson, nextSlice, prevSlice, selectWord, toggleWordSelection, hasSelection, getNextSelected, setNextToPlay, setWordOffset, getWordOffset
- audioStore (src/stores/audioStore.js)
  - State: isPlaying, currentTime, duration, volume, rate
  - Actions: setPlaying, setTime, setDuration, setVolume, setRate
- uiStore (src/stores/uiStore.js)
  - State: isLoading, hasError, errorMessage, dialogs, selectedWordOffset
  - Actions: startLoading, stopLoading, setError, clearError, setSelectedWordOffset

### External Dependencies
- No external data-source credentials are required; lessons load from local fixtures
- Audio files should be properly formatted MP3 files
- Touch gestures work on both mouse and touch devices
