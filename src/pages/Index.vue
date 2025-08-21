<template>
  <LessonView />
</template>

<script>
import LessonView from '../components/lesson/LessonView.vue'
export default {
  name: 'PageIndex',
  components: { LessonView }
}
</script>
  <q-page
    class
    style="padding-top: 1px;"
  >
    <!-- Progress bar for slices -->
    <div>
      <nav :style="{ gridTemplateColumns: `repeat(${slicesBar.length}, 1fr)` }">
        <div
          v-for="(index) in slicesBar"
          :key="index"
        >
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

// Debugging variables.
var shSched = false // Show scheduling of slices, words, etc.
var shCtrl = false // Show control of data
var maxWordsPerSlice = 5 // If the lesson has no header, put a limit on words per slice.

import { EventBus } from "../services/event-bus.js"
import useAudioPlayer from "../composables/useAudioPlayer"
import AnimationManager from "../services/animations/AnimationManager"
import useLessonData from "../composables/useLessonData"

var lessonFromGSheet = { hasHeader: false, slices: [], index: '' }
var lessonIndex = ''
// NOTE: Google Sheets integration is disabled for browser compatibility
// The google-auth-library and google-spreadsheet packages are designed for Node.js server environments
// and cannot be used directly in the browser due to dependencies on Node.js modules (fs, crypto, etc.)
// 
// For browser-based Google Sheets integration, consider:
// 1. Using Google Sheets API v4 with OAuth2 flow for client-side authentication
// 2. Creating a backend API that handles the Google Sheets integration
// 3. Using Google Apps Script as a bridge


var animation // legacy ref, maintained for minimal changes

function keyOK (argCollection, argProperty) {
  return Object.keys(argCollection).includes(argProperty)
}

function strToDouble (argString) {
  let result = parseFloat(argString.replace(/,/g, '.'))
  result = isNaN(result) ? 0.0 : result
  result = typeof (result) === "undefined" ? 0.0 : result
  return result
}

// Load data form Google Spreadsheet - DISABLED for browser compatibility
// Using static lesson data from tmp/lesson.md
async function loadLessonFromSheet (argLesson) {
  console.warn('[HB] Google Sheets integration is currently disabled for browser compatibility')
  console.warn('[HB] Loading fake fixture lesson data instead')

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

  // Simulate loading
  setTimeout(() => {
    console.log('[HB] Fixture lesson data loaded for: ' + lessonFromGSheet.name)
    EventBus.$emit('googleSheetLoaded')
    EventBus.$emit('lesson:loaded')
  }, 100)
}
var currentLessonHasHeader = false
// Which lesson to show.
var currentLesson = 0

// Get the lesson from data.
var fileVoiceTrack = "statics/2.14.1 Ex. Short Vowels Minimal Sets.mp3"
var arrCurrentSlices = [{ msg: 'Loading...' }]
var currSlice = 0
var prevSlice = 0
var nextSlice = 0
var currentPlayingWord = -1
var timerNextEvent = 0

// Load data from Google Spreadsheet
loadLessonFromSheet(currentLesson)

// Parameters of color.
const colorPalette =
{  btnDone: 'teal',
  btnBaseColor: "light-blue-",
  btnPlaying: "deep-orange",
  btnSelected: "deep-purple",
  btnDisabled: "blue-grey-4",
  btnHeaderBaseColor: "light-green-"
}

// Fixed wait time between slices. Just to create a sense of timing.
const waitNextSlice = 0.5

export default {
  name: 'PageIndex',
  data () {
    return {
      audio: null,
      animMgr: null,
      wavesurfer: null,
      isVoicePlaying: false,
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
      selectedWordOffset: 0.0,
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


    // Initialize services/composables
    this.audio = useAudioPlayer()
    this.animMgr = new AnimationManager()

    // if (!this.checkData()) { return }
    // Create Wave Surfer.
    if (!this.wavesurfer) this.createWaveSurfer()

    // Capture the events of options changed on left drawer.
    EventBus.$on("musicTrackChanged", volumeTrack => {
      // Sound track volume changed.
      this.volumeSoundTrack = volumeTrack / 100
      if (this.audioSoundTrack === null) { return false }
      else {
        this.audioSoundTrack.volume = this.volumeSoundTrack
      }
    })

    EventBus.$on("offsetWordChanged", newOffset => {
      // Offset of current word changed.
      this.selectedWordOffset = newOffset
      console.log("[HB]: Receiving event Change Offset: " + this.selectedWordOffset)
      this.changeWordOffset()
    })

    EventBus.$on("voiceTrackChanged", volumeTrack => {
      // Voice volume changed.
      if (this.wavesurfer && this.wavesurfer.setVolume) {
        this.wavesurfer.setVolume(volumeTrack / 100)
      }
      this.volumeVoiceTrack = volumeTrack / 100
    })

    EventBus.$on("optButtonGroupChanged", newOption => {
      // Voice volume changed.
      this.showGroupButton = newOption
      this.showSingleButtons = !newOption
    })

    EventBus.$on("optSlowVoiceChanged", newOption => {
      // Voice volume changed.
      this.changeVoiceVelocity(newOption)
    })

    EventBus.$on("googleSheetLoaded", arg => {
      // Google Sheet loaded, create new lesson.
      this.notifyUser('Loading Lesson: ' + lessonFromGSheet.index + ' - ' + lessonFromGSheet.name)

      clearTimeout(timerNextEvent) // Clear any timer.
      this.wavesurfer.pause()
      this.isVoicePlaying = false // Stop voice.

      arrCurrentSlices = []
      let thisSlice = {}
      for (var slice = 0; slice < lessonFromGSheet.slices.length; slice++) {
        thisSlice = lessonFromGSheet.slices[slice]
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
            for (var word = 0; word < thisSlice.words.length; word++) {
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
        this.slicesBar.push(slice)
      }
      console.log('arrCurrentSlices:')
      console.log(arrCurrentSlices)

      if (!this.checkData()) {
        arrCurrentSlices = []
        return
      }
      currSlice = 0
      prevSlice = 0
      nextSlice = 0
      currentPlayingWord = -1
      timerNextEvent = 0

      this.slice = null // Just to refresh computed fields.
      this.slice = currSlice
      currentLessonHasHeader = lessonFromGSheet.hasHeader

      // For showing progress bar


    })

    EventBus.$on("fileChosen", argFileList => {
      // MP3 file loaded by user.
      let file = argFileList.target.files[0]
      let isMP3Slow = false
      let fileFromGSheet = lessonFromGSheet.voiceFile
      console.log('[HB]: Selected file : ' + file.name)
      console.log('[HB]: File type : ' + file.type)
      if (file.type === "audio/mp3") {

        if (file.name.indexOf("SLOW") >= 0) {
          fileFromGSheet = lessonFromGSheet.slowVoiceFile
          isMP3Slow = true
        }
      }

      // Verify name from Google Sheet.
      if (fileFromGSheet != file.name) {
        this.notifyUser('The file loaded is not the same registered in Google LessonsDB!', true)
      }

      // Load the MP3 into the Waveform.
      this.wavesurfer.pause()
      this.wavesurfer.loadBlob(file)
      currentLesson = 0
      if (isMP3Slow) {
      }
      let msg = isMP3Slow ? 'Loaded SLOW version of the MP3 File ' : 'Loaded MP3 File '
      this.notifyUser(msg + file.name)
      this.slowVoice = isMP3Slow
      EventBus.$emit('googleSheetLoaded')

    }
    )

    EventBus.$on("lessonSelected", argLessonIndex => {
      loadLessonFromSheet(argLessonIndex)
    }
    )


  }, // async mounted () 


  computed: {

    // Get text to show on page.
    sliceMsg () {
      if (this.keyOK(arrCurrentSlices[this.slice], "msg")) return arrCurrentSlices[this.slice].msg
      return ""
    }
  },


  methods: {

    // Notify user of errors, warning, etc.
    notifyUser (msg, isError = false) {
      this.$q.notify({
        message: msg,
        color: isError ? 'red' : 'teal',
        position: 'top-right'
      })

    },




    // Change velocity of voice.
    changeVoiceVelocity (argOptionSlow) {
      console.log("[HB]: ENTER changeVoiceVelocity : " + argOptionSlow)
      /* TODO
      this.slowVoice = argOptionSlow
      if (argOptionSlow) {
        // Selected slow voice.
        this.wavesurfer.pause()
        fileVoiceTrack = "statics/" + arrMasterLessons[currentLesson].slowVoiceFile
        console.log("[HB]: Slow fileVoiceTrack : " + fileVoiceTrack)
        arrCurrentSlices = arrMasterLessons[currentLesson].slicesSlow
        this.checkData()
        this.wavesurfer.load(fileVoiceTrack);
      } */
    },


    // Handle swipe to go previous or next.
    handleSwipe ({ evt, ...info }) {

      this.infoSwipeEvent = info

      // Native Javascript event: left or right swipe.
      if (info.direction == "left") this.prevSlice()
      else if (info.direction == "right") this.nextSlice()
    },


    // Testing.
    beforeDestroy () {
      console.log("[HB]: beforeDestroy.")
      this.audioSoundTrack.pause()
      delete this.audioSoundTrack
    },


    // Control data & parameters loaded.
    checkData () {
      if (shCtrl) console.log("[HB]: Checking data loaded.")
      if (shCtrl) console.log("[HB]: Length of array of slices: " + arrCurrentSlices.length)
      let countOfHeaderWords = 0

      // Calculate max. length in each word slice.
      for (var slice = 0; slice <= arrCurrentSlices.length - 1; slice++) {
        if (this.showLesson(slice)) {
          if (shCtrl) console.log("[HB]:   Checking word slice = " + slice)

          // Verify number of words.
          if (currentLessonHasHeader && countOfHeaderWords > 0 && countOfHeaderWords != arrCurrentSlices[slice].words.length) {
            this.notifyUser("ERROR: Number of words not equal to Header Words!", true)
            this.notifyUser("At slice " + slice, true)
            return false
          }

          var maxDuration = 0.0

          // Cycle of each word of the slice.
          for (var word = 0; word <= arrCurrentSlices[slice].words.length - 1; word++) {
            if (arrCurrentSlices[slice].words[word].text === null) {
              if (shCtrl) console.log("[HB]:   Word Nro. " + word + " is NULL ")
            }
            else {
              if (shCtrl) console.log("[HB]:   Checking word  = " + arrCurrentSlices[slice].words[word].text)
              var wordBegin = arrCurrentSlices[slice].words[word].begin
              var wordEnd = arrCurrentSlices[slice].words[word].end
              var duration = Number((wordEnd - wordBegin).toFixed(2))
              if (duration > 0) {
                arrCurrentSlices[slice].words[word].duration = duration
                if (shCtrl) console.log("[HB]:   Duration = " + duration.toFixed(2))
                if (duration > maxDuration) { maxDuration = duration }
              }
              else {
                this.notifyUser("ERROR: Duration negative in word definition!", true)
                this.notifyUser("At slice " + slice + ", word " + word, true)
                return false
              }
            }
          }

          arrCurrentSlices[slice].maxDuration = Number((maxDuration).toFixed(2))
          if (shCtrl) console.log("[HB]:   Max duration of word slice = " + maxDuration.toFixed(2))
          arrCurrentSlices[slice].selected = false // Create property.
          if (arrCurrentSlices[slice].header) {
            countOfHeaderWords = arrCurrentSlices[slice].words.length
            if (shCtrl) console.log("[HB]:   Header slice found: Nro. " + slice)
            this.buildHeaderButtons(slice)
          }
        }
        else {
          // If only text, make max duration the plain duration.
          if (shCtrl) console.log("[HB]:   Checking text slice = " + slice)
          arrCurrentSlices[slice].maxDuration = Number((arrCurrentSlices[slice].end - arrCurrentSlices[slice].begin).toFixed(2))
        }
      }
      this.notifyUser("All seems good.")
      return true
    },


    // Build the array of buttons of the current slice.
    buildHeaderButtons (argSlice) {
      // We assume this slice is a header. 
      // Create array of button group option.
      console.log("[HB]:   Building header buttons on slice = " + argSlice)
      this.optionsBtnGroupHeader = []
      var maxColorRange = 7
      var minColorRange = 5
      var nextColor = minColorRange
      var incStep = 1
      var baseColor = colorPalette.btnHeaderBaseColor
      for (var word = 0; word <= arrCurrentSlices[argSlice].words.length - 1; word++) {
        nextColor = nextColor + incStep
        if (nextColor >= maxColorRange) { incStep = -1 }
        if (nextColor <= minColorRange) { incStep = 1 }
        var newColor = baseColor + nextColor
        this.optionsBtnGroupHeader.push(
          {
            value: word,
            label: arrCurrentSlices[argSlice].words[word].text,
            color: newColor,
            icon: 'directions_car'
          }
        )
      }
      // Add property to control if there is any selected word in the header.
      arrCurrentSlices[argSlice].headerWordSelected = false
    },


    // Build the array of buttons of the current slice.
    buildButtons (argSlice) {
      // Verify header.
      this.showHeader = false
      if (currentLessonHasHeader && !arrCurrentSlices[argSlice].header) this.showHeader = true
      // Create detail buttons.
      this.arrButtonWords = []
      this.optionsBtnGroupWords = []
      var maxColorRange = 7
      var minColorRange = 5
      var nextColor = minColorRange
      var incStep = 1
      var baseColor = colorPalette.btnBaseColor
      for (var word = 0; word <= arrCurrentSlices[argSlice].words.length - 1; word++) {
        nextColor = nextColor + incStep
        if (nextColor >= maxColorRange) { incStep = -1 }
        if (nextColor <= minColorRange) { incStep = 1 }
        var newColor = baseColor + nextColor
        // Separated buttons option.
        if (arrCurrentSlices[argSlice].words[word].text !== null) {
          this.arrButtonWords.push(
            {
              id: word, label: arrCurrentSlices[argSlice].words[word].text,
              IPA: arrCurrentSlices[argSlice].words[word].IPA,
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
        // Detaild button group option.
        if (arrCurrentSlices[argSlice].words[word].text !== null) {
          this.optionsBtnGroupWords.push(
            {
              value: word,
              label: arrCurrentSlices[argSlice].words[word].text,
              color: newColor //"toggle-color": colorPalette.btnSelected,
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
        // Add property to control if there is any selected word.
        arrCurrentSlices[argSlice].wordSelected = false
        // Register which word is scheduled to be played next.
        arrCurrentSlices[argSlice].nextToPlay = -1
      }
    },


    // Find the next correct selected button to play.
    getNextSelected (argNextToPlay) {

      // Is there any selected button to the right?
      for (var eachBtn = argNextToPlay; eachBtn <= this.arrButtonWords.length - 1; eachBtn++) {
        if (this.arrButtonWords[eachBtn].selected) {
          return eachBtn
        }
      }
      // If not, find the first selected button from the begining.
      for (var eachBtn = 0; eachBtn <= argNextToPlay; eachBtn++) {
        if (this.arrButtonWords[eachBtn].selected) {
          return eachBtn
        }
      }
      // Not found any selected. Go first.
      return 0
    },


    // Click on button header.
    onWordHeader () {
      console.log("[HB]: Entering onWordHeader: Word: " + this.btnGroupModelHeader)
      this.btnGroupModelHeader = -1
    },


    // A word button is selected by user.
    onWord (argButtonClicked) {

      // If clicked from Button Group, the argument es null.
      if (argButtonClicked == null) {
        argButtonClicked = this.btnGroupModel
        this.btnGroupModel = null
      }

      console.log("[HB]: Entering onWord with argButtonClicked" + argButtonClicked)
      if (arrCurrentSlices[currSlice].words[argButtonClicked].text === null) return

      console.log("[HB]:   button cliked: " + argButtonClicked)
      console.log("[HB]:   next To Play: " + arrCurrentSlices[currSlice].nextToPlay)

      var anyBtnSelected = false
      if (this.arrButtonWords[argButtonClicked].selected) {
        // DE-activating button word.
        this.arrButtonWords[argButtonClicked].selected = false
        this.arrButtonWords[argButtonClicked].color = this.arrButtonWords[argButtonClicked].origColor
        this.optionsBtnGroupWords[argButtonClicked].color = this.arrButtonWords[argButtonClicked].origColor

        for (var btn = 0; btn <= this.arrButtonWords.length - 1; btn++) {
          if (this.arrButtonWords[btn].selected) {
            anyBtnSelected = true
            break
          }
        }
      } else {
        // Activating button word.
        this.arrButtonWords[argButtonClicked].selected = true
        this.arrButtonWords[argButtonClicked].color = colorPalette.btnSelected
        this.optionsBtnGroupWords[argButtonClicked].color = colorPalette.btnSelected
        anyBtnSelected = true
      }
      arrCurrentSlices[currSlice].wordSelected = anyBtnSelected
      if (anyBtnSelected) {
        // Clear other colors.
        for (var btn = 0; btn <= this.arrButtonWords.length - 1; btn++) {
          if (!this.arrButtonWords[btn].selected) {
            this.arrButtonWords[btn].color = colorPalette.btnDisabled
            this.optionsBtnGroupWords[btn].color = colorPalette.btnDisabled
          }
        }
      } else {
        // No one selected. Return to original color other colors.
        for (var btn = 0; btn <= this.arrButtonWords.length - 1; btn++) {
          this.arrButtonWords[btn].color = this.arrButtonWords[btn].origColor
          this.optionsBtnGroupWords[btn].color = this.arrButtonWords[btn].origColor
        }
      }

      let nextToPlay = 0
      if (this.arrButtonWords[argButtonClicked].selected && argButtonClicked != arrCurrentSlices[currSlice].nextToPlay) {
        nextToPlay = argButtonClicked
      }
      else {
        // Get next word to play.
        nextToPlay = this.getNextSelected(arrCurrentSlices[currSlice].nextToPlay)
      }

      console.log("[HB]:   arrCurrentSlices[this.slice].wordSelected: " + arrCurrentSlices[currSlice].wordSelected)
      console.log("[HB]:   New Next To Play: " + nextToPlay)

      if (nextToPlay != arrCurrentSlices[currSlice].nextToPlay) {
        this.scheduleNextEvent(currSlice, nextToPlay, true)
      }
    },


    // Check sound track.
    changeWordOffset () {
      // Change offset current word.
      if (this.arrayOK(arrCurrentSlices, currSlice))
        if (this.arrayOK(arrCurrentSlices[currSlice].words, currentPlayingWord)) {
          this.selectedWordOffset = Number((-this.selectedWordOffset / 100).toFixed(4))
          console.log("[HB]: Setting new offset: " + this.selectedWordOffset)
          arrCurrentSlices[currSlice].words[currentPlayingWord].offset = this.selectedWordOffset
        }
    },


    // Is this a word lesson?
    showLesson (argSlice) {
      if (this.arrayOK(arrCurrentSlices, argSlice)) {
        if (this.keyOK(arrCurrentSlices[argSlice], "words")) {
          if (arrCurrentSlices[argSlice].words.length > 0) { return true }
        }
      }
      return false
    },


    // Is this only text?
    showMsg (argSlice = 0) {
      if (arrCurrentSlices[argSlice].msg === null) { return false }
      else { return true }
    },


    // Create waveform
    createWaveSurfer () {
      // Use audio service to create and load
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


    // Mute soundtrack
    muteSoundTrack () {
      if (this.audioSoundTrack === null) return false
      if (this.soundTrackMuted) {
        this.audioSoundTrack.volume = this.volumeSoundTrack / 100
      }
      else { this.audioSoundTrack.volume = 0.0 }
      this.soundTrackMuted = !this.soundTrackMuted
    },


    // Play / Pause from any control.
    playPause () {
      this.checkSoundtrack()
      if (this.isVoicePlaying) {
      // I'm stopping. Clear timer.
      clearTimeout(timerNextEvent)
      this.isVoicePlaying = false
      this.wavesurfer.pause()

      // Pause animation
      if (this.animMgr) this.animMgr.pause()
      }
      else
      // I'm starting to play
      {
        this.isVoicePlaying = true
        this.scheduleNextEvent(currSlice, 0, true)
      }
    },

    checkSoundtrack () {
      if (this.audioSoundTrack === null) {
        // Start soundtrack
        this.audioSoundTrack = new Audio('statics/Soundtrack.mp3')
        this.audioSoundTrack.volume = this.volumeSoundTrack / 100
        this.audioSoundTrack.play()
      }

    },

    // User selected next slice.
    nextSlice () {
      this.checkSoundtrack()
      this.scheduleNextEvent(currSlice == (arrCurrentSlices.length - 1) ? 0 : currSlice + 1, 0, true)
    },


    // User selected previous slice.
    prevSlice () {
      this.checkSoundtrack()
      this.scheduleNextEvent(currSlice == 0 ? (arrCurrentSlices.length - 1) : (currSlice - 1), 0, true)
    },


    // Activate next word to play, and de-activate previous one.
    activateWord (argSliceNumber, wordToPlay, wordJustPlayed) {

      if (wordJustPlayed >= 0 && argSliceNumber == currSlice) {
        if (this.arrButtonWords[wordJustPlayed].selected) {
          // Selected. Leave it ON.
          this.arrButtonWords[wordJustPlayed].color = colorPalette.btnSelected
          this.optionsBtnGroupWords[wordJustPlayed].color = colorPalette.btnSelected
        }
        else {
          // Not selected. 
          if (arrCurrentSlices[argSliceNumber].wordSelected) {
            // There're other selected. Disable this.
            this.arrButtonWords[wordJustPlayed].color = colorPalette.btnDisabled
            this.optionsBtnGroupWords[wordJustPlayed].color = colorPalette.btnDisabled
          }
          else {
            // There're NOT ANY other selected. 
            if (currSlice == argSliceNumber && wordToPlay != 0) {
              // We're in the same slice. Mark it done.
              this.arrButtonWords[wordJustPlayed].color = colorPalette.btnDone
              this.optionsBtnGroupWords[wordJustPlayed].color = colorPalette.btnDone            }
          }
        }
      }
      // Mark current playing word.
      this.arrButtonWords[wordToPlay].color = colorPalette.btnPlaying
      this.optionsBtnGroupWords[wordToPlay].color = colorPalette.btnPlaying

    },


    // Runs this event as soon as possible.
    runThisEvent (argSliceNumber, argWord = 0) {
      if (shSched) console.log("[HB]: Running Slice: " + argSliceNumber + ", Word: " + argWord + ", Time Track: " + this.audioSoundTrack.currentTime)

      var nextWordToSchedule = 0
      var nextSliceToPlay = argSliceNumber
      this.wavesurfer.pause()
      var currPlayDuration = 0.0
      // Request of execution now.
      if (this.showLesson(argSliceNumber)) {
        // Showing lesson.
        if (currSlice != argSliceNumber || this.arrButtonWords.length == 0) {
          // Change of slice.           
          // First word. 
          this.buildButtons(argSliceNumber)
          this.playAnimation(argSliceNumber, this.arrButtonWords.length)
        }
        this.activateWord(argSliceNumber, argWord, currentPlayingWord)
        currentPlayingWord = argWord
        this.showButtons = true

        // Play word sound.
        this.wavesurfer.play(arrCurrentSlices[argSliceNumber].words[argWord].begin, arrCurrentSlices[argSliceNumber].words[argWord].end)

        // Send new offset of playing word.
        let actualOffset = this.getOffset(argSliceNumber, currentPlayingWord, false)
        EventBus.$emit('getOffsetCurrent', actualOffset)

        if (arrCurrentSlices[argSliceNumber].wordSelected) {
          // There're buttons selected. Choose next selected word.
          let nextSelectedWord = this.getNextSelected(argWord + 1)
          if (shSched) console.log("[HB]:   getNextSelected: " + nextSelectedWord)
          if (nextSelectedWord >= 0) {
            nextWordToSchedule = nextSelectedWord
          }
        } else {
          if (argWord < arrCurrentSlices[argSliceNumber].words.length - 1) {
            // Same slice, next word.
            nextWordToSchedule = argWord + 1
          } else {
            // Last word of slice. Get next slice.
            nextWordToSchedule = 0
            nextSliceToPlay = (argSliceNumber == (arrCurrentSlices.length - 1)) ? 0 : argSliceNumber + 1

          }
        }

      } else {
        // Play text.
        this.showButtons = false

        this.wavesurfer.play(arrCurrentSlices[argSliceNumber].begin, arrCurrentSlices[argSliceNumber].end)
        this.playAnimation(argSliceNumber, 0)
        if (shSched) console.log("[HB]: Showing text --> ")
        if (shSched) console.log("[HB]:                  " + arrCurrentSlices[argSliceNumber].msg)

        nextSliceToPlay = (argSliceNumber == (arrCurrentSlices.length - 1)) ? 0 : argSliceNumber + 1
        if (shSched) console.log("[HB]:   --> Next schedule at slice " + nextSliceToPlay)
      }
      currSlice = argSliceNumber
      this.slice = currSlice
      this.isVoicePlaying = true
      this.scheduleNextEvent(nextSliceToPlay, nextWordToSchedule, false)
    },


    // Play animation of IG Progress Bar.
    playAnimation (argSliceNumber, argWordCount) {
      console.log("[HB]: Enter playAnimation, with argSliceNumber/argWordCount: " + argSliceNumber.toFixed(0) + "/" + argWordCount.toFixed(0))
      var objTarget = document.querySelectorAll('nav > div')[argSliceNumber].children[0]
      if (argWordCount === 0) {
        // Is it's a text lesson.
        var durThisBar = (arrCurrentSlices[argSliceNumber].end - arrCurrentSlices[argSliceNumber].begin) * 1000
      } else {
        // Calculate number of compasses that will play.
        var durThisBar = 2 * argWordCount * 1000
      }
      if (argSliceNumber === 17) { durThisBar = 7790 }
      console.log("[HB] argSliceNumber/durThisBar: " + argSliceNumber.toFixed(0) + '/' + durThisBar.toFixed(2))

      if (argSliceNumber > 0) {
        if (this.animMgr) this.animMgr.fillPrevBar(this.$el, argSliceNumber)
      }

      // Keep legacy var updated for minimal change
      if (this.animMgr) animation = this.animMgr.playBar(this.$el, argSliceNumber, durThisBar)

    },

    // Verify if array value is OK
    arrayOK (argArray, argIndex) {
      return (argIndex >= 0 && argIndex <= argArray.length - 1)
    },

    // Verify if key of collection is OK.
    keyOK (argCollection, argProperty) {
      return Object.keys(argCollection).includes(argProperty)
    },

    getOffset (argSliceNumber, argWord = 0, argGetKnob = false) {

      if (this.selectedWordOffset > 0 && argGetKnob) return -(this.selectedWordOffset / 100)

      let newOffset = 0
      if (this.arrayOK(arrCurrentSlices, argSliceNumber)) {
        if (this.keyOK(arrCurrentSlices[argSliceNumber], "words")) {
          if (this.arrayOK(arrCurrentSlices[argSliceNumber].words, argWord)) {
            if (this.keyOK(arrCurrentSlices[argSliceNumber].words[argWord], "offset")) {
              newOffset = arrCurrentSlices[argSliceNumber].words[argWord].offset
            } else if (this.keyOK(arrCurrentSlices[argSliceNumber], "offset")) {
              newOffset = arrCurrentSlices[argSliceNumber].offset
            }
            return newOffset

          }
        }
      }
      return 0.0
    },

    // Schedule next sound event.
    scheduleNextEvent (argSliceNumber, argWord = 0, argSkip = false) {

      clearTimeout(timerNextEvent)
      var soundTrackPos = this.audioSoundTrack.currentTime
      if (shSched) console.log("[HB]: Scheduling Slice: " + argSliceNumber + ", Word: " + argWord)
      if (shSched) console.log("[HB]:   Sound Track Pos.: " + soundTrackPos.toFixed(2))
      if (shSched) console.log("[HB]:   Skip: " + argSkip)

      var currPlayDuration = arrCurrentSlices[currSlice].maxDuration
      if (shSched) console.log("[HB]:   Current duration : " + currPlayDuration.toFixed(2))

      if (arrCurrentSlices[argSliceNumber].wordSelected) {
        // There're buttons selected. Choose next selected word.
        let nextSelectedWord = this.getNextSelected(argWord)
        if (shSched) console.log("[HB]:   getNextSelected: " + nextSelectedWord)
        if (nextSelectedWord >= 0) {
          argWord = nextSelectedWord
        }
      }

      if (argSkip) {
        // TODO verify when coming from word lesson.
        // If Skip, maybe don' wait current playing.
        //if (!this.showLesson(currSlice) || !this.wavesurfer.isPlaying()) {
        // Current slice is only text OR not sound executing.
        currPlayDuration = 0.0
        //}
      }

      // What kind is the slice we're scheduling?
      if (this.showLesson(argSliceNumber)) {
        // A word lesson
        if (arrCurrentSlices[argSliceNumber].words[argWord].text === null) {
          if (shSched) console.log("[HB]:   Found a NULL Word. Rescheduling. ")
          if (argWord < arrCurrentSlices[argSliceNumber].words.length - 1) {
            // Same slice, next word.
            var nextWordToSchedule = argWord + 1
            var nextSliceToPlay = argSliceNumber
          } else {
            // Last word of slice. Get next slice.
            var nextWordToSchedule = 0
            var nextSliceToPlay = (argSliceNumber == (arrCurrentSlices.length - 1)) ? 0 : argSliceNumber + 1

          }
          this.scheduleNextEvent(nextSliceToPlay, nextWordToSchedule)
          return
        }
        if (shSched) console.log("[HB]:   Scheduling Word: " + arrCurrentSlices[argSliceNumber].words[argWord].text)

        if (argWord == 0) {
          // If first word, add waiting between slices.
          // currPlayDuration = currPlayDuration + waitNextSlice
        }

        var wordsPerCompass = 1 // How many words should Amanda say each compass.
        var compassSecs = 2 // How many seconds play each compass
        var soundTrackPosEnd = soundTrackPos + currPlayDuration
        var beginNextCompass = (Math.trunc(soundTrackPosEnd / compassSecs) + 1) * compassSecs
        var waitTrack = beginNextCompass - soundTrackPosEnd

        if (shSched) console.log("[HB]:   beginNextCompass: " + beginNextCompass.toFixed(2))
        if (shSched) console.log("[HB]:   Current word Duration: " + currPlayDuration.toFixed(2))
        if (shSched) console.log("[HB]:   Sound Track Pos End: " + soundTrackPosEnd.toFixed(2))
        if (shSched) console.log("[HB]:   Wait Track: " + waitTrack.toFixed(2))

        // Offset of each word. It depends on the slicing of the MP3.
        var wordOffset = this.getOffset(argSliceNumber, argWord, true)
        if (shSched) console.log("[HB]    wordOffset: " + wordOffset.toFixed(2))

        var totalWaiting = currPlayDuration + waitTrack + wordOffset
        if (shSched) console.log("[HB]:   Total Waiting : " + totalWaiting.toFixed(2))

        // Check for possible negative waiting.
        if (totalWaiting < 0) return false

        // Register next word scheduled to play.
        arrCurrentSlices[argSliceNumber].nextToPlay = argWord
        // Schedule execution.
        timerNextEvent = setTimeout(function () {
          this.runThisEvent(argSliceNumber, argWord)
        }.bind(this), (totalWaiting) * 1000)

      } else {
        // Scheduling a text lesson.
        if (shSched) console.log("[HB]:   Time to wait next text: " + currPlayDuration.toFixed(2))
        timerNextEvent = setTimeout(function () {
          this.runThisEvent(argSliceNumber)
        }.bind(this), (currPlayDuration + waitNextSlice) * 1000)
      }
    }
  }
}

// Global TODO
/*

MUST
- Func. de grabación de voz.
- Implementar interfaz IG Story.
- Corregir errores informados por Kampers.
- Func. de logging de actividad UX detallada.
- Rediseño CSS.
- Mostrar IPA palabra actual.

MAYBE
- Func. línea de tiempo de prácticas.

*/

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


