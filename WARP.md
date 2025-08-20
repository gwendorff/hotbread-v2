# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Hotbread-v2 is a Quasar-based Vue.js application for language learning focused on phonetic pronunciation training. The app features interactive audio waveforms, pronunciation exercises with IPA notation, and synchronized audio playback for language learning lessons.

## Architecture

### Framework & Stack
- **Framework**: Quasar Framework v2.16.0 with Vue 3
- **Build Tool**: Vite (via @quasar/app-vite)
- **Audio Processing**: WaveSurfer.js v6.6.4 for waveform visualization
- **Animation**: anime.js v4.1.3 for UI animations
- **Touch/Gesture**: HammerJS v2.0.8 for touch interactions
- **Data Sources**: Google Sheets API integration for lesson data

### Core Components Structure
- **Main App**: Single-page application with router-view structure
- **Layout**: `src/layouts/MainLayout.vue` - Standard Quasar layout with header, drawer, and page container
- **Primary Page**: `src/pages/Index.vue` - Main lesson interface with audio controls and interactive word buttons
- **Event System**: Custom event bus using mitt library (`src/services/event-bus.js`)
- **Lesson Data**: Static lesson definitions in `src/data/lessons.js` and dynamic Google Sheets integration

### Key Application Features
- **Audio Playback**: Dual-speed audio (normal/slow) with waveform visualization
- **Interactive Learning**: Button-based word selection with IPA phonetic notation
- **Lesson Navigation**: Previous/next lesson controls with progress tracking  
- **Google Sheets Integration**: Dynamic lesson loading from spreadsheets
- **Touch Controls**: Swipe gestures for navigation, hold-to-play functionality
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
- Audio files are located in `src/data/` directory
- The app supports both normal and slow-speed audio files (with "_SLOW" suffix)
- Waveform visualization requires proper audio timing data in lesson configurations

### Lesson Data Management
- Static lessons are defined in `src/data/lessons.js` with precise timing data
- Dynamic lessons load from Google Sheets using `google-spreadsheet` library
- Lesson structure includes: name, audio files, timing slices, and word definitions with IPA notation
- Google API credentials should be in `google-generated-creds.json.json` (excluded from git)

### Event System
The app uses a custom event bus for component communication:
- `EventBus.$emit(event, data)` - Emit events
- `EventBus.$on(event, callback)` - Listen to events  
- Key events: `musicTrackChanged`, `voiceTrackChanged`, `googleSheetLoaded`, `fileChosen`

### Audio Integration
- WaveSurfer.js handles waveform display and audio playback
- Audio timing is precisely coordinated with word highlighting
- Support for offset adjustments to sync audio with visual cues
- Volume controls for both voice track and background music

## File Structure Context

```
src/
├── data/           # Audio files and static lesson data
├── components/     # Reusable Vue components
├── layouts/        # Quasar layout components
├── pages/          # Route-based page components
├── router/         # Vue Router configuration
├── services/       # Utility services (event bus, etc.)
└── css/           # Global styles and Quasar variables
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

### External Dependencies
- Google Sheets API requires service account credentials
- Audio files should be properly formatted MP3 files
- Touch gestures work on both mouse and touch devices
