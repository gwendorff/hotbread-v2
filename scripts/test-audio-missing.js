#!/usr/bin/env node
// Quick check for audio files presence in public/statics
// Usage:
//   npm run test:audio -- "7.43.3 ng sound end _ŋ_.mp3"
// Optionally set SLOW mode with --slow

import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
if (args.length === 0) {
  console.log('Usage: npm run test:audio -- "<voicefile>.mp3" [--slow]')
  process.exit(1)
}

const slow = args.includes('--slow')
const voiceArg = args.find(a => !a.startsWith('--'))

function buildFileName(base) {
  if (!base) return ''
  if (slow) {
    const idx = base.toLowerCase().lastIndexOf('.mp3')
    if (idx >= 0) return base.slice(0, idx) + '_SLOW.mp3'
    return base + '_SLOW.mp3'
  }
  return base
}

const fileName = buildFileName(voiceArg)
const staticsDir = path.resolve(process.cwd(), 'public', 'statics')
const filePath = path.join(staticsDir, fileName)

const exists = fs.existsSync(filePath)

console.log('Checking file:', filePath)
if (exists) {
  console.log('✅ File exists')
  process.exit(0)
} else {
  console.log('❌ File NOT found')
  // Suggest a nearby file
  const files = fs.existsSync(staticsDir) ? fs.readdirSync(staticsDir) : []
  const suggestion = files.find(f => f.includes(path.basename(voiceArg)))
  if (suggestion) {
    console.log('Did you mean:', suggestion)
  }
  process.exit(2)
}
