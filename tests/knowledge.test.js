import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseKnowledgeMarkdown, chunkDocuments } from '../server/knowledge.js'
import { createRetriever } from '../server/retrieval.js'
import { profile, education, skills, projects, experience, publications, certifications } from '../src/data/resume.js'

test('master document retains the existing public portfolio facts', () => {
  const markdown = readFileSync(new URL('../knowledge/dheeraj-kiran-enna.md', import.meta.url), 'utf8')
  for (const value of [profile.name, profile.email, profile.phone, profile.github, profile.linkedin,
    ...education.flatMap(item => [item.school, item.degree, item.detail]),
    ...skills.flatMap(item => item.items), ...projects.map(item => item.title),
    ...experience.map(item => item.role), ...publications.flatMap(item => [item.title, item.doi]),
    ...certifications.flatMap(item => [item.name, item.issuer]),
  ]) assert.ok(markdown.includes(value), `Missing portfolio fact: ${value}`)
  assert.ok(markdown.includes('denna@asu.edu'))
})

test('inherits sources and categories without mixing adjacent sections', () => {
  const documents = parseKnowledgeMarkdown('# Profile document\nEditorial text\n\n## Education\nSource: /#about\n\n### First School\nDegree: Robotics\n\n### Second School\nSource: https://example.com/second\nDegree: Computing\n\n## Projects\n### Perception\nPipeline notes')
  assert.equal(documents.length, 3)
  assert.equal(documents[0].url, '/#about')
  assert.equal(documents[1].url, 'https://example.com/second')
  assert.equal(documents[1].category, 'education')
  assert.equal(documents[2].category, 'projects')
  assert.equal(documents[2].url, null)
  assert.doesNotMatch(documents.map(item => item.text).join('\n'), /Editorial text|Source:/)
  assert.doesNotMatch(documents[0].text, /Computing/)
  assert.equal(new Set(documents.map(item => item.id)).size, documents.length)
})

test('retrieval picks up edits to the master document without resume.js or a generated index', () => {
  const markdown = '# Master\n## Projects\n### Ocean robot\nSource: /#projects\nBuilt an underwater navigation robot with acoustic localization.'
  const search = createRetriever(chunkDocuments(parseKnowledgeMarkdown(markdown)))
  const results = search([{ role: 'user', content: 'What acoustic localization project has he built?' }])
  assert.equal(results[0].title, 'Ocean robot')
  assert.match(results[0].text, /acoustic localization/)
  assert.equal(results[0].url, '/#projects')
})

test('does not parse headings or source overrides inside fenced examples', () => {
  const documents = parseKnowledgeMarkdown('## Projects\nSource: /#projects\n### Robot\n```md\n## Fake heading\nSource: javascript:alert(1)\n```\nReal project notes\n### Another\nOther notes')
  assert.equal(documents.length, 2)
  assert.equal(documents[0].url, '/#projects')
  assert.equal(documents[1].url, '/#projects')
})
