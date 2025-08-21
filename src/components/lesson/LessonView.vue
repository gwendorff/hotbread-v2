<template>
  <q-page class style="padding-top: 1px;">
    <!-- Progress bar for slices -->
    <div>
      <nav :style="{ gridTemplateColumns: `repeat(${slicesBar.length}, 1fr)` }">
        <div v-for="(index) in slicesBar" :key="index">
          <div></div>
        </div>
      </nav>
    </div>

    <!-- Waveform container -->
    <div id="waveform" style="margin: 20px 0;"></div>

    <!-- Lesson content -->
    <div class="lesson-content">
      <h4 v-if="sliceMsg">{{ sliceMsg }}</h4>

      <!-- Word buttons for lessons -->
      <div v-if="showButtons" class="word-buttons">
        <div v-if="showSingleButtons" class="ungroupedButtonWords">
          <q-btn
            v-for="(button, index) in arrButtonWords"
            :key="index"
            :label="button.label"
            :color="button.color"
            class="q-ma-sm"
            @click="onWord(button.id)"
          />
        </div>

        <div v-if="showGroupButton" class="groupedButtonWords">
          <q-btn-toggle
            v-model="btnGroupModel"
            :options="optionsBtnGroupWords"
            @update:model-value="onWord"
          />
        </div>
      </div>

      <!-- Header buttons -->
      <div v-if="showHeader" class="header-buttons">
        <q-btn-toggle
          v-model="btnGroupModelHeader"
          :options="optionsBtnGroupHeader"
          @update:model-value="onWordHeader"
        />
      </div>

      <!-- Play controls -->
      <div class="play-controls q-mt-lg">
        <q-btn
          :color="isVoicePlaying ? 'negative' : 'positive'"
          :icon="isVoicePlaying ? 'pause' : 'play_arrow'"
          :label="isVoicePlaying ? 'Pause' : 'Play'"
          @click="playPause"
          class="q-mr-sm"
        />
        <q-btn
          color="primary"
          icon="skip_previous"
          label="Previous"
          @click="prevSlice"
          class="q-mr-sm"
        />
        <q-btn
          color="primary"
          icon="skip_next"
          label="Next"
          @click="nextSlice"
        />
      </div>
    </div>
  </q-page>
</template>

<script>
import { EventBus } from "../../services/event-bus.js"
import useAudioPlayer from "../../composables/useAudioPlayer"
import AnimationManager from "../../services/animations/AnimationManager"
import useLessonData from "../../composables/useLessonData"
import { useLessonStore } from "../../stores/lessonStore"
import { useAudioStore } from "../../stores/audioStore"
import { useUiStore } from "../../stores/uiStore"

// Debugging variables.
var shSched = false
var shCtrl = false
var maxWordsPerSlice = 5

var lessonFromGSheet = { hasHeader: false, slices: [], index: '' }
var lessonIndex = ''

var animation

function keyOK (argCollection, argProperty) {
  return Object.keys(argCollection).includes(argProperty)
}

function strToDouble (argString) {
  let result = parseFloat(argString.replace(/,/g, '.'))
  result = isNaN(result) ? 0.0 : result
  result = typeof (result) === "undefined" ? 0.0 : result
  return result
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
var fileVoiceTrack = "statics/2.14.1 Ex. Short Vowels Minimal Sets.mp3"
var arrCurrentSlices = [{ msg: 'Loading...' }]
var currSlice = 0
var prevSlice = 0
var nextSlice = 0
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
  data () {
    return {
      audio: null,
      animMgr: null,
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
      lessonFromFile: false

    }
  },

  async mounted () {
    this.audio = useAudioPlayer()
    this.animMgr = new AnimationManager()
    this.lesson = useLessonStore()
    this.audioState = useAudioStore()
    this.ui = useUiStore()
    if (!this.wavesurfer) this.createWaveSurfer()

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

      arrCurrentSlices = []
      let thisSlice = {}
      // Preferir datos del store; retroceder a lessonFromGSheet si no hay store disponible
      const baseSlices = Array.isArray(this.lesson?.slices) ? this.lesson.slices : lessonFromGSheet.slices
      for (var slice = 0; slice < baseSlices.length; slice++) {
        thisSlice = baseSlices[slice]
        var newSlice = {
          header: thisSlice.header,
          msg: thisSlice.msg,
          words: thisSlice.words
        }
        if (this.slowVoice) {
          newSlice = {
            ...newSlice,
            begin: thisSlice.beginSlow,
            end: thisSlice.endSlow
          }
        }
        else
          newSlice = {
            ...newSlice,
            begin: thisSlice.beginNormal,
            end: thisSlice.endNormal
          }

        if (keyOK(thisSlice, 'words')) {
          if (thisSlice.words.length > 0) {
            let arrWords = []
            for (var word = 0; word <= thisSlice.words.length - 1; word++) {
              var thisWord = thisSlice.words[word]
              var newWord = { text: thisWord.text, IPA: thisWord.IPA }
              if (this.slowVoice) {
                newWord = {
                  ...newWord,
                  begin: thisWord.beginSlow,
                  end: thisWord.endSlow,
                  offset: thisWord.offsetSlow
                }
              }
              else
                newWord = {
                  ...newWord,
                  begin: thisWord.beginNormal,
                  end: thisWord.endNormal,
                  offset: thisWord.offsetNormal
                }
              arrWords.push(newWord)
            }
            newSlice = {
              ...thisSlice,
              words: arrWords,
              begin: arrWords[0].begin,
              end: arrWords[arrWords.length - 1].end
            }
          }
        }

        arrCurrentSlices.push(newSlice)
      }

      if (!this.checkData()) {
        arrCurrentSlices = []
        return
      }
      currSlice = 0
      prevSlice = 0
      nextSlice = 0
      currentPlayingWord = -1
      timerNextEvent = 0

      this.slice = null
      this.slice = currSlice
      currentLessonHasHeader = this.lesson?.lessonMeta?.hasHeader ?? lessonFromGSheet.hasHeader
      // Build slicesBar based on store slices length
      const len = Array.isArray(this.lesson?.slices) ? this.lesson.slices.length : lessonFromGSheet.slices.length
      this.slicesBar = Array.from({ length: len }, (_, i) => i)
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
      return Array.isArray(this.lesson?.slices) && this.lesson.slices.length ? this.lesson.slices : arrCurrentSlices
    },
    sliceMsg () {
      const sliceObj = this.slicesData[this.slice]
      if (sliceObj && this.keyOK(sliceObj, "msg")) return sliceObj.msg
      return ""
    }
  },

  methods: {
    notifyUser (msg, isError = false) {
      this.$q.notify({
        message: msg,
        color: isError ? 'red' : 'teal',
        position: 'top-right'
      })
    },

    changeVoiceVelocity (argOptionSlow) {
      /* placeholder kept for parity */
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
      if (shCtrl) console.log("[HB]: Checking data loaded.")
      let countOfHeaderWords = 0
      for (var slice = 0; slice <= arrCurrentSlices.length - 1; slice++) {
        if (this.showLesson(slice)) {
          var maxDuration = 0.0
          for (var word = 0; word <= arrCurrentSlices[slice].words.length - 1; word++) {
            if (arrCurrentSlices[slice].words[word].text !== null) {
              var wordBegin = arrCurrentSlices[slice].words[word].begin
              var wordEnd = arrCurrentSlices[slice].words[word].end
              var duration = Number((wordEnd - wordBegin).toFixed(2))
              if (duration > 0) {
                arrCurrentSlices[slice].words[word].duration = duration
                if (duration > maxDuration) { maxDuration = duration }
              } else {
                this.notifyUser("ERROR: Duration negative in word definition!", true)
                this.notifyUser("At slice " + slice + ", word " + word, true)
                return false
              }
            }
          }
          arrCurrentSlices[slice].maxDuration = Number((maxDuration).toFixed(2))
          arrCurrentSlices[slice].selected = false
          if (arrCurrentSlices[slice].header) {
            countOfHeaderWords = arrCurrentSlices[slice].words.length
            this.buildHeaderButtons(slice)
          }
        } else {
          arrCurrentSlices[slice].maxDuration = Number((arrCurrentSlices[slice].end - arrCurrentSlices[slice].begin).toFixed(2))
        }
      }
      this.notifyUser("All seems good.")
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
      // Mantener flags en estructura local de ejecución
      arrCurrentSlices[argSlice].headerWordSelected = false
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
      for (var word = 0; word <= sliceObj.words.length - 1; word++) {
        nextColor = nextColor + incStep
        if (nextColor >= maxColorRange) { incStep = -1 }
        if (nextColor <= minColorRange) { incStep = 1 }
        var newColor = baseColor + nextColor
        if (sliceObj.words[word].text !== null) {
          this.arrButtonWords.push(
            {
              id: word, label: sliceObj.words[word].text,
              IPA: sliceObj.words[word].IPA,
              color: newColor, origColor: newColor,
              selected: false,
              icon: 'directions_car'
            })
        } else {
          this.arrButtonWords.push(
            {
              id: word,
              label: "-", IPA: "-",
              color: colorPalette.btnDisabled, origColor: colorPalette.btnDisabled,
              selected: false
            })
        }
        if (sliceObj.words[word].text !== null) {
          this.optionsBtnGroupWords.push(
            {
              value: word,
              label: sliceObj.words[word].text,
              color: newColor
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
        // Mantener flags en estructura local de ejecución
        arrCurrentSlices[argSlice].wordSelected = false
        arrCurrentSlices[argSlice].nextToPlay = -1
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
      if (arrCurrentSlices[currSlice].words[argButtonClicked].text === null) return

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
      this.audio.load(fileVoiceTrack)
    },

    muteSoundTrack () {
      if (this.audioSoundTrack === null) return false
      if (this.soundTrackMuted) {
        this.audioSoundTrack.volume = this.volumeSoundTrack / 100
      }
      else { this.audioSoundTrack.volume = 0.0 }
      this.soundTrackMuted = !this.soundTrackMuted
    },

    playPause () {
      this.checkSoundtrack()
      if (this.isVoicePlaying) {
        clearTimeout(timerNextEvent)
        this.isVoicePlaying = false
        this.wavesurfer.pause()
        if (this.animMgr) this.animMgr.pause()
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
      const target = this.lesson ? this.lesson.currentSliceIndex : (currSlice == (arrCurrentSlices.length - 1) ? 0 : currSlice + 1)
      // Do not mutate currSlice yet; let runThisEvent handle it so buttons rebuild correctly
      this.scheduleNextEvent(target, 0, true)
    },

    prevSlice () {
      this.checkSoundtrack()
      if (this.lesson) this.lesson.prevSlice()
      const target = this.lesson ? this.lesson.currentSliceIndex : (currSlice == 0 ? (arrCurrentSlices.length - 1) : (currSlice - 1))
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
      if (argSliceNumber > 0) {
        if (this.animMgr) this.animMgr.fillPrevBar(this.$el, argSliceNumber)
      }
      if (this.animMgr) animation = this.animMgr.playBar(this.$el, argSliceNumber, durThisBar)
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
      // Fallback to arrCurrentSlices if needed
      return [arrCurrentSlices[sliceIdx].words[wordIdx].begin, arrCurrentSlices[sliceIdx].words[wordIdx].end]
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
      return [arrCurrentSlices[sliceIdx].begin, arrCurrentSlices[sliceIdx].end]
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
      return arrCurrentSlices[sliceIdx].maxDuration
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

.groupedButtonWords {
  padding-top: 20px;
}

.ungroupedButtonWords {
  padding-top: 20px;
}

nav {
  box-sizing: border-box;
  display: grid;
  grid-column-gap: 0.5em;
  height: 0.4em;
  padding: 0 0.1em;
  padding-top: 0em;
  width: 100%;
}

nav > div {
  background: rgba(0, 0, 0, 0.25);
  height: 100%;
}

nav > div > div {
  background: $primary;
  height: 100%;
  width: 0%;
}
</style>
