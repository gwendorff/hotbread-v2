// airtableMapper.js
// Transforma registros de Airtable (REST) al arreglo de filas crudas
// esperado por parseLessonData()

function toNum(v, def = null) {
  const n = Number(v)
  return Number.isFinite(n) ? n : def
}

function toBool01(v) {
  if (v === 1 || v === '1' || v === true) return 1
  return 0
}

function toTextOrNull(v) {
  if (v === undefined || v === null) return null
  const s = String(v)
  return s.length ? s : null
}

export function mapAirtableRecordsToRawRows(records = [], { tableName = '' } = {}) {
  const rows = []
  for (let i = 0; i < records.length; i++) {
    const rec = records[i]
    const f = rec?.fields || {}
    rows.push({
      name: f.name || (i === 0 ? `Lesson ${tableName}` : undefined),
      voicefile: f.voicefile || (i === 0 ? '' : undefined),
      msg: f.msg ?? null,
      begin: toNum(f.begin),
      end: toNum(f.end),
      beginslow: toNum(f.beginslow, toNum(f.begin)),
      endslow: toNum(f.endslow, toNum(f.end)),
      isheader: toBool01(f.isheader),
      text: toTextOrNull(f.text),
      ipa: f.ipa || '',
      offset: toNum(f.offset),
      offsetslow: toNum(f.offsetslow, toNum(f.offset)),
      endslice: toBool01(f.endslice),
    })
  }

  // Asegurar que la primera fila lleve nombre/voicefile para el parser
  if (rows.length > 0) {
    // Buscar primeros valores no vacíos en todo el set
    const firstName = rows.find(r => r && r.name)?.name
    const firstVoice = rows.find(r => r && r.voicefile)?.voicefile

    if (!rows[0].name) rows[0].name = firstName || `Lesson ${tableName || ''}`.trim()
    if (!rows[0].voicefile) rows[0].voicefile = firstVoice || `${tableName || ''}`.trim()
  }
  return rows
}

export function mapIndexRecordsToLessonList(records = []) {
  return (records || [])
    .map(r => {
      const f = r?.fields || {}
      const id = f.table || r.id || ''
      const active = f.active !== false
      const title = f.title || ''
      const label = title ? `${id} – ${title}` : id
      return { id, label, active, order: typeof f.order === 'number' ? f.order : null }
    })
    .filter(x => x.id)
}
