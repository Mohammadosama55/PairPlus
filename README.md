# BRAINSTORM AI

Brainstorm AI is a full-stack conversational assistant built with React, Express, MongoDB, and Google/Groq generative AI services. It supports user authentication, a personal memory vault, streamed AI chat responses, and voice-enabled assistant interactions.

## Features

- User auth with email/password registration and login
- JWT-based session cookies for secure API access
- Conversational chat with history and assistant persona
- Personal memory storage for custom facts and preferences
- Voice interaction and JARVIS-style wake-word mode
- AI-powered resume improvement suggestions
- OpenAI-compatible Groq or Google Gemini AI backend
- Streamed assistant responses for smooth UX

## Tech stack

- Frontend: React, Vite, React Router
- Backend: Node.js, Express
- Database: MongoDB / Mongoose
- AI services: Google Gemini API or Groq API

## Project structure

- `client/` - React UI and client-side routing
- `server/` - Express API, authentication, chat, memory
- `server/models/` - Mongoose schemas for User, Conversation, Memory
- `server/routes/` - Auth, chat, memory, user routes
- `server/services/` - AI streaming logic for Gemini and Groq

## Getting started

### Prerequisites

- Node.js 18+ / npm
- MongoDB connection URI
- Google Gemini API key or Groq API key

### Install dependencies

```bash
npm run install:all
```

### Environment variables

Create a `.env` file in the project root with the following values:

```env
MONGO_URI=mongodb://localhost:27017/aura-ai
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_jwt_refresh_secret
GEMINI_API_KEY=your_gemini_api_key
# or
GROQ_API_KEY=your_groq_api_key

# optional overrides
GEMINI_MODEL=gemini-2.5-flash-lite
GROQ_MODEL=llama-3.1-8b-instant
PORT=5000
```

> If both `GEMINI_API_KEY` and `GROQ_API_KEY` are provided, the server prefers Groq when `GROQ_API_KEY` is set.

### Run the app

```bash
npm run dev
```

- Backend: `http://localhost:5000`
- Frontend: `http://localhost:5173`

## Usage

1. Open the app in your browser
2. Register a new account or log in
3. Chat with the assistant on the home page
4. Visit `Memory Vault` to save custom memories
5. Use `Profile` to tweak assistant personality, voice, and style

## AI assistant behavior

The assistant builds a persona from user profile settings and memory entries, then generates responses via streaming to keep conversations responsive. It also recognizes special action directives for opening URLs or performing web searches.

## Notes

- Voice recognition requires a browser that supports Web Speech API (Chrome or Edge recommended).
- Chat history and memory are persisted in MongoDB.
- Cookies are used for access and refresh tokens.

## Scripts

- `npm run server` - start only the backend server
- `npm run client` - start only the frontend dev server
- `npm run dev` - run both client and server concurrently
- `npm run install:all` - install root and client dependencies

## License

This project is currently private and intended for local development and experimentation.
