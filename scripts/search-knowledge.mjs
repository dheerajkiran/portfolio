import { retrieve } from '../server/retrieval.js'

const question = process.argv.slice(2).join(' ').trim()
if (!question) {
  console.error('Usage: npm run knowledge:search -- "What certifications does Dheeraj have?"')
  process.exitCode = 1
} else {
  const results = retrieve([{ role: 'user', content: question }])
  if (!results.length) console.log('No matching sources.')
  results.forEach((result, index) => console.log(`[${index + 1}] ${result.title}\n${result.url || 'Imported document'}\n${result.text}\n`))
}
