import { useState, useRef, useEffect, useCallback } from 'react';
import { streamChat, getChatHistory } from '../api';

const ACTION_OPEN_PATTERN = /\[AURA_ACTION:open:([^\]]+)\]/g;
const ACTION_SEARCH_PATTERN = /\[AURA_ACTION:search:([^\]]+)\]/g;
const WAKE_WORDS = ['hey aura', 'okay aura', 'hi aura', 'hello aura', 'yo aura'];

function stripActions(text) {
  return text
    .replace(ACTION_OPEN_PATTERN, '')
    .replace(ACTION_SEARCH_PATTERN, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function runActions(text) {
  const openMatch = /\[AURA_ACTION:open:([^\]]+)\]/.exec(text);
  if (openMatch) {
    let url = openMatch[1].trim();
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    window.open(url, '_blank', 'noopener');
  }
  const searchMatch = /\[AURA_ACTION:search:([^\]]+)\]/.exec(text);
  if (searchMatch) {
    openGoogleSearch(searchMatch[1].trim());
  }
}

/** Detect if user asked to search and extract query; open Google search immediately. */
function openGoogleSearch(query) {
  if (!query || !query.trim()) return;
  const url = 'https://www.google.com/search?q=' + encodeURIComponent(query.trim());
  window.open(url, '_blank', 'noopener');
}

/** If message is a search request, return the search query; else null. */
function getSearchQuery(message) {
  const m = (message || '').trim().toLowerCase();
  const patterns = [
    /^(?:search|search\s+for|search\s+on\s+(?:chrome|browser|google)\s+for?)\s+(.+)$/i,
    /^(?:google|find|look\s+up|lookup)\s+(.+)$/i,
    /^did\s+(.+)$/i,
    /^(?:what|who|where|when|why|how)\s+(?:is|are|was|were|did|do|does|can|could|would|will|has|have|had)\s+(.+)$/i,
  ];
  for (const p of patterns) {
    const match = (message || '').trim().match(p);
    if (match && match[1]) return match[1].trim();
  }
  if (m.startsWith('search ') || m.startsWith('search for ')) {
    const rest = (message || '').trim().slice(m.indexOf(' ') + 1).trim();
    if (rest) return rest;
  }
  return null;
}

function removeWakeWord(text) {
  const lower = text.toLowerCase().trim();
  for (const wake of WAKE_WORDS) {
    if (lower.startsWith(wake)) {
      return text.slice(wake.length).trim();
    }
  }
  return text;
}

export default function Chat({ user }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [jarvisMode, setJarvisMode] = useState(false);
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthRef = useRef(null);
  const voicesRef = useRef([]);
  const actionsFiredRef = useRef(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const wakeDetectedRef = useRef(false);

  useEffect(() => {
    getChatHistory().then((data) => setMessages(data.messages || [])).catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis?.getVoices() || [];
      voicesRef.current = voices;
      setVoicesLoaded(true);
    };
    loadVoices();
    window.speechSynthesis?.addEventListener('voiceschanged', loadVoices);
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', loadVoices);
  }, []);

  const getBestVoice = useCallback(() => {
    const voices = voicesRef.current;
    if (!voices.length) return null;
    const maleVoices = voices.filter(v => 
      v.name.toLowerCase().includes('male') ||
      v.name.toLowerCase().includes('david') ||
      v.name.toLowerCase().includes('mark') ||
      v.name.toLowerCase().includes('james') ||
      v.name.toLowerCase().includes('alex') ||
      v.name.toLowerCase().includes('daniel') ||
      v.name.toLowerCase().includes('google us english')
    );
    if (maleVoices.length) return maleVoices[0];
    const englishVoices = voices.filter(v => v.lang.startsWith('en'));
    if (englishVoices.length) return englishVoices[0];
    return voices[0];
  }, []);

  const speak = useCallback((text) => {
    const toSpeak = stripActions(text);
    if (!toSpeak.trim()) return;
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(toSpeak);
    const voice = getBestVoice();
    if (voice) u.voice = voice;
    u.rate = user?.voiceProfile?.speed ?? 1.1;
    u.pitch = user?.voiceProfile?.pitch ?? 0.9;
    u.volume = 1;
    u.onstart = () => setSpeaking(true);
    u.onend = () => {
      setSpeaking(false);
      if (jarvisMode && !listening) {
        setTimeout(() => startListening(true), 500);
      }
    };
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
    synthRef.current = u;
  }, [getBestVoice, jarvisMode, listening, user]);

  const startListening = useCallback((isWakeMode = false) => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech recognition not supported in this browser. Use Chrome or Edge.');
      return;
    }
    if (loading || listening) return;
    setLiveTranscript('');
    wakeDetectedRef.current = false;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (e) => {
      const last = e.results[e.results.length - 1];
      if (last && last[0]) {
        const transcript = last[0].transcript.trim();
        const lowerTranscript = transcript.toLowerCase();
        if (jarvisMode && !wakeDetectedRef.current) {
          for (const wake of WAKE_WORDS) {
            if (lowerTranscript.includes(wake)) {
              wakeDetectedRef.current = true;
              speak('Yes sir?');
              setLiveTranscript('');
              return;
            }
          }
          setLiveTranscript(`Listening for "Hey AURA"... (${transcript})`);
          return;
        }
        if (last.isFinal && transcript) {
          const cleanedText = removeWakeWord(transcript);
          if (cleanedText) {
            setLiveTranscript(cleanedText);
            sendMessage(cleanedText);
            setLiveTranscript('');
          }
          wakeDetectedRef.current = false;
        } else if (!last.isFinal) {
          setLiveTranscript(transcript);
        }
      }
    };
    rec.onend = () => {
      if (!recognitionRef.current) {
        setListening(false);
        if (jarvisMode && !speaking) {
          setTimeout(() => startListening(true), 300);
        }
      }
    };
    rec.onerror = (err) => {
      if (err.error !== 'aborted') {
        setListening(false);
        if (jarvisMode) {
          setTimeout(() => startListening(true), 500);
        }
      }
    };
    rec.start();
    setListening(true);
    recognitionRef.current = rec;
  }, [jarvisMode, loading, listening, speak, speaking]);

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) rec.stop();
    setListening(false);
    setLiveTranscript('');
    wakeDetectedRef.current = false;
  }, []);

  const toggleJarvisMode = useCallback(() => {
    const newMode = !jarvisMode;
    setJarvisMode(newMode);
    if (newMode) {
      speak('JARVIS mode activated. I am listening for your commands, sir.');
      setTimeout(() => startListening(true), 2000);
    } else {
      stopListening();
      speak('JARVIS mode deactivated.');
    }
  }, [jarvisMode, speak, startListening, stopListening]);

  const sendMessage = async (text) => {
    const trimmed = (text ?? input).toString().trim();
    if (!trimmed || loading) return;
    setInput('');
    // Open search immediately when user asks to search (so it works even if AI is slow or doesn't tag)
    const searchQuery = getSearchQuery(trimmed);
    if (searchQuery) openGoogleSearch(searchQuery);
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setLoading(true);
    actionsFiredRef.current = false;
    let assistantContent = '';
    setMessages((prev) => [...prev, { role: 'assistant', content: '', streaming: true }]);
    try {
      await streamChat(trimmed, (chunk) => {
        assistantContent += chunk;
        if (!actionsFiredRef.current && (/\[AURA_ACTION:open:[^\]]+\]/.test(assistantContent) || /\[AURA_ACTION:search:[^\]]+\]/.test(assistantContent))) {
          runActions(assistantContent);
          actionsFiredRef.current = true;
        }
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last?.role === 'assistant' && last.streaming) {
            const display = stripActions(assistantContent);
            next[next.length - 1] = { ...last, content: display };
          }
          return next;
        });
      });
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role === 'assistant') next[next.length - 1] = { ...last, streaming: false };
        return next;
      });
      speak(assistantContent);
    } catch (err) {
      setMessages((prev) => {
        const next = [...prev];
        if (next[next.length - 1]?.role === 'assistant' && next[next.length - 1].streaming) next.pop();
        return [...next, { role: 'assistant', content: `Error: ${err.message}` }];
      });
    } finally {
      setLoading(false);
    }
  };

  const assistantName = user?.assistantName || 'AURA';
  const speechSupported = typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', maxWidth: 800, margin: '0 auto', width: '100%', padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
        <button
          onClick={toggleJarvisMode}
          style={{
            padding: '0.5rem 1.5rem',
            borderRadius: 20,
            background: jarvisMode ? '#ef4444' : 'var(--aura-surface)',
            color: jarvisMode ? 'white' : 'var(--aura-text)',
            border: `2px solid ${jarvisMode ? '#ef4444' : 'var(--aura-primary)'}`,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <span>{jarvisMode ? '' : ''}</span>
          {jarvisMode ? 'JARVIS MODE ON' : 'JARVIS MODE OFF'}
        </button>
      </div>
      <div style={{
        flex: 1,
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        marginBottom: '1rem',
      }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--aura-muted)', padding: '2rem' }}>
            <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Hey, I'm {assistantName}.</p>
            <p style={{ marginBottom: '1.5rem' }}>
              {jarvisMode 
                ? "JARVIS mode active. Say 'Hey AURA' to wake me up." 
                : "Tap the mic and talk — I'll reply by voice and can open sites or search the web for you."}
            </p>
            {speechSupported && !jarvisMode && (
              <p style={{ fontSize: '0.9rem' }}>Try: "Open YouTube", "Search for weather in London", or ask me anything.</p>
            )}
            {jarvisMode && (
              <p style={{ fontSize: '0.9rem', color: 'var(--aura-primary)' }}>
                Try: "Hey AURA, what's the weather?" or "Hey AURA, open YouTube"
              </p>
            )}
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              padding: '0.75rem 1rem',
              borderRadius: 16,
              background: m.role === 'user' ? 'var(--aura-primary)' : 'var(--aura-surface)',
              border: '1px solid var(--aura-border)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {m.role === 'assistant' && <strong style={{ color: 'var(--aura-primary)', marginRight: '0.5rem' }}>{assistantName}:</strong>}
            {m.content}
            {m.streaming && <span style={{ opacity: 0.7 }}>▌</span>}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Voice-first: big mic then optional text */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '1rem 0',
        borderTop: '1px solid var(--aura-border)',
      }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', width: '100%', maxWidth: 420 }}>
          {speechSupported && (
            <button
              type="button"
              onClick={listening ? stopListening : () => startListening(false)}
              style={{
                flexShrink: 0,
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: listening ? '#ef4444' : jarvisMode ? '#ef4444' : 'var(--aura-primary)',
                fontSize: '1.5rem',
                boxShadow: listening 
                  ? '0 0 0 4px rgba(239,68,68,0.3)' 
                  : jarvisMode 
                    ? '0 0 20px 4px rgba(239,68,68,0.5)' 
                    : '0 0 0 4px rgba(108,99,255,0.2)',
              }}
              title={listening ? 'Stop listening' : jarvisMode ? 'JARVIS listening...' : 'Tap to talk'}
              disabled={loading}
            >
              {jarvisMode ? '' : ''}
            </button>
          )}
          <input
            type="text"
            placeholder={speechSupported ? (jarvisMode ? 'Say "Hey AURA" or type...' : 'Or type here...') : 'Type your message...'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            style={{ flex: 1, minWidth: 0 }}
            disabled={loading}
          />
          <button type="button" onClick={() => sendMessage()} disabled={loading || !input.trim()}>
            Send
          </button>
        </div>
        {speechSupported && (
          <span style={{ color: 'var(--aura-muted)', fontSize: '0.85rem' }}>
            {listening 
              ? (jarvisMode ? ' JARVIS listening...' : 'Listening... tap mic again to stop') 
              : (jarvisMode ? ' JARVIS mode: Say "Hey AURA"' : 'Tap mic to talk (tap again to stop)')}
          </span>
        )}
        {listening && liveTranscript && (
          <div style={{ width: '100%', maxWidth: 420, padding: '0.5rem 0.75rem', background: 'var(--aura-surface)', borderRadius: 10, border: '1px solid var(--aura-border)', fontSize: '0.9rem', color: 'var(--aura-muted)' }}>
            {liveTranscript}
          </div>
        )}
      </div>
      {(speaking || loading) && (
        <div style={{ textAlign: 'center', color: 'var(--aura-muted)', fontSize: '0.85rem' }}>
          {loading ? 'Thinking...' : jarvisMode ? ' JARVIS speaking...' : 'Speaking...'}
        </div>
      )}
    </div>
  );
}
