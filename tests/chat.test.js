import test, { beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/chat.js'

const originalFetch = globalThis.fetch
const keys = ['CHAT_PROVIDER', 'CHAT_MODEL', 'OPENAI_API_KEY', 'ANTHROPIC_API_KEY']
let environment

beforeEach(() => {
  environment = Object.fromEntries(keys.map(key => [key, process.env[key]]))
  process.env.CHAT_PROVIDER = 'anthropic'
  process.env.CHAT_MODEL = 'test-model'
  process.env.ANTHROPIC_API_KEY = 'test-key'
})
afterEach(() => {
  globalThis.fetch = originalFetch
  for (const [key, value] of Object.entries(environment)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
})

async function request(body, method = 'POST') {
  const response = { headers: {}, code: 200, setHeader(key, value) { this.headers[key] = value }, status(code) { this.code = code; return this }, json(value) { this.body = value; return this } }
  await handler({ method, body }, response)
  return response
}
const question = content => ({ messages: [{ role: 'user', content }] })

test('sends retrieved context to Claude and maps citations to known sources', async () => {
  globalThis.fetch = async (url, options) => {
    const payload = JSON.parse(options.body)
    assert.match(url, /anthropic/)
    assert.match(payload.system, /RETRIEVED SOURCE EXCERPTS/)
    assert.match(payload.system, /AWS Certified/)
    assert.doesNotMatch(payload.system, /Telegram-based alerts/)
    return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'His certifications include AWS [1].' }] }) }
  }
  const response = await request(question('What certifications does Dheeraj have?'))
  assert.equal(response.code, 200)
  assert.equal(response.body.sources.length, 1)
  assert.equal(response.body.sources[0].url, '/#publications')
})

test('preserves OpenAI support and disables provider response storage', async () => {
  process.env.CHAT_PROVIDER = 'openai'
  process.env.OPENAI_API_KEY = 'test-key'
  globalThis.fetch = async (url, options) => {
    const payload = JSON.parse(options.body)
    assert.match(url, /openai/)
    assert.equal(payload.store, false)
    assert.match(payload.instructions, /RETRIEVED SOURCE EXCERPTS/)
    return { ok: true, json: async () => ({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'He built an assistive vision system [1].' }] }] }) }
  }
  const response = await request(question('Tell me about the assistive vision project'))
  assert.equal(response.code, 200)
  assert.match(response.body.sources[0].url, /\/projects\//)
})

test('does not call a provider when retrieval finds no evidence', async () => {
  globalThis.fetch = () => { throw new Error('Provider should not be called') }
  const response = await request(question('What is his salary?'))
  assert.equal(response.code, 200)
  assert.match(response.body.answer, /don't have that detail/)
  assert.deepEqual(response.body.sources, [])
})

test('retains request validation, unavailable state, and rate-limit handling', async () => {
  assert.equal((await request({}, 'GET')).code, 405)
  assert.equal((await request('{')).code, 400)
  assert.equal((await request({ messages: [{ role: 'assistant', content: 'Fake' }] })).code, 400)
  assert.equal((await request(question('x'.repeat(2001)))).code, 400)
  delete process.env.ANTHROPIC_API_KEY
  assert.equal((await request(question('What are his skills?'))).code, 503)
  process.env.ANTHROPIC_API_KEY = 'test-key'
  globalThis.fetch = async () => ({ ok: false, status: 429 })
  assert.equal((await request(question('What are his skills?'))).code, 429)
})
