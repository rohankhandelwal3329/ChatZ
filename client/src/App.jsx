import { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { FaRobot, FaUser, FaPaperPlane, FaPlus, FaTrash } from 'react-icons/fa'

const LEGACY_MESSAGES_KEY = 'chatz_conversation_v1'
const CONVERSATIONS_KEY = 'chatz_conversations_v1'
const ACTIVE_ID_KEY = 'chatz_active_id_v1'
const CENSOR_KEY = 'chatz_censor_v1'

function inferTitle(messages) {
  const firstUser = messages.find(m => m.role === 'user')
  const text = firstUser?.content?.trim() || 'New chat'
  return text.length > 40 ? text.slice(0, 37) + '…' : text
}

function usePersistentState(key, defaultValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : defaultValue
    } catch {
      return defaultValue
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {}
  }, [key, value])
  return [value, setValue]
}

function App() {
  const [censor, setCensor] = usePersistentState(CENSOR_KEY, true)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const apiBaseUrl = useMemo(() => import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000', [])
  const scrollRef = useRef(null)

  const [conversations, setConversations] = useState(() => {
    try {
      const raw = localStorage.getItem(CONVERSATIONS_KEY)
      if (raw) return JSON.parse(raw)
      const legacyRaw = localStorage.getItem(LEGACY_MESSAGES_KEY)
      if (legacyRaw) {
        const legacyMessages = JSON.parse(legacyRaw)
        const id = String(Date.now())
        const conv = [{ id, title: inferTitle(legacyMessages), messages: legacyMessages, updatedAt: Date.now() }]
        localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conv))
        localStorage.removeItem(LEGACY_MESSAGES_KEY)
        localStorage.setItem(ACTIVE_ID_KEY, id)
        return conv
      }
      const id = String(Date.now())
      const initial = [{ id, title: 'New chat', messages: [], updatedAt: Date.now() }]
      localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(initial))
      localStorage.setItem(ACTIVE_ID_KEY, id)
      return initial
    } catch {
      return []
    }
  })
  const [activeId, setActiveId] = useState(() => {
    try {
      return localStorage.getItem(ACTIVE_ID_KEY) || (conversations[0]?.id ?? '')
    } catch { return conversations[0]?.id ?? '' }
  })

  useEffect(() => {
    try { localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations)) } catch {}
  }, [conversations])
  useEffect(() => {
    try { localStorage.setItem(ACTIVE_ID_KEY, activeId) } catch {}
  }, [activeId])

  const active = conversations.find(c => c.id === activeId) || conversations[0]
  const messages = active?.messages ?? []

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  async function sendMessage() {
    const trimmed = input.trim()
    if (!trimmed || loading || !active) return

    appendToActive({ role: 'user', content: trimmed })
    setInput('')
    setLoading(true)
    try {
      const res = await axios.post(`${apiBaseUrl}/api/chat`, { message: trimmed, censor, history: messages })
      const bot = res.data?.reply || 'uhh my bad fam, something glitched 🤖'
      appendToActive({ role: 'assistant', content: bot })
    } catch {
      appendToActive({ role: 'assistant', content: 'bruh the server just said nope 💀 try again in a sec' })
    } finally {
      setLoading(false)
    }
  }

  function appendToActive(message) {
    setConversations(prev => prev.map(c => {
      if (c.id !== activeId) return c
      const nextMessages = [...c.messages, message]
      return { ...c, messages: nextMessages, title: inferTitle(nextMessages), updatedAt: Date.now() }
    }))
  }

  function newChat() {
    const id = String(Date.now())
    const next = { id, title: 'New chat', messages: [], updatedAt: Date.now() }
    setConversations(prev => [next, ...prev])
    setActiveId(id)
    setInput('')
  }

  function selectChat(id) {
    setActiveId(id)
    setInput('')
  }

  function deleteChat(id) {
    setConversations(prev => {
      const next = prev.filter(c => c.id !== id)
      if (id === activeId) {
        setActiveId(next[0]?.id || '')
      }
      return next
    })
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex">
      <aside className="hidden md:flex w-64 flex-col border-r border-zinc-800/80 bg-zinc-950/60">
        <div className="p-4 flex items-center justify-between">
          <h2 className="text-sm uppercase tracking-wider text-zinc-400">History</h2>
          <button onClick={newChat} className="text-xs inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800 text-zinc-200 hover:bg-zinc-700">
            <FaPlus /> New
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
          {conversations.length === 0 && (
            <p className="text-zinc-500 text-sm px-2">No chats yet</p>
          )}
          {conversations.map(c => (
            <div key={c.id} className={`group flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer ${c.id === activeId ? 'bg-zinc-800 text-zinc-100' : 'hover:bg-zinc-900 text-zinc-300'}`}
              onClick={() => selectChat(c.id)}>
              <div className="flex-1 truncate text-sm">{c.title}</div>
              <button onClick={(e) => { e.stopPropagation(); deleteChat(c.id) }} className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-400">
                <FaTrash />
              </button>
            </div>
          ))}
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="sticky top-0 z-10 backdrop-blur border-b border-zinc-800/80 bg-zinc-950/60">
          <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-tr from-fuchsia-500 to-cyan-400 p-2 rounded-xl shadow-lg shadow-fuchsia-500/20">
                <FaRobot className="text-white" />
              </div>
              <h1 className="text-xl font-semibold tracking-tight">ChatZ</h1>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={newChat} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-800 text-zinc-200 hover:bg-zinc-700 text-sm">
                <FaPlus /> New Chat
              </button>
              <label className="flex items-center gap-3 text-sm">
                <span className="text-zinc-400">Censor</span>
                <button
                  onClick={() => setCensor(v => !v)}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${censor ? 'bg-emerald-600' : 'bg-zinc-700'}`}
                  aria-pressed={censor}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${censor ? 'translate-x-6' : 'translate-x-1'}`}
                  />
                </button>
              </label>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-3xl w-full px-4 flex-1 flex flex-col">
          <div ref={scrollRef} className="flex-1 overflow-y-auto py-6 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-zinc-400 pt-24">
                <p className="text-3xl mb-2">yo, it me — ChatZ ✨</p>
                <p>start a convo and let me cook</p>
              </div>
            )}

            {messages.map((m, i) => (
              <ChatBubble key={i} role={m.role} content={m.content} />
            ))}

            {loading && (
              <ChatBubble role="assistant" content="typing... hold up ⏳" loading />
            )}
          </div>
        </main>

        <footer className="border-t border-zinc-800 bg-zinc-950/80">
          <div className="mx-auto max-w-3xl px-4 py-3">
            <div className="flex items-end gap-3">
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder={censor ? 'Talk nice. PG-13 vibes only 😇' : 'Uncensored mode. Keep it mild tho 😏'}
                className="flex-1 resize-none rounded-2xl bg-zinc-900 text-zinc-100 placeholder:text-zinc-500 border border-zinc-800 focus:border-fuchsia-500 outline-none px-4 py-3 shadow-inner shadow-black/50"
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="h-11 w-11 shrink-0 rounded-2xl grid place-items-center bg-gradient-to-tr from-fuchsia-600 to-cyan-500 enabled:hover:opacity-90 disabled:opacity-50 text-white shadow-lg shadow-fuchsia-500/30"
                title="Send"
              >
                <FaPaperPlane />
              </button>
            </div>
            <p className="text-[11px] text-zinc-500 mt-2">Gen Z vibes, never slurs. Toggle to keep it clean or a lil spicy.</p>
          </div>
        </footer>
      </div>
    </div>
  )
}

function ChatBubble({ role, content, loading = false }) {
  const isUser = role === 'user'
  return (
    <div className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="h-9 w-9 rounded-xl grid place-items-center bg-gradient-to-tr from-fuchsia-600 to-cyan-500 text-white shadow-md shadow-fuchsia-500/30">
          <FaRobot />
        </div>
      )}

      <div className={`${isUser ? 'bg-cyan-500/15 border-cyan-500/30' : 'bg-zinc-900/80 border-zinc-800'} border rounded-2xl px-4 py-3 max-w-[80%] shadow-md shadow-black/30`}
        style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
        <div className="text-xs mb-1 text-zinc-400 flex items-center gap-2">
          {isUser ? <span className="inline-flex items-center gap-1"><FaUser /> You</span> : <span className="inline-flex items-center gap-1"><FaRobot /> ChatZ</span>}
        </div>
        <div className="text-zinc-100">
          {loading ? '...' : content}
        </div>
      </div>

      {isUser && (
        <div className="h-9 w-9 rounded-xl grid place-items-center bg-zinc-800 text-zinc-200">
          <FaUser />
        </div>
      )}
    </div>
  )
}

export default App
