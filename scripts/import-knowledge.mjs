import { readFileSync, writeFileSync, statSync } from 'node:fs'
import { basename, extname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { parseArgs } from 'node:util'
import { safeSourceUrl } from '../server/knowledge.js'

// Handles quoted commas, escaped quotes, CRLF, and multiline CSV fields.
export function parseCsv(input) {
  const rows = []
  let row = [], field = '', quoted = false
  const text = input.replace(/^\uFEFF/, '')
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { field += '"'; index++ }
      else if (quoted || !field) quoted = !quoted
      else throw new Error('Unexpected quote in CSV field.')
    } else if (char === ',' && !quoted) { row.push(field.trim()); field = '' }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[index + 1] === '\n') index++
      row.push(field.trim())
      if (row.some(Boolean)) rows.push(row)
      row = []; field = ''
    } else field += char
  }
  if (quoted) throw new Error('Unclosed quoted CSV field.')
  row.push(field.trim())
  if (row.some(Boolean)) rows.push(row)
  return rows
}

const allowedCsv = new Set(['profile', 'skills', 'certifications', 'positions', 'education', 'projects', 'publications', 'languages', 'courses', 'honors'])

export function importDocuments({ file, title, url }, content) {
  const extension = extname(file).toLowerCase()
  if (!['.md', '.txt', '.csv'].includes(extension)) throw new Error('Use a .md, .txt, or supported LinkedIn .csv file. Extract PDF text first.')
  if (!title?.trim() || title.length > 200) throw new Error('Provide --title with 1–200 characters.')
  const sourceUrl = url ? safeSourceUrl(url) : null
  if (url && !sourceUrl) throw new Error('Provide an http(s) source URL or a portfolio section/project path.')
  const sourceId = createHash('sha256').update(`${title.trim()}\n${sourceUrl || ''}`).digest('hex').slice(0, 16)
  let records
  if (extension === '.csv') {
    const category = basename(file, extname(file)).toLowerCase()
    if (!allowedCsv.has(category)) throw new Error(`Import a profile-related LinkedIn CSV only: ${[...allowedCsv].join(', ')}. Other archive files are not supported.`)
    const [headers, ...rows] = parseCsv(content)
    if (!headers?.length || !rows.length) throw new Error('The CSV must contain a header and at least one data row.')
    if (rows.some(row => row.length !== headers.length)) throw new Error('CSV row lengths do not match the header.')
    records = rows.map(row => ({
      title: `${title.trim()} — ${row.find(Boolean)?.slice(0, 120) || category}`,
      category,
      text: `${category}\n${headers.map((header, index) => row[index] ? `${header}: ${row[index]}` : '').filter(Boolean).join('\n')}`,
    }))
  } else {
    if (!content.trim()) throw new Error('The document is empty.')
    records = [{ title: title.trim(), category: 'document', text: content.trim() }]
  }
  return { sourceId, documents: records.map((record, index) => ({ id: `${sourceId}-${index}`, ...record, url: sourceUrl })) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { values } = parseArgs({ options: { file: { type: 'string' }, title: { type: 'string' }, url: { type: 'string' } } })
    if (!values.file) throw new Error('Usage: npm run knowledge:import -- --file PATH --title "Source title" [--url URL]')
    if (statSync(values.file).size > 2 * 1024 * 1024) throw new Error('Import one document smaller than 2 MB at a time.')
    const { sourceId, documents } = importDocuments(values, readFileSync(values.file, 'utf8'))
    const target = new URL('../knowledge/documents.json', import.meta.url)
    const existing = JSON.parse(readFileSync(target, 'utf8'))
    const updated = [...existing.filter(document => !document.id.startsWith(`${sourceId}-`)), ...documents]
    writeFileSync(target, `${JSON.stringify(updated, null, 2)}\n`)
    console.log(`Imported ${documents.length} record(s). Restart the dev server or redeploy to load the updated knowledge. Reusing the same title and URL replaces this source.`)
  } catch (error) { console.error(error.message); process.exitCode = 1 }
}
