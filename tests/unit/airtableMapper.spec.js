import { describe, it, expect } from 'vitest'
import { mapAirtableRecordsToRawRows } from '../../src/services/data/airtableMapper'
import parseLessonData from '../../src/services/data/LessonParser'

function rec(fields) { return { id: 'rec1', fields } }

describe('airtableMapper -> parseLessonData integration', () => {
  it('maps records to rows compatible with LessonParser', () => {
    const records = [
      rec({ name: 'Short Vowels', voicefile: '2.14.1 Ex. Short Vowels Minimal Sets', isheader: 1, msg: 'Vowel sounds', text: null, beginslow: 0, endslow: 1, begin: 0, end: 1, endslice: 1 }),
      rec({ text: 'cat', ipa: 'kæt', begin: 1, end: 1.5, beginslow: 1, endslow: 1.6, offset: 0, offsetslow: 0, endslice: 0 }),
      rec({ text: 'bat', ipa: 'bæt', begin: 1.5, end: 2.0, beginslow: 1.6, endslow: 2.1, offset: 0, offsetslow: 0, endslice: 1 })
    ]

    const rows = mapAirtableRecordsToRawRows(records, { tableName: '2.14.1' })
    const parsed = parseLessonData(rows)

    expect(parsed).toBeTruthy()
    expect(Array.isArray(parsed.slices)).toBe(true)
    expect(parsed.slices.length).toBeGreaterThan(0)
    // First slice could be header, ensure model fields exist
    expect(parsed).toHaveProperty('hasHeader')
    expect(parsed).toHaveProperty('voiceFile')
    expect(parsed).toHaveProperty('slowVoiceFile')
  })
})
