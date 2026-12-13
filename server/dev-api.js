import handler from '../api/chat.js'

// Vite serves the same handler as Vercel so npm run dev includes chat locally.
export function chatApiPlugin() {
  return {
    name: 'portfolio-chat-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/api/chat') return next()
        res.status = code => { res.statusCode = code; return res }
        res.json = value => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)) }
        try {
          if (req.method === 'POST') {
            const buffers = []
            let bytes = 0
            for await (const buffer of req) {
              bytes += buffer.length
              if (bytes > 256 * 1024) return res.status(413).json({ error: 'Request body is too large.' })
              buffers.push(buffer)
            }
            req.body = Buffer.concat(buffers).toString('utf8')
          }
          await handler(req, res)
        } catch {
          res.status(500).json({ error: 'The assistant could not respond. Please try again later.' })
        }
      })
    },
  }
}
