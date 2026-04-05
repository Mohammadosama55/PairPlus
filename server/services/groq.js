/**
 * Groq API (OpenAI-compatible) streaming chat.
 * Set GROQ_API_KEY in .env to use Groq instead of Gemini.
 */
const GROQ_API_KEY = process.env.GROQ_API_KEY;
// Default to a current, fast Groq model; override with GROQ_MODEL in .env if desired.
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
const GROQ_BASE = 'https://api.groq.com/openai/v1';

async function streamGroqResponse(systemPrompt, historyMessages, onChunk) {
  if (!GROQ_API_KEY) {
    onChunk('(Set GROQ_API_KEY in .env to use Groq.) ');
    return;
  }
  const lastUser = historyMessages[historyMessages.length - 1];
  if (lastUser?.role !== 'user') return;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...historyMessages.slice(0, -1).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content,
    })),
    { role: 'user', content: lastUser.content },
  ];

  const res = await fetch(GROQ_BASE + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + GROQ_API_KEY,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      stream: true,
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(res.status + ' ' + (err || res.statusText));
  }

  const stream = res.body;
  if (!stream || !stream.getReader) throw new Error('No readable response body from Groq');
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6);
        if (data === '[DONE]') continue;
        try {
          const obj = JSON.parse(data);
          const delta = obj.choices?.[0]?.delta?.content;
          if (delta) onChunk(delta);
        } catch (_) {}
      }
    }
  }
}

module.exports = { streamGroqResponse };
