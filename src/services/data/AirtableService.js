// AirtableService.js
// Dev-only Airtable access using REST API via fetch. Requires VITE_ env vars.
// IMPORTANT: Using secrets from the client is only acceptable for local development.

const API_KEY = import.meta.env.VITE_AIRTABLE_API_KEY
const BASE_ID = import.meta.env.VITE_AIRTABLE_BASE_ID
const VIEW = import.meta.env.VITE_AIRTABLE_VIEW || 'Grid view'

function assertEnv() {
  if (!API_KEY) throw new Error('VITE_AIRTABLE_API_KEY not configured')
  if (!BASE_ID) throw new Error('VITE_AIRTABLE_BASE_ID not configured')
}

async function fetchAllRecords(tableName, pageSize = 100) {
  assertEnv()
  const encodedTable = encodeURIComponent(tableName)
  const encodedView = encodeURIComponent(VIEW)
  let url = `https://api.airtable.com/v0/${BASE_ID}/${encodedTable}?pageSize=${pageSize}&view=${encodedView}`
  const headers = {
    Authorization: `Bearer ${API_KEY}`,
  }
  const all = []
  let guard = 0
  while (url && guard < 50) {
    const res = await fetch(url, { headers })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`Airtable request failed: ${res.status} ${res.statusText} ${text}`)
    }
    const json = await res.json()
    if (Array.isArray(json.records)) all.push(...json.records)
    if (json.offset) {
      url = `https://api.airtable.com/v0/${BASE_ID}/${encodedTable}?pageSize=${pageSize}&view=${encodedView}&offset=${json.offset}`
    } else {
      url = ''
    }
    guard++
  }
  return all
}

export default {
  async getLessonRecordsByTable(tableName) {
    return await fetchAllRecords(tableName)
  }
}
