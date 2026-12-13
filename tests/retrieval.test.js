import test from 'node:test'
import assert from 'node:assert/strict'
import { retrieve, createRetriever, citedSources } from '../server/retrieval.js'
import { chunkDocuments, safeSourceUrl } from '../server/knowledge.js'

const ask = content => retrieve([{ role: 'user', content }])

test('retrieves each portfolio topic and all existing certifications', () => {
  const certifications = ask('What licenses and certifications does Dheeraj have?')
  assert.equal(certifications.filter(source => source.category === 'certifications').length, 4)
  assert.match(certifications.map(source => source.text).join(' '), /AWS Certified Solutions Architect/)
  for (const [question, category] of [
    ['Tell me about his experience', 'experience'],
    ['What projects has he built?', 'projects'],
    ['What are his technical skills?', 'skills'],
    ['What papers has he published?', 'publications'],
    ['Where did he study?', 'education'],
    ['Who is Dheeraj?', 'profile'],
    ['Hello', 'profile'],
  ]) assert.equal(ask(question)[0]?.category, category, question)
})

test('ranks a specific project above general portfolio matches', () => {
  assert.match(ask('Tell me about the assistive vision system and YOLOv8')[0].title, /Assistive Vision/)
  assert.match(ask('What is the DOI of the dementia paper?')[0].text, /10\.1109\/ICETSIS/)
})

test('uses visitor history to resolve a follow-up and ignores assistant claims', () => {
  const results = retrieve([
    { role: 'user', content: 'Tell me about the assistive vision project' },
    { role: 'assistant', content: 'An unsupported claim about quantum zebras' },
    { role: 'user', content: 'What hardware does it use?' },
  ])
  assert.match(results[0].title, /Assistive Vision/)
  assert.equal(retrieve([{ role: 'assistant', content: 'YOLOv8' }, { role: 'user', content: 'What about it?' }]).length, 0)
})

test('returns no evidence for unsupported questions', () => {
  assert.deepEqual(ask('What is his salary?'), [])
  assert.deepEqual(ask('quantum zebras'), [])
})

test('bounds retrieved context and overlapping document chunks', () => {
  const chunks = chunkDocuments([{ id: 'long', title: 'Robotics notes', text: 'robotics '.repeat(1000), url: 'javascript:alert(1)' }])
  assert.ok(chunks.length > 1)
  assert.ok(chunks.every(chunk => chunk.text.split(' ').length <= 180 && chunk.url === null))
  const results = createRetriever(chunks)([{ role: 'user', content: 'robotics' }], 3)
  assert.equal(results.length, 3)
  assert.ok(results.reduce((total, chunk) => total + chunk.text.length, 0) <= 12000)
})

test('returns only cited, server-known source links', () => {
  const chunks = [{ title: 'First', url: '/#about' }, { title: 'Second', url: '/#skills' }]
  assert.deepEqual(citedSources('A claim [2]. Another [2]. Invalid [999].', chunks), [{ id: 2, title: 'Second', url: '/#skills' }])
  assert.deepEqual(citedSources('No factual claims.', chunks), [])
  assert.equal(safeSourceUrl('javascript:alert(1)'), null)
  assert.equal(safeSourceUrl('//evil.example'), null)
  assert.equal(safeSourceUrl('https://example.com/paper'), 'https://example.com/paper')
})
