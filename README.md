## ChatZ

Gen Z-styled chatbot powered by Google's Gemini API. Toggle between clean and mildly spicy modes. Never slurs or harmful content.

### Features
- **Gen Z tone**: slang, emojis, short and sassy replies
- **Censor Mode**: ON = family-friendly; OFF = allows mild profanity (never slurs/hate)
- **Modern UI**: dark theme, colorful rounded bubbles, soft shadows
- **Multi-chat**: New Chat button + chat history sidebar
- **Context memory**: sends recent conversation history to Gemini
- **Persistence**: conversations + toggle saved in `localStorage`

### Tech Stack
- **Client**: React (Vite) + Tailwind CSS v4
- **Server**: Node.js + Express
- **AI**: `@google/generative-ai` (Gemini 1.5 Flash)

## Prerequisites
- Node.js 18+
- A Gemini API Key (create at Google AI Studio)

## Setup
1) Create `server/.env`:
```
GEMINI_API_KEY=YOUR_REAL_API_KEY
PORT=5000
```
2) Install dependencies:
```
cd client
npm install

cd ../server
npm install
```

## Run (two terminals)
Server:
```
cd server
npm start
```
Client:
```
cd client
npm run dev
```
Open the printed URL (e.g., `http://localhost:5173`).

### Configuration
- Client API base: set `client/.env` (optional)
```
VITE_API_BASE_URL=http://localhost:5000
```

### API
- `POST /api/chat`
  - body: `{ message: string, censor: boolean, history?: { role: 'user'|'assistant', content: string }[] }`
  - response: `{ reply: string }`


## Notes
- Safety: never uses slurs or hateful language, even in uncensored mode
- If you change the server URL, update `VITE_API_BASE_URL` and restart the client

