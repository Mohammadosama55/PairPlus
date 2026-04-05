const { GoogleGenerativeAI } = require('@google/generative-ai');

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) console.warn('GEMINI_API_KEY not set; chat will fail.');

const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// Default: free-tier-friendly model (2.5-flash-lite has higher free limits). Override in .env if 404.
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';

const RETRY_AFTER_429_MS = 35000; // ~32s as suggested by API
const MAX_RETRIES = 1;

async function streamGeminiResponse(systemPrompt, historyMessages, onChunk) {
  if (!genAI) {
    onChunk('(Set GEMINI_API_KEY in .env to enable AI.) ');
    return;
  }
  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
  const history = historyMessages.slice(0, -1).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }));
  const lastUser = historyMessages[historyMessages.length - 1];
  if (lastUser?.role !== 'user') return;

  let lastError;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const chat = model.startChat({
        history: [{ role: 'user', parts: [{ text: systemPrompt }] }, { role: 'model', parts: [{ text: 'Understood. I will respond as the assistant.' }] }, ...history],
      });
      const result = await chat.sendMessageStream(lastUser.content);
      for await (const chunk of result.stream) {
        const text = chunk.text();
        if (text) onChunk(text);
      }
      return;
    } catch (err) {
      lastError = err;
      const is429 = err.message && (err.message.includes('429') || err.message.includes('quota') || err.message.includes('Too Many Requests'));
      if (is429 && attempt < MAX_RETRIES) {
        onChunk(`(Rate limit hit. Retrying in ${Math.round(RETRY_AFTER_429_MS / 1000)}s…) `);
        await new Promise((r) => setTimeout(r, RETRY_AFTER_429_MS));
        continue;
      }
      if (is429) {
        onChunk('Sorry, the AI quota is exceeded for this model. Please wait a minute and try again, or set GEMINI_MODEL in .env to another model (e.g. gemini-pro or gemini-2.5-flash). See https://ai.google.dev/gemini-api/docs/rate-limits');
        return;
      }
      throw err;
    }
  }
  throw lastError;
}

module.exports = { streamGeminiResponse };
