import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { chatApiPlugin } from './server/dev-api.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['CHAT_PROVIDER', 'CHAT_MODEL', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY']) {
    if (process.env[key] === undefined && env[key] !== undefined) process.env[key] = env[key]
  }
  return { plugins: [react(), chatApiPlugin()] }
})
