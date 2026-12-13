import { knowledgeChunks } from './knowledge.js'

const stopWords = new Set('a an and are as at be been can could did do does for from give had has have he her him his how i in is it me my of on or our please she show some tell than that the their them there these they this those to us use used using was were what when where which who why will with would you your dheeraj kiran enna about'.split(' '))
const aliases = {
  hi: 'profile', hello: 'profile', hey: 'profile', overview: 'profile', background: 'profile', yourself: 'profile',
  certifications: 'certification', certificates: 'certification', certified: 'certification', certificate: 'certification', licenses: 'certification', license: 'certification',
  projects: 'project', built: 'project', build: 'project', developed: 'project',
  skills: 'skill', technologies: 'skill', technology: 'skill', tools: 'skill', stack: 'skill',
  papers: 'publication', paper: 'publication', publications: 'publication', research: 'publication', published: 'publication',
  jobs: 'experience', job: 'experience', work: 'experience', worked: 'experience', employment: 'experience', internships: 'intern',
  degrees: 'education', degree: 'education', study: 'education', studied: 'education', university: 'education',
}

export function tokenize(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+(?:[+#]+)?/gu) || [])
    .filter(word => !stopWords.has(word))
    .map(word => aliases[word] || word)
}

export function createRetriever(chunks) {
  const entries = chunks.map(chunk => {
    const tokens = tokenize(`${chunk.title} ${chunk.title} ${chunk.category || ''} ${chunk.text}`)
    const counts = new Map()
    for (const token of tokens) counts.set(token, (counts.get(token) || 0) + 1)
    return { chunk, counts, length: tokens.length }
  })
  const averageLength = entries.reduce((sum, entry) => sum + entry.length, 0) / (entries.length || 1)
  const frequency = new Map()
  for (const entry of entries) for (const word of entry.counts.keys()) frequency.set(word, (frequency.get(word) || 0) + 1)

  return function retrieve(messages, limit = 8) {
    const question = messages.at(-1)?.content || ''
    let words = [...new Set(tokenize(question))]
    const weights = new Map(words.map(word => [word, 1]))
    // Resolve short follow-ups from the previous visitor question, never from model claims.
    if (/\b(it|its|that|this|those|them|these)\b/i.test(question)) {
      const previous = messages.slice(0, -1).filter(message => message.role === 'user').at(-1)
      for (const word of tokenize(previous?.content || '')) if (!weights.has(word)) weights.set(word, 0.7)
    }
    if (!weights.size && /\b(hi|hello|hey|who|yourself|overview|background)\b/i.test(question)) weights.set('profile', 1)
    words = [...weights.keys()]
    if (!words.length) return []
    const ranked = entries.map(({ chunk, counts, length }) => {
      let score = 0
      for (const word of words) {
        const count = counts.get(word) || 0
        if (!count) continue
        const idf = Math.log(1 + (entries.length - frequency.get(word) + 0.5) / (frequency.get(word) + 0.5))
        score += weights.get(word) * idf * count * 2.2 / (count + 1.2 * (0.25 + 0.75 * length / averageLength))
      }
      return { ...chunk, score }
    }).filter(entry => entry.score > 0).sort((a, b) => b.score - a.score)
    // Bound the prompt even when a document contains unusually long words.
    const selected = []
    let characters = 0
    for (const entry of ranked) {
      if (selected.length >= limit || characters + entry.text.length > 12000) continue
      selected.push(entry)
      characters += entry.text.length
    }
    return selected
  }
}

export const retrieve = createRetriever(knowledgeChunks)

export function citedSources(answer, chunks) {
  const cited = new Set([...answer.matchAll(/\[(\d+)\]/g)].map(match => Number(match[1])))
  return chunks.flatMap((chunk, index) => cited.has(index + 1)
    ? [{ id: index + 1, title: chunk.title, url: chunk.url }]
    : [])
}
