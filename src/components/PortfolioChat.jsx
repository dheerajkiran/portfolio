import { useEffect, useRef, useState } from 'react'
import { MessageCircle, X } from 'lucide-react'

const suggestions = ['Tell me about Dheeraj’s experience', 'What projects has he built?', 'What are his technical skills?']

export default function PortfolioChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef(null)
  const end = useRef(null)
  const launcher = useRef(null)

  useEffect(() => { if (open) input.current?.focus() }, [open])
  useEffect(() => { if (open) end.current?.scrollIntoView({ block: 'nearest' }) }, [messages, busy, open])

  function close() { setOpen(false); launcher.current?.focus() }

  async function send(text) {
    const content = text.trim()
    if (!content || busy || content.length > 2000) return
    const conversation = [...messages.slice(-18), { role: 'user', content }]
    setMessages(conversation)
    setDraft('')
    setError('')
    setBusy(true)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: conversation }), signal: AbortSignal.timeout(30000),
      })
      const data = await response.json()
      if (!response.ok || typeof data.answer !== 'string') throw new Error(data.error || 'The assistant could not respond.')
      setMessages([...conversation, { role: 'assistant', content: data.answer }])
    } catch (err) {
      setMessages(conversation.slice(0, -1))
      setDraft(content)
      setError(err.name === 'TimeoutError' ? 'The response took too long. Please try again.' : err.message === 'Failed to fetch' ? 'Could not connect. Please try again.' : err.message)
    } finally { setBusy(false) }
  }

  return (
    <div className="fixed bottom-5 right-4 sm:right-6 z-[60] font-body">
      {open && (
        <section role="dialog" aria-modal="false" aria-labelledby="portfolio-chat-title" onKeyDown={e => { if (e.key === 'Escape') close() }} className="mb-3 w-[calc(100vw-2rem)] sm:w-96 max-h-[calc(100dvh-7rem)] rounded-2xl border border-line bg-bg shadow-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-line">
            <div><h2 id="portfolio-chat-title" className="text-slate-100 font-semibold">Dheeraj</h2><p className="text-xs text-slate-400 mt-1">AI assistant for Dheeraj Kiran Enna</p></div>
            <button type="button" onClick={close} aria-label="Close chat" className="p-3 text-slate-300 focus-visible:outline focus-visible:outline-cyan-glow"><X size={20} /></button>
          </div>
          <div className="overflow-y-auto p-4 space-y-4 h-80" role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions">
            <p className="text-sm text-slate-400">Hi, I’m Dheeraj, an AI assistant for Dheeraj Kiran Enna. Ask me about his experience, projects, education, or skills.</p>
            {!messages.length && <div className="flex flex-col gap-2">{suggestions.map(text => <button key={text} type="button" disabled={busy} onClick={() => send(text)} className="text-left text-sm text-cyan-glow border border-line rounded-xl p-3 hover:bg-panel focus-visible:outline focus-visible:outline-cyan-glow">{text}</button>)}</div>}
            {messages.map((message, i) => <div key={i} className={`rounded-xl p-3 text-sm whitespace-pre-wrap break-words ${message.role === 'user' ? 'bg-cyan-glow/10 text-slate-100 ml-6' : 'bg-panel text-slate-300 mr-3'}`}><span className="block text-xs text-slate-400 mb-1">{message.role === 'user' ? 'You' : 'Dheeraj · AI'}</span>{message.content}</div>)}
            {busy && <p role="status" className="text-sm text-slate-400">Thinking…</p>}
            <div ref={end} />
          </div>
          <div className="p-4 border-t border-line">
            {error && <p role="alert" className="text-sm text-slate-300 mb-3">{error}</p>}
            <form onSubmit={e => { e.preventDefault(); send(draft) }} className="flex gap-2">
              <label htmlFor="portfolio-question" className="sr-only">Your question about Dheeraj</label>
              <input ref={input} id="portfolio-question" value={draft} onChange={e => setDraft(e.target.value)} maxLength={2000} disabled={busy} placeholder="Ask a question…" className="min-w-0 flex-1 rounded-xl border border-line bg-panel px-3 py-3 text-base text-slate-100 focus:outline focus:outline-cyan-glow" />
              <button type="submit" disabled={busy || !draft.trim()} className="rounded-xl bg-cyan-glow/15 text-cyan-glow px-4 text-sm disabled:opacity-40 focus-visible:outline focus-visible:outline-cyan-glow">Send</button>
            </form>
            <p className="text-xs text-slate-500 mt-3">AI answers may be imperfect. Messages are sent to an AI provider. Avoid sharing sensitive information.</p>
          </div>
        </section>
      )}
      <button ref={launcher} type="button" onClick={() => open ? close() : setOpen(true)} aria-expanded={open} aria-label={open ? 'Close Dheeraj chat' : 'Chat with Dheeraj'} className="ml-auto flex items-center gap-2 rounded-full border border-cyan-glow/40 bg-panel px-5 py-3 text-cyan-glow shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-glow"><MessageCircle size={20} /><span className="text-sm font-semibold">Chat with Dheeraj</span></button>
    </div>
  )
}
