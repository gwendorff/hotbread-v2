<template>
  <q-page class style="padding-top: 1px;">
    <!-- Progress bar for slices -->
    <SlicesBar ref="slicesBar" :length="slicesBar.length" />

    <!-- Lesson navigation (Airtable only) -->
    <LessonNav
      v-if="showLessonNav"
      :visible="showLessonNav"
      :lessons="lessonsList"
      :current-id="currentLessonId"
      :loading="isLessonsLoading"
      @prev="onPrevLesson"
      @next="onNextLesson"
      @select="onSelectLesson"
    />

    <!-- Waveform container -->
    <WaveformContainer />

    <!-- Lesson content -->
    <div class="lesson-content">
      <h4 v-if="sliceMsg">{{ sliceMsg }}</h4>

      <!-- Word buttons for lessons -->
      <WordButtons
        :show-buttons="showButtons"
        :show-single-buttons="showSingleButtons"
        :show-group-button="showGroupButton"
        :arr-button-words="arrButtonWords"
        :options-btn-group-words="optionsBtnGroupWords"
        :model-value="btnGroupModel"
        @update:model-value="val => (btnGroupModel = val)"
        @word="onWord"
      />

      <!-- Header buttons -->
      <HeaderButtons
        :show-header="showHeader"
        :options-btn-group-header="optionsBtnGroupHeader"
        :model-value="btnGroupModelHeader"
        @update:model-value="val => (btnGroupModelHeader = val)"
        @select="onWordHeader"
      />

      <!-- Play controls -->
      <PlaybackControls
        :is-playing="isVoicePlaying"
        @playPause="playPause"
        @prev="prevSlice"
        @next="nextSlice"
      />
    </div>
  </q-page>
</template>

<script>
import { EventBus } from "@/services/event-bus.js"
import useAudioPlayer from "@/composables/useAudioPlayer"
import useLessonData from "@/composables/useLessonData"
import { useLessonStore } from "@/stores/lessonStore"
import { useAudioStore } from "@/stores/audioStore"
import { useUiStore } from "@/stores/uiStore"
import SlicesBar from './SlicesBar.vue'
import LessonNav from './LessonNav.vue'
import WaveformContainer from './WaveformContainer.vue'
import PlaybackControls from './PlaybackControls.vue'
import WordButtons from './WordButtons.vue'
import HeaderButtons from './HeaderButtons.vue'

// Debugging variables.
var shSched = false
var shCtrl = false
var maxWordsPerSlice = 5

var lessonFromGSheet = { hasHeader: false, slices: [], index: '' }

var animation

function keyOK (argCollection, argProperty) {
  return Object.keys(argCollection).includes(argProperty)
}


async function loadLessonFromSheet (argLesson) {
  const { loadLessonByIndex } = useLessonData()
  const lessonData = await loadLessonByIndex(Number(argLesson) || 0)

  lessonFromGSheet = {
    hasHeader: lessonData.hasHeader,
    slices: lessonData.slices,
    index: lessonData.index,
    name: lessonData.name,
    voiceFile: lessonData.voiceFile,
    slowVoiceFile: lessonData.slowVoiceFile
  }

  setTimeout(() => {
    EventBus.$emit('googleSheetLoaded')
    EventBus.$emit('lesson:loaded')
  }, 100)
}

var currentLessonHasHeader = false
var currentLesson = 0
var currSlice = 0
var currentPlayingWord = -1
var timerNextEvent = 0

loadLessonFromSheet(currentLesson)

const colorPalette =
{  btnDone: 'teal',
  btnBaseColor: "light-blue-",
  btnPlaying: "deep-orange",
  btnSelected: "deep-purple",
  btnDisabled: "blue-grey-4",
  btnHeaderBaseColor: "light-green-"
}

const waitNextSlice = 0.5

export default {
  name: 'LessonView',
  components: { SlicesBar, LessonNav, WaveformContainer, PlaybackControls, WordButtons, HeaderButtons },
  data () {
    return {
      audio: null,
      wavesurfer: null,
      lesson: null,
      audioState: null,
      slice: currSlice,
      slicesBar: [],
      currWidth: 300,
      arrButtonWords: [],
      audioSoundTrack: null,
      showSingleButtons: false,
      showGroupButton: true,
      showHeader: false,
      slowVoice: false,
      showButtons: false,
      soundTrackMuted: false,
      infoSwipeEvent: null,
      volumeSoundTrack: 70,
      volumeVoiceTrack: 80,
      btnGroupModel: null,
      btnGroupModelKey: 'groupWordsKey',
      btnGroupModelHeader: null,
      btnGroupModelKeyHeader: 'groupHeaderKey',
      optionsBtnGroupWords: [],
      optionsBtnGroupHeader: [],
      newLesson: "",
      lessonFromFile: false,

      // Lessons navigation
      lessonsList: [],
      currentLessonId: null,
      isLessonsLoading: false,
      dataSource: (import.meta.env.VITE_DATA_SOURCE || 'fixtures').toLowerCase(),
      // audio state
      hasAudio: false,
      // audio event unsubs
      _unsubAudioError: null,
      _unsubAudioReady: null,

    }
  },

  async mounted () {
    this.audio = useAudioPlayer()
    this.lesson = useLessonStore()
    this.audioState = useAudioStore()
    this.ui = useUiStore()
    if (!this.wavesurfer) this.createWaveSurfer()

    // Load lessons list if Airtable
    if (this.dataSource === 'airtable') {
      await this.initLessonsList()
    }

    EventBus.$on("musicTrackChanged", volumeTrack => {
      this.volumeSoundTrack = volumeTrack / 100
      if (this.audioSoundTrack === null) { return false }
      else {
        this.audioSoundTrack.volume = this.volumeSoundTrack
      }
    })

    EventBus.$on("offsetWordChanged", newOffset => {
      this.selectedWordOffset = newOffset
      this.changeWordOffset()
    })

    EventBus.$on("voiceTrackChanged", volumeTrack => {
      if (this.wavesurfer && this.wavesurfer.setVolume) {
        this.wavesurfer.setVolume(volumeTrack / 100)
      }
      this.volumeVoiceTrack = volumeTrack / 100
    })

    EventBus.$on("optButtonGroupChanged", newOption => {
      this.showGroupButton = newOption
      this.showSingleButtons = !newOption
    })

    EventBus.$on("optSlowVoiceChanged", newOption => {
      this.changeVoiceVelocity(newOption)
    })

    EventBus.$on("googleSheetLoaded", arg => {
      const name = this.lesson?.lessonMeta?.name || lessonFromGSheet.name
      const index = this.lesson?.lessonMeta?.index || lessonFromGSheet.index
      this.notifyUser('Loading Lesson: ' + index + ' - ' + name)

      clearTimeout(timerNextEvent)
      this.wavesurfer.pause()
      this.audioState.setPlaying(false)

      // Build header buttons from header slice if present
      const baseSlices = Array.isArray(this.lesson?.slices) ? this.lesson.slices : (lessonFromGSheet.slices || [])
      const headerIdx = baseSlices.findIndex(s => s && s.header)
      if (headerIdx >= 0) {
        this.buildHeaderButtons(headerIdx)
      }

      currSlice = 0
      currentPlayingWord = -1
      timerNextEvent = 0

      this.slice = null
      this.slice = currSlice
      currentLessonHasHeader = this.lesson?.lessonMeta?.hasHeader ?? lessonFromGSheet.hasHeader
      // Build slicesBar based on store slices length
      const len = baseSlices.length
      this.slicesBar = Array.from({ length: len }, (_, i) => i)

      // Load corresponding voice track based on current lesson and speed
      this.loadLessonAudio()
    })

    EventBus.$on("fileChosen", argFileList => {
      let file = argFileList.target.files[0]
      let isMP3Slow = false
      let fileFromGSheet = lessonFromGSheet.voiceFile
      if (file.type === "audio/mp3") {
        if (file.name.indexOf("SLOW") >= 0) {
          fileFromGSheet = lessonFromGSheet.slowVoiceFile
          isMP3Slow = true
        }
      }
      if (fileFromGSheet != file.name) {
        this.notifyUser('The file loaded is not the same registered in Google LessonsDB!', true)
      }
      this.wavesurfer.pause()
      this.wavesurfer.loadBlob(file)
      currentLesson = 0
      let msg = isMP3Slow ? 'Loaded SLOW version of the MP3 File ' : 'Loaded MP3 File '
      this.notifyUser(msg + file.name)
      this.slowVoice = isMP3Slow
      EventBus.$emit('googleSheetLoaded')
    })

    EventBus.$on("lessonSelected", argLessonIndex => {
      loadLessonFromSheet(argLessonIndex)
    })
  },

  computed: {
    showLessonNav () {
      return this.dataSource === 'airtable' && Array.isArray(this.lessonsList) && this.lessonsList.length > 0
    },
    isVoicePlaying: {
      get () { return this.audioState?.isPlaying ?? false },
      set (v) { this.audioState?.setPlaying(!!v) }
    },
    selectedWordOffset: {
      get () { return this.ui?.selectedWordOffset ?? 0 },
      set (v) { this.ui?.setSelectedWordOffset(v) }
    },
    // Preferir slices del store si existen
    slicesData () {
      return Array.isArray(this.lesson?.slices) ? this.lesson.slices : []
    },
    sliceMsg () {
      const sliceObj = this.slicesData[this.slice]
      if (sliceObj && this.keyOK(sliceObj, "msg")) return sliceObj.msg
      return ""
    }
  },

  methods: {
    async initLessonsList () {
      try {
        this.isLessonsLoading = true
        const { listLessons } = useLessonData()
        const list = await listLessons()
        this.lessonsList = list
        // pick current
        const preferred = import.meta.env.VITE_AIRTABLE_DEFAULT_LESSON || null
        const found = list.find(l => l.id === preferred) || list[0]
        if (found) {
          this.currentLessonId = found.id
          // If we landed here without data loaded yet (first render), ensure load occurs
          // We rely on the initial call to loadLessonFromSheet(currentLesson) which loads index 0
          // For Airtable, explicitly load
          await this.loadLessonByTable(found.id)
        }
      } catch (e) {
        console.warn('Failed to init lessons list', e)
      } finally {
        this.isLessonsLoading = false
      }
    },

    notifyUser (msg, isError = false) {
      this.$q.notify({
        message: msg,
        color: isError ? 'red' : 'teal',
        position: 'top-right'
      })
    },

    changeVoiceVelocity (argOptionSlow) {
      this.slowVoice = !!argOptionSlow
      this.loadLessonAudio()
    },

    handleSwipe ({ evt, ...info }) {
      this.infoSwipeEvent = info
      if (info.direction == "left") this.prevSlice()
      else if (info.direction == "right") this.nextSlice()
    },

    beforeDestroy () {
      if (this.audioSoundTrack) {
        this.audioSoundTrack.pause()
        delete this.audioSoundTrack
      }
    },

    checkData () {
      return true
    },

    buildHeaderButtons (argSlice) {
      const sliceObj = this.slicesData[argSlice]
      this.optionsBtnGroupHeader = []
      var maxColorRange = 7
      var minColorRange = 5
      var nextColor = minColorRange
      var incStep = 1
      var baseColor = colorPalette.btnHeaderBaseColor
      for (var word = 0; word <= sliceObj.words.length - 1; word++) {
        nextColor = nextColor + incStep
        if (nextColor >= maxColorRange) { incStep = -1 }
        if (nextColor <= minColorRange) { incStep = 1 }
        var newColor = baseColor + nextColor
        this.optionsBtnGroupHeader.push(
          {
            value: word,
            label: sliceObj.words[word].text,
            color: newColor,
            icon: 'directions_car'
          }
        )
      }
    },

    buildButtons (argSlice) {
      const sliceObj = this.slicesData[argSlice]
      this.showHeader = false
      if (currentLessonHasHeader && !sliceObj.header) this.showHeader = true
      this.arrButtonWords = []
      this.optionsBtnGroupWords = []
      var maxColorRange = 7
      var minColorRange = 5
      var nextColor = minColorRange
      var incStep = 1
      var baseColor = colorPalette.btnBaseColor

      const flags = this.lesson?.sliceFlags?.[argSlice]?.selected
      const anySel = Array.isArray(flags) ? flags.some(Boolean) : false

      for (var word = 0; word <= sliceObj.words.length - 1; word++) {
        nextColor = nextColor + incStep
        if (nextColor >= maxColorRange) { incStep = -1 }
        if (nextColor <= minColorRange) { incStep = 1 }
        var newColor = baseColor + nextColor
        const hasText = sliceObj.words[word].text !== null
        const isSelected = hasText && Array.isArray(flags) ? !!flags[word] : false
        let colorForBtn
        if (!hasText) {
          colorForBtn = colorPalette.btnDisabled
        } else if (isSelected) {
          colorForBtn = colorPalette.btnSelected
        } else {
          colorForBtn = anySel ? colorPalette.btnDisabled : newColor
        }

        if (hasText) {
          this.arrButtonWords.push(
            {
              id: word, label: sliceObj.words[word].text,
              IPA: sliceObj.words[word].IPA,
              color: colorForBtn, origColor: newColor,
              selected: isSelected,
              icon: 'directions_car'
            })
        } else {
          this.arrButtonWords.push(
            {
              id: word,
              label: "-", IPA: "-",
              color: colorForBtn, origColor: colorPalette.btnDisabled,
              selected: false
            })
        }
        if (hasText) {
          this.optionsBtnGroupWords.push(
            {
              value: word,
              label: sliceObj.words[word].text,
              color: colorForBtn
            }
          )
        } else {
          this.optionsBtnGroupWords.push(
            {
              value: word,
              label: "--",
              color: colorPalette.btnDisabled,
            }
          )
        }
      }
    },

    getNextSelected (argNextToPlay) {
      for (var eachBtn = argNextToPlay; eachBtn <= this.arrButtonWords.length - 1; eachBtn++) {
        if (this.arrButtonWords[eachBtn].selected) {
          return eachBtn
        }
      }
      for (var eachBtn = 0; eachBtn <= argNextToPlay; eachBtn++) {
        if (this.arrButtonWords[eachBtn].selected) {
          return eachBtn
        }
      }
      return 0
    },

    onWordHeader () {
      this.btnGroupModelHeader = -1
    },

    onWord (argButtonClicked) {
      if (argButtonClicked == null) {
        argButtonClicked = this.btnGroupModel
        this.btnGroupModel = null
      }
      if (this.slicesData?.[currSlice]?.words?.[argButtonClicked]?.text === null) return

      var anyBtnSelected = false
      if (this.arrButtonWords[argButtonClicked].selected) {
        this.arrButtonWords[argButtonClicked].selected = false
        this.arrButtonWords[argButtonClicked].color = this.arrButtonWords[argButtonClicked].origColor
        this.optionsBtnGroupWords[argButtonClicked].color = this.arrButtonWords[argButtonClicked].origColor
        if (this.lesson) this.lesson.toggleWordSelection(currSlice, argButtonClicked)
        for (var btn = 0; btn <= this.arrButtonWords.length - 1; btn++) {
          if (this.arrButtonWords[btn].selected) {
            anyBtnSelected = true
            break
          }
        }
      } else {
        this.arrButtonWords[argButtonClicked].selected = true
        this.arrButtonWords[argButtonClicked].color = colorPalette.btnSelected
        this.optionsBtnGroupWords[argButtonClicked].color = colorPalette.btnSelected
        if (this.lesson) this.lesson.toggleWordSelection(currSlice, argButtonClicked)
        anyBtnSelected = true
      }
      if (anyBtnSelected) {
        for (var btn = 0; btn <= this.arrButtonWords.length - 1; btn++) {
          if (!this.arrButtonWords[btn].selected) {
            this.arrButtonWords[btn].color = colorPalette.btnDisabled
            this.optionsBtnGroupWords[btn].color = colorPalette.btnDisabled
          }
        }
      } else {
        for (var btn = 0; btn <= this.arrButtonWords.length - 1; btn++) {
          this.arrButtonWords[btn].color = this.arrButtonWords[btn].origColor
          this.optionsBtnGroupWords[btn].color = this.arrButtonWords[btn].origColor
        }
      }

      let nextToPlay = 0
      const storeNext = this.lesson?.sliceFlags?.[currSlice]?.nextToPlay ?? -1
      if (this.arrButtonWords[argButtonClicked].selected && argButtonClicked != storeNext) {
        nextToPlay = argButtonClicked
      }
      else {
        nextToPlay = this.lesson ? this.lesson.getNextSelected(currSlice, storeNext >= 0 ? storeNext : 0) : 0
      }
      if (this.lesson && nextToPlay != storeNext) {
        this.lesson.setNextToPlay(currSlice, nextToPlay)
        this.scheduleNextEvent(currSlice, nextToPlay, true)
      }
    },

    changeWordOffset () {
      const idx = this.lesson?.currentWordIndex ?? currentPlayingWord
      if (this.lesson && this.arrayOK(this.slicesData, currSlice)) {
        const newVal = Number((-this.selectedWordOffset / 100).toFixed(4))
        this.lesson.setWordOffset(currSlice, idx, newVal)
      }
    },

    showLesson (argSlice) {
      const slices = this.slicesData
      if (this.arrayOK(slices, argSlice)) {
        if (this.keyOK(slices[argSlice], "words")) {
          if (slices[argSlice].words.length > 0) { return true }
        }
      }
      return false
    },

    showMsg (argSlice = 0) {
      const slices = this.slicesData
      if (!this.arrayOK(slices, argSlice)) return false
      return slices[argSlice].msg !== null
    },

    createWaveSurfer () {
      this.wavesurfer = this.audio.create('#waveform', {
        audioRate: 1.00,
        normalize: true,
        waveColor: "#186cb5",
        cursorColor: "teal",
        progressColor: "teal",
        height: 70,
        cursorWidth: 3,
        barWidth: 3,
        responsive: true,
        interact: false
      })
    },

    getCurrentVoiceFileName () {
      // Prefer store lesson meta
      const meta = this.lesson?.lessonMeta
      if (meta && (meta.voiceFile || meta.slowVoiceFile)) {
        return this.slowVoice ? meta.slowVoiceFile : meta.voiceFile
      }
      // Fallback to legacy object populated after load
      if (lessonFromGSheet && (lessonFromGSheet.voiceFile || lessonFromGSheet.slowVoiceFile)) {
        return this.slowVoice ? lessonFromGSheet.slowVoiceFile : lessonFromGSheet.voiceFile
      }
      return null
    },

    encodeStaticUrl (fileName) {
      return encodeURI(`/statics/${fileName}`)
    },

    async fileSeemsAudio (url) {
      try {
        const res = await fetch(url, { method: 'GET', cache: 'no-store' })
        if (!res.ok) return false
        const ct = (res.headers.get('content-type') || '').toLowerCase()
        return ct.includes('audio') || ct.includes('mpeg')
      } catch (_) {
        return false
      }
    },

    resetAudioToEmpty () {
      try {
        this.wavesurfer?.pause?.()
      } catch (_) {}
      try {
        this.audioState?.setPlaying(false)
      } catch (_) {}
      try {
        this.audio?.empty?.()
      } catch (_) {}
    },

    buildCurrentLessonSnapshot () {
      if (!this.lesson?.lessonMeta) return null
      const meta = this.lesson.lessonMeta
      const cloneSlices = JSON.parse(JSON.stringify(this.lesson.slices || []))
      return {
        name: meta.name,
        index: meta.index,
        voiceFile: meta.voiceFile,
        slowVoiceFile: meta.slowVoiceFile,
        hasHeader: !!meta.hasHeader,
        slices: cloneSlices
      }
    },

    async loadLessonAudio () {
      const fileName = this.getCurrentVoiceFileName()
      if (!fileName || !this.audio) { this.hasAudio = false; return false }
      let url = this.encodeStaticUrl(fileName)
      try {
        let ok = await this.fileSeemsAudio(url)
        if (!ok) {
          // eslint-disable-next-line no-console
          console.error('Audio file not found or not audio:', fileName)
          this.notifyUser(`Audio file not found: ${fileName}`, true)
          // Fallback: if slow requested, try normal voice file
          if (this.slowVoice) {
            const fallbackName = this.lesson?.lessonMeta?.voiceFile || lessonFromGSheet.voiceFile
            if (fallbackName && fallbackName !== fileName) {
              const fallbackUrl = this.encodeStaticUrl(fallbackName)
              const ok2 = await this.fileSeemsAudio(fallbackUrl)
              if (ok2) {
                url = fallbackUrl
                this.slowVoice = false
                this.notifyUser('Falling back to normal speed audio')
              } else {
                // eslint-disable-next-line no-console
                console.error('Fallback to normal speed also missing:', fallbackName)
                this.resetAudioToEmpty()
                this.hasAudio = false
                return false
              }
            } else {
              this.resetAudioToEmpty()
              this.hasAudio = false
              return false
            }
          } else {
            this.resetAudioToEmpty()
            this.hasAudio = false
            return false
          }
        }
        // subscribe to errors for this load
        if (this._unsubAudioError) { try { this._unsubAudioError() } catch (_) {} this._unsubAudioError = null }
        if (this._unsubAudioReady) { try { this._unsubAudioReady() } catch (_) {} this._unsubAudioReady = null }
        this._unsubAudioError = this.audio.on('error', (e) => {
          // eslint-disable-next-line no-console
          console.error('WaveSurfer error while loading:', e)
          this.notifyUser('Audio load error', true)
        })
        this._unsubAudioReady = this.audio.on('ready', () => {
          this.hasAudio = true
          if (this._unsubAudioError) { try { this._unsubAudioError() } catch (_) {} this._unsubAudioError = null }
          if (this._unsubAudioReady) { try { this._unsubAudioReady() } catch (_) {} this._unsubAudioReady = null }
        })
        this.audio.load(url)
        // Ensure playing flag remains false until user action
        this.audioState?.setPlaying(false)
        return true
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('Failed to load voice track:', url, e)
        this.notifyUser('Failed to load voice track', true)
        this.resetAudioToEmpty()
        this.hasAudio = false
        return false
      }
    },

    muteSoundTrack () {
      if (this.audioSoundTrack === null) return false
      if (this.soundTrackMuted) {
        this.audioSoundTrack.volume = this.volumeSoundTrack / 100
      }
      else { this.audioSoundTrack.volume = 0.0 }
      this.soundTrackMuted = !this.soundTrackMuted
    },

    async loadLessonByTable (tableId) {
      const prevLessonSnapshot = this.buildCurrentLessonSnapshot()
      const prevLessonId = this.currentLessonId
      try {
        this.isLessonsLoading = true
        const { loadLessonFromAirtable } = useLessonData()
        await loadLessonFromAirtable(String(tableId))
        this.currentLessonId = String(tableId)
        // After lesson is in store, try to load audio; if fails, revert lesson
        const ok = await this.loadLessonAudio()
        if (!ok) {
          if (prevLessonSnapshot) this.lesson.setLesson(prevLessonSnapshot)
          this.currentLessonId = prevLessonId || this.currentLessonId
          this.notifyUser('Reverting to previous lesson due to missing audio', true)
          setTimeout(() => {
            EventBus.$emit('googleSheetLoaded')
            EventBus.$emit('lesson:loaded')
          }, 0)
          return
        }
        // Emit events to refresh UI as legacy flow expects
        setTimeout(() => {
          EventBus.$emit('googleSheetLoaded')
          EventBus.$emit('lesson:loaded')
        }, 0)
      } catch (e) {
        this.notifyUser('Failed to load lesson: ' + (e?.message || ''), true)
      } finally {
        this.isLessonsLoading = false
      }
    },

    onPrevLesson () {
      if (!this.lessonsList.length) return
      const idx = this.lessonsList.findIndex(l => l.id === this.currentLessonId)
      const prevIdx = (idx - 1 + this.lessonsList.length) % this.lessonsList.length
      this.loadLessonByTable(this.lessonsList[prevIdx].id)
    },

    onNextLesson () {
      if (!this.lessonsList.length) return
      const idx = this.lessonsList.findIndex(l => l.id === this.currentLessonId)
      const nextIdx = (idx + 1) % this.lessonsList.length
      this.loadLessonByTable(this.lessonsList[nextIdx].id)
    },

    onSelectLesson (id) {
      if (!id || id === this.currentLessonId) return
      this.loadLessonByTable(id)
    },

    playPause () {
      if (!this.hasAudio) {
        this.notifyUser('No audio loaded for this lesson', true)
        return
      }
      this.checkSoundtrack()
      if (this.isVoicePlaying) {
        clearTimeout(timerNextEvent)
        this.isVoicePlaying = false
        this.wavesurfer.pause()
        if (this.$refs.slicesBar) this.$refs.slicesBar.pause()
      }
      else {
        this.isVoicePlaying = true
        this.scheduleNextEvent(currSlice, 0, true)
      }
    },

    checkSoundtrack () {
      if (this.audioSoundTrack === null) {
        this.audioSoundTrack = new Audio('statics/Soundtrack.mp3')
        this.audioSoundTrack.volume = this.volumeSoundTrack / 100
        this.audioSoundTrack.play()
      }
    },

    nextSlice () {
      this.checkSoundtrack()
      if (this.lesson) this.lesson.nextSlice()
      const target = this.lesson ? this.lesson.currentSliceIndex : (currSlice == (this.slicesData.length - 1) ? 0 : currSlice + 1)
      // Do not mutate currSlice yet; let runThisEvent handle it so buttons rebuild correctly
      this.scheduleNextEvent(target, 0, true)
    },

    prevSlice () {
      this.checkSoundtrack()
      if (this.lesson) this.lesson.prevSlice()
      const target = this.lesson ? this.lesson.currentSliceIndex : (currSlice == 0 ? (this.slicesData.length - 1) : (currSlice - 1))
      // Do not mutate currSlice yet; let runThisEvent handle it so buttons rebuild correctly
      this.scheduleNextEvent(target, 0, true)
    },

    activateWord (argSliceNumber, wordToPlay, wordJustPlayed) {
      if (wordJustPlayed >= 0 && argSliceNumber == currSlice) {
        if (this.arrButtonWords[wordJustPlayed].selected) {
          this.arrButtonWords[wordJustPlayed].color = colorPalette.btnSelected
          this.optionsBtnGroupWords[wordJustPlayed].color = colorPalette.btnSelected
        }
        else {
          if (this.lesson?.hasSelection(argSliceNumber)) {
            this.arrButtonWords[wordJustPlayed].color = colorPalette.btnDisabled
            this.optionsBtnGroupWords[wordJustPlayed].color = colorPalette.btnDisabled
          }
          else {
            if (currSlice == argSliceNumber && wordToPlay != 0) {
              this.arrButtonWords[wordJustPlayed].color = colorPalette.btnDone
              this.optionsBtnGroupWords[wordJustPlayed].color = colorPalette.btnDone            }
          }
        }
      }
      this.arrButtonWords[wordToPlay].color = colorPalette.btnPlaying
      this.optionsBtnGroupWords[wordToPlay].color = colorPalette.btnPlaying
      if (this.lesson) this.lesson.selectWord(wordToPlay)
    },

    runThisEvent (argSliceNumber, argWord = 0) {
      const slices = this.slicesData
      var nextWordToSchedule = 0
      var nextSliceToPlay = argSliceNumber
      this.wavesurfer.pause()
      var currPlayDuration = 0.0
      if (!this.hasAudio) { return }
      if (this.showLesson(argSliceNumber)) {
        if (currSlice != argSliceNumber || this.arrButtonWords.length == 0) {
          this.buildButtons(argSliceNumber)
          this.playAnimation(argSliceNumber, this.arrButtonWords.length)
        }
        this.activateWord(argSliceNumber, argWord, this.lesson?.currentWordIndex ?? currentPlayingWord)
        currentPlayingWord = argWord
        if (this.lesson) this.lesson.selectWord(argWord)
        this.showButtons = true
        // Play using store-derived times
        const [wb, we] = this.getWordBounds(argSliceNumber, argWord)
        this.wavesurfer.play(wb, we)
        let actualOffset = this.getOffset(argSliceNumber, this.lesson?.currentWordIndex ?? currentPlayingWord, false)
        EventBus.$emit('getOffsetCurrent', actualOffset)
        if (this.lesson?.hasSelection(argSliceNumber)) {
          let nextSelectedWord = this.lesson.getNextSelected(argSliceNumber, argWord + 1)
          if (nextSelectedWord >= 0) {
            nextWordToSchedule = nextSelectedWord
          }
        } else {
          if (argWord < slices[argSliceNumber].words.length - 1) {
            nextWordToSchedule = argWord + 1
          } else {
            nextWordToSchedule = 0
            nextSliceToPlay = (argSliceNumber == (slices.length - 1)) ? 0 : argSliceNumber + 1
          }
        }
      } else {
        this.showButtons = false
        const [sb, se] = this.getSliceBounds(argSliceNumber)
        this.wavesurfer.play(sb, se)
        this.playAnimation(argSliceNumber, 0)
        nextSliceToPlay = (argSliceNumber == (this.slicesData.length - 1)) ? 0 : argSliceNumber + 1
      }
      currSlice = argSliceNumber
      this.slice = currSlice
      this.isVoicePlaying = true
      this.scheduleNextEvent(nextSliceToPlay, nextWordToSchedule, false)
    },

    playAnimation (argSliceNumber, argWordCount) {
      var objTarget = document.querySelectorAll('nav > div')[argSliceNumber].children[0]
      var durThisBar
      if (argWordCount === 0) {
        const [sb, se] = this.getSliceBounds(argSliceNumber)
        durThisBar = (se - sb) * 1000
      } else {
        durThisBar = 2 * argWordCount * 1000
      }
      if (argSliceNumber > 0 && this.$refs.slicesBar) {
        this.$refs.slicesBar.fillPrevBar(argSliceNumber)
      }
      if (this.$refs.slicesBar) animation = this.$refs.slicesBar.playBar(argSliceNumber, durThisBar)
    },

    arrayOK (argArray, argIndex) {
      return (argIndex >= 0 && argIndex <= argArray.length - 1)
    },

    keyOK (argCollection, argProperty) {
      return Object.keys(argCollection).includes(argProperty)
    },

    getWordBounds (sliceIdx, wordIdx) {
      // Prefer store if available
      if (this.lesson && this.arrayOK(this.lesson.slices, sliceIdx)) {
        const words = this.lesson.slices[sliceIdx].words
        if (this.arrayOK(words, wordIdx)) {
          const w = words[wordIdx]
          const b = this.slowVoice ? w.beginSlow : w.beginNormal
          const e = this.slowVoice ? w.endSlow : w.endNormal
          return [b, e]
        }
      }
      // Fallback when data not available
      return [0, 0]
    },

    getSliceBounds (sliceIdx) {
      if (this.lesson && this.arrayOK(this.lesson.slices, sliceIdx)) {
        const s = this.lesson.slices[sliceIdx]
        // Message-only slice may have times at slice level; otherwise derive from first/last word
        const hasWords = Array.isArray(s.words) && s.words.length > 0
        if (!hasWords) {
          const b = this.slowVoice ? s.beginSlow : s.beginNormal
          const e = this.slowVoice ? s.endSlow : s.endNormal
          return [b, e]
        } else {
          const first = s.words[0]
          const last = s.words[s.words.length - 1]
          const b = this.slowVoice ? first.beginSlow : first.beginNormal
          const e = this.slowVoice ? last.endSlow : last.endNormal
          return [b, e]
        }
      }
      return [0, 0]
    },

    getSliceMaxDuration (sliceIdx) {
      if (this.lesson && this.arrayOK(this.lesson.slices, sliceIdx)) {
        const s = this.lesson.slices[sliceIdx]
        if (Array.isArray(s.words) && s.words.length > 0) {
          let max = 0
          for (let i = 0; i < s.words.length; i++) {
            const w = s.words[i]
            const b = this.slowVoice ? w.beginSlow : w.beginNormal
            const e = this.slowVoice ? w.endSlow : w.endNormal
            const d = Number((e - b).toFixed(2))
            if (d > max) max = d
          }
          return max
        }
        const [b, e] = this.getSliceBounds(sliceIdx)
        return Number((e - b).toFixed(2))
      }
      return 0
    },

    getOffset (argSliceNumber, argWord = 0, argGetKnob = false) {
      if (this.selectedWordOffset > 0 && argGetKnob) return -(this.selectedWordOffset / 100)
      if (this.lesson) {
        const slow = !!this.slowVoice
        return this.lesson.getWordOffset(argSliceNumber, argWord, slow) || 0.0
      }
      return 0.0
    },

    scheduleNextEvent (argSliceNumber, argWord = 0, argSkip = false) {
      const slices = this.slicesData
      clearTimeout(timerNextEvent)
      var soundTrackPos = this.audioSoundTrack.currentTime
      var currPlayDuration = this.getSliceMaxDuration(currSlice)
      if (this.lesson?.hasSelection(argSliceNumber)) {
        let nextSelectedWord = this.lesson.getNextSelected(argSliceNumber, argWord)
        if (nextSelectedWord >= 0) {
          argWord = nextSelectedWord
        }
      }
      if (argSkip) {
        currPlayDuration = 0.0
      }
      if (this.showLesson(argSliceNumber)) {
        if (slices[argSliceNumber].words[argWord].text === null) {
          if (argWord < slices[argSliceNumber].words.length - 1) {
            var nextWordToSchedule = argWord + 1
            var nextSliceToPlay = argSliceNumber
          } else {
            var nextWordToSchedule = 0
            var nextSliceToPlay = (argSliceNumber == (slices.length - 1)) ? 0 : argSliceNumber + 1
          }
          this.scheduleNextEvent(nextSliceToPlay, nextWordToSchedule)
          return
        }
        var compassSecs = 2
        var soundTrackPosEnd = soundTrackPos + currPlayDuration
        var beginNextCompass = (Math.trunc(soundTrackPosEnd / compassSecs) + 1) * compassSecs
        var waitTrack = beginNextCompass - soundTrackPosEnd
        var wordOffset = this.getOffset(argSliceNumber, argWord, true)
        var totalWaiting = currPlayDuration + waitTrack + wordOffset
        if (totalWaiting < 0) return false
        if (this.lesson) this.lesson.setNextToPlay(argSliceNumber, argWord)
        timerNextEvent = setTimeout(function () {
          this.runThisEvent(argSliceNumber, argWord)
        }.bind(this), (totalWaiting) * 1000)
      } else {
        timerNextEvent = setTimeout(function () {
          this.runThisEvent(argSliceNumber)
        }.bind(this), (currPlayDuration + waitNextSlice) * 1000)
      }
    }
  }
}
</script>

<style lang="stylus">
body {
  padding: 50px;
}
</style>
