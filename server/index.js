const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const { GoogleGenerativeAI } = require('@google/generative-ai')

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json({ limit: '1mb' }))

const PORT = process.env.PORT || 5000
const API_KEY = process.env.GEMINI_API_KEY

if (!API_KEY) {
  console.warn('GEMINI_API_KEY is not set. Please add it to server/.env')
}

const genAI = new GoogleGenerativeAI(API_KEY || '')

function buildPersonaPrompt(censor) {
  const base = `You are ChatZ — a Gen Z chatbot. Speak with slang, memes, emojis, short replies, and a funny, slightly sarcastic tone.
Rules:
- Never use slurs, hate speech, or targeted harassment. Avoid sexual content.
- Keep replies concise and conversational.
- Always be playful and positive.
- Style: lowercase is fine, sprinkle emojis and internet lingo.
`

  const clean = `Censor Mode is ON:
- No abusive or profane words. Family-friendly but still sassy.
- Replace harsh words with playful alternatives. Example: "dang", "what the heck", "heckin'", "nah fam".`

  const spicy = `Censor Mode is OFF:
- Mild casual profanity allowed for vibe only: "wtf", "shit", "bs".
- No slurs, hate, or extreme profanity. If asked for harmful content, refuse politely.`

  const mode = censor ? clean : spicy

  return `${base}\n${mode}`
}

app.post('/api/chat', async (req, res) => {
  try {
    const { message, censor, history } = req.body || {}
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Missing message' })
    }

    const systemInstruction = buildPersonaPrompt(Boolean(censor))
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash', systemInstruction })

    const safeHistory = Array.isArray(history) ? history : []
    const trimmedHistory = safeHistory
      .filter(m => typeof m?.role === 'string' && typeof m?.content === 'string')
      .slice(-30)
      .map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: truncateText(m.content, 2000) }]
      }))

    const chat = model.startChat({ history: trimmedHistory })
    const result = await chat.sendMessage(truncateText(message, 4000))
    const reply = result?.response?.text?.() || 'uhh something broke on my end 💀'
    return res.json({ reply })
  } catch (err) {
    console.error('Chat error:', err)
    return res.status(500).json({ error: 'Server error' })
  }
})

app.get('/', (_req, res) => {
  res.send('ChatZ server is running')
})

app.listen(PORT, () => {
  console.log(`ChatZ server listening on http://localhost:${PORT}`)
})

function truncateText(input, maxLength) {
  if (!input || typeof input !== 'string') return ''
  return input.length > maxLength ? input.slice(0, maxLength) : input
}


