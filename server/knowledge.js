import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export function safeSourceUrl(value) {
  if (typeof value !== 'string') return null
  if (/^\/#[-\w]+$/.test(value) || /^\/projects\/[-\w]+$/.test(value) || value === '/Resume.pdf') return value
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : null
  } catch { return null }
}

export function parseKnowledgeMarkdown(markdown) {
  const documents = []
  const scopes = []
  let current, fence
  const finish = () => {
    const text = current?.lines.join('\n').trim()
    if (!text) return
    const path = scopes.map(scope => scope.title).join(' > ')
    const id = createHash('sha256').update(`${path}\n${documents.length}`).digest('hex').slice(0, 16)
    documents.push({ id, title: current.title, category: current.category, url: current.url, text: `${path}\n${text}` })
  }
  for (const line of markdown.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const delimiter = line.match(/^\s*(`{3,}|~{3,})/)
    if (delimiter) {
      if (!fence) fence = delimiter[1]
      else if (delimiter[1][0] === fence[0] && delimiter[1].length >= fence.length) fence = null
      current?.lines.push(line)
      continue
    }
    if (fence) { current?.lines.push(line); continue }
    const heading = line.match(/^(#{2,6})\s+(.+?)\s*#*\s*$/)
    if (heading) {
      finish()
      const level = heading[1].length
      while (scopes.length && scopes.at(-1).level >= level) scopes.pop()
      const parent = scopes.at(-1)
      current = {
        level, title: heading[2], lines: [], url: parent?.url || null,
        category: parent?.category || heading[2].toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      }
      scopes.push(current)
    } else if (current) {
      const source = line.match(/^Source:\s*(.*?)\s*$/)
      const category = line.match(/^Category:\s*([a-z-]+)\s*$/)
      if (source) current.url = safeSourceUrl(source[1])
      else if (category) current.category = category[1]
      else if (!/^\s*<!--.*-->\s*$/.test(line)) current.lines.push(line)
    }
  }
  finish()
  return documents
}

export function chunkDocuments(documents, size = 180, overlap = 30) {
  return documents.flatMap(document => {
    const words = document.text.trim().split(/\s+/)
    const chunks = []
    for (let start = 0; start < words.length; start += size - overlap) {
      chunks.push({ ...document, id: `${document.id}:${chunks.length}`, url: safeSourceUrl(document.url), text: words.slice(start, start + size).join(' ') })
      if (start + size >= words.length) break
    }
    return chunks
  })
}

const masterDocument = readFileSync(new URL('../knowledge/dheeraj-kiran-enna.md', import.meta.url), 'utf8')
export const knowledgeChunks = chunkDocuments(parseKnowledgeMarkdown(masterDocument))
