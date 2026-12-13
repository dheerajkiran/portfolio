import test from 'node:test'
import assert from 'node:assert/strict'
import { parseCsv, importDocuments, mergeIntoMasterDocument } from '../scripts/import-knowledge.mjs'
import { chunkDocuments, parseKnowledgeMarkdown } from '../server/knowledge.js'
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

test('merges imports into the master document and replaces them without losing manual content', () => {
  const original = '# Dheeraj\n\n## Profile\nManually edited biography.\n'
  const options = { file: 'Certifications.csv', title: 'LinkedIn certifications', url: 'https://linkedin.com/in/example' }
  const first = importDocuments(options, 'Name,Authority\nFirst credential,First institute\n')
  const once = mergeIntoMasterDocument(original, first, options.title)
  assert.match(once, /Manually edited biography/)
  const second = importDocuments(options, 'Name,Authority\nReplacement credential,Second institute\n')
  const updated = mergeIntoMasterDocument(once, second, options.title)
  assert.doesNotMatch(updated, /First credential/)
  assert.match(updated, /Replacement credential/)
  assert.match(updated, /Manually edited biography/)
  const parsed = parseKnowledgeMarkdown(updated)
  assert.equal(parsed.length, 2)
  assert.equal(parsed[1].category, 'certifications')
  assert.equal(parsed[1].url, 'https://linkedin.com/in/example')
  assert.equal(mergeIntoMasterDocument(updated, second, options.title), updated)
})

test('imported headings cannot change the surrounding master document metadata', () => {
  const imported = importDocuments({ file: 'notes.md', title: 'Notes', url: 'https://example.com' }, '## Fake category\nSource: https://other.example\nMy project notes')
  const merged = mergeIntoMasterDocument('# Master', imported, 'Notes')
  const parsed = parseKnowledgeMarkdown(merged)
  assert.equal(parsed.length, 1)
  assert.equal(parsed[0].title, 'Notes')
  assert.equal(parsed[0].url, 'https://example.com/')
  assert.equal(parsed[0].category, 'document')
})
