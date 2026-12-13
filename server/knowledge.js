import { readFileSync } from 'node:fs'
import { profile, education, skills, projects, experience, publications, certifications } from '../src/data/resume.js'

export function safeSourceUrl(value) {
  if (typeof value !== 'string') return null
  if (/^\/#[-\w]+$/.test(value) || /^\/projects\/[-\w]+$/.test(value)) return value
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : null
  } catch { return null }
}

function describe(value) {
  return Object.entries(value)
    .filter(([key]) => !['slug', 'url', 'resumeUrl', 'experience'].includes(key))
    .map(([key, item]) => `${key}: ${Array.isArray(item) ? item.join('; ') : item}`)
    .join('\n')
}

export function portfolioDocuments() {
  const records = (items, category, title, url) => items.map((item, index) => ({
    id: `${category}-${index}`, title: title(item), category,
    url: typeof url === 'function' ? url(item) : url,
    text: `${category}\n${describe(item)}`,
  }))
  return [
    { id: 'profile', title: 'Dheeraj Kiran Enna — profile and contact', category: 'profile', url: '/#about', text: describe(profile) },
    ...records(education, 'education', item => item.school, '/#about'),
    ...records(skills, 'skills', item => `${item.group} skills`, '/#skills'),
    ...records(projects, 'projects', item => item.title, item => `/projects/${item.slug}`),
    ...records(experience, 'experience', item => `${item.role} — ${item.org}`, '/#experience'),
    ...records(publications, 'publications', item => item.title, item => item.url),
    ...records(certifications, 'certifications', item => item.name, '/#publications'),
  ]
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

const imported = JSON.parse(readFileSync(new URL('../knowledge/documents.json', import.meta.url), 'utf8'))
export const knowledgeChunks = chunkDocuments([...portfolioDocuments(), ...imported])
