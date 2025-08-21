/**
 * LessonParser
 * Transforms raw lesson rows into the normalized app model
 * Keeps the exact shape currently consumed by Index.vue
 */
export default function parseLessonData(rawRows = []) {
  if (!Array.isArray(rawRows)) throw new Error('parseLessonData expects an array of rows')

  const slices = []
  let currentSlice = { header: false, words: [], msg: null }
  let hasHeader = false
  let lessonName = ''
  let voiceFile = ''
  let slowVoiceFile = ''

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i]

    // Get lesson info from first row
    if (i === 0 && row.name) {
      lessonName = row.name
      voiceFile = `${row.voicefile}.mp3`
      slowVoiceFile = `${row.voicefile}_SLOW.mp3`
    }

    // Handle message-only slices (msg with no text)
    if (row.msg && !row.text) {
      currentSlice.msg = row.msg
      currentSlice.beginNormal = row.begin
      currentSlice.endNormal = row.end
      currentSlice.beginSlow = row.beginslow
      currentSlice.endSlow = row.endslow
    }

    // Header start
    if (row.isheader === 1) {
      if (currentSlice.words.length > 0 || currentSlice.msg) {
        slices.push(currentSlice)
      }
      currentSlice = { header: true, words: [], msg: 'Vowel sounds' }
      hasHeader = true
    }

    // Word rows
    if (row.text && row.text !== 'null') {
      const word = {
        text: row.text,
        IPA: row.ipa,
        beginNormal: row.begin,
        endNormal: row.end,
        offsetNormal: row.offset ? -row.offset : 0,
        beginSlow: row.beginslow,
        endSlow: row.endslow,
        offsetSlow: row.offsetslow ? -row.offsetslow : 0,
      }
      currentSlice.words.push(word)
    }

    // End of slice
    if (row.endslice === 1) {
      if (currentSlice.words.length > 0) {
        currentSlice.beginNormal = currentSlice.words[0].beginNormal
        currentSlice.endNormal = currentSlice.words[currentSlice.words.length - 1].endNormal
        currentSlice.beginSlow = currentSlice.words[0].beginSlow
        currentSlice.endSlow = currentSlice.words[currentSlice.words.length - 1].endSlow
      }
      slices.push(currentSlice)
      currentSlice = { header: false, words: [], msg: null }
    }
  }

  // push any remaining slice
  if (currentSlice.words.length > 0 || currentSlice.msg) {
    slices.push(currentSlice)
  }

  return {
    hasHeader,
    slices,
    index: 'Lesson 1',
    name: lessonName || 'Short Vowel Minimal Sets',
    voiceFile: voiceFile || '2.14.1 Ex. Short Vowels Minimal Sets.mp3',
    slowVoiceFile: slowVoiceFile || '2.14.1 Ex. Short Vowels Minimal Sets_SLOW.mp3',
  }
}
