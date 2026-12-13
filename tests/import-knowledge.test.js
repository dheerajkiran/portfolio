import test from 'node:test'
import assert from 'node:assert/strict'
import { parseCsv, importDocuments } from '../scripts/import-knowledge.mjs'
import { chunkDocuments } from '../server/knowledge.js'
import { createRetriever } from '../server/retrieval.js'

test('parses LinkedIn CSV quoting, BOM, CRLF, and multiline descriptions', () => {
  assert.deepEqual(parseCsv('\uFEFFName,Authority,Description\r\n"Robotics, AI",IBM,"First line\nSecond ""quoted"" line"\r\n'), [
    ['Name', 'Authority', 'Description'], ['Robotics, AI', 'IBM', 'First line\nSecond "quoted" line'],
  ])
  assert.throws(() => parseCsv('Name\n"Unclosed'), /Unclosed/)
})

test('imports certifications and makes previously unknown facts retrievable', () => {
  const options = { file: '/private/tmp/Certifications.csv', title: 'LinkedIn certifications', url: 'https://linkedin.com/in/example' }
  const { documents, sourceId } = importDocuments(options, 'Name,Authority,Started On\nUnderwater Robotics,Example Institute,2025\n')
  assert.equal(documents.length, 1)
  assert.match(documents[0].text, /Authority: Example Institute/)
  const result = createRetriever(chunkDocuments(documents))([{ role: 'user', content: 'What underwater robotics certification does he have?' }])
  assert.match(result[0].title, /Underwater Robotics/)
  assert.equal(importDocuments(options, 'Name,Authority\nUpdated,Institute\n').sourceId, sourceId)
})

test('rejects private archive categories, malformed CSV, unsupported files and unsafe URLs', () => {
  const options = { file: 'Messages.csv', title: 'LinkedIn' }
  assert.throws(() => importDocuments(options, 'Subject\nPrivate'), /profile-related/)
  assert.throws(() => importDocuments({ ...options, file: 'Certifications.csv' }, 'Name,Authority\nOne,Two,Three'), /row lengths/)
  assert.throws(() => importDocuments({ ...options, file: 'paper.pdf' }, 'PDF'), /Extract PDF/)
  assert.throws(() => importDocuments({ ...options, file: 'paper.txt', url: 'javascript:alert(1)' }, 'Text'), /source URL/)
  assert.throws(() => importDocuments({ ...options, file: 'paper.txt' }, '  '), /empty/)
})

test('imports a curated paper with an optional public source URL', () => {
  const { documents } = importDocuments({ file: 'paper.md', title: 'My paper', url: 'https://doi.org/example' }, '# Research\nMy contribution was evaluation.')
  assert.equal(documents[0].url, 'https://doi.org/example')
  assert.match(documents[0].text, /contribution was evaluation/)
})
