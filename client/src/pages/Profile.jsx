import { useState, useEffect } from 'react';
import { user as userApi } from '../api';

const SOUL_KEYS = ['empathy', 'curiosity', 'humor', 'seriousness', 'creativity'];
const STYLES = ['professional', 'casual', 'playful', 'academic'];

export default function Profile({ user, onUpdate }) {
  const [assistantName, setAssistantName] = useState(user?.assistantName || 'AURA');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [conversationStyle, setConversationStyle] = useState(user?.conversationStyle || 'casual');
  const [soul, setSoul] = useState(user?.soulData || { empathy: 50, curiosity: 50, humor: 50, seriousness: 50, creativity: 50 });
  const [voiceSpeed, setVoiceSpeed] = useState(user?.voiceProfile?.speed ?? 1);
  const [voicePitch, setVoicePitch] = useState(user?.voiceProfile?.pitch ?? 1);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setAssistantName(user?.assistantName || 'AURA');
    setAvatarUrl(user?.avatarUrl || '');
    setConversationStyle(user?.conversationStyle || 'casual');
    setSoul(user?.soulData || { empathy: 50, curiosity: 50, humor: 50, seriousness: 50, creativity: 50 });
    setVoiceSpeed(user?.voiceProfile?.speed ?? 1);
    setVoicePitch(user?.voiceProfile?.pitch ?? 1);
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const updated = await userApi.updateProfile({
        assistantName,
        avatarUrl: avatarUrl || undefined,
        conversationStyle,
        soulData: soul,
        voiceProfile: { voiceName: user?.voiceProfile?.voiceName, speed: voiceSpeed, pitch: voicePitch },
      });
      onUpdate(updated);
      setMessage('Profile saved.');
    } catch (err) {
      setMessage(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: '1.5rem' }}>
      <h1 style={{ color: 'var(--aura-primary)', marginBottom: '1rem' }}>Customization</h1>
      <p style={{ color: 'var(--aura-muted)', marginBottom: '1.5rem' }}>Set your assistant's name, avatar, personality (Soul), and voice.</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 500 }}>Assistant name</label>
          <input type="text" value={assistantName} onChange={(e) => setAssistantName(e.target.value)} placeholder="AURA" />
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 500 }}>Avatar URL</label>
          <input type="url" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." />
          {avatarUrl && <img src={avatarUrl} alt="Avatar" style={{ marginTop: '0.5rem', width: 80, height: 80, borderRadius: 12, objectFit: 'cover' }} />}
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 500 }}>Conversation style</label>
          <select value={conversationStyle} onChange={(e) => setConversationStyle(e.target.value)}>
            {STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <section>
          <h2 style={{ fontSize: '1.1rem', color: 'var(--aura-text)', marginBottom: '0.75rem' }}>Soul traits (0–100)</h2>
          <p style={{ color: 'var(--aura-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>Personality evolves with use; these are starting values.</p>
          {SOUL_KEYS.map((key) => (
            <div key={key} style={{ marginBottom: '0.75rem' }}>
              <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span style={{ textTransform: 'capitalize' }}>{key}</span>
                <span>{soul[key] ?? 50}</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={soul[key] ?? 50}
                onChange={(e) => setSoul((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                style={{ width: '100%' }}
              />
            </div>
          ))}
        </section>

        <section>
          <h2 style={{ fontSize: '1.1rem', color: 'var(--aura-text)', marginBottom: '0.75rem' }}>Voice</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem' }}>Speed: {voiceSpeed.toFixed(1)}</label>
              <input type="range" min="0.5" max="2" step="0.1" value={voiceSpeed} onChange={(e) => setVoiceSpeed(Number(e.target.value))} style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem' }}>Pitch: {voicePitch.toFixed(1)}</label>
              <input type="range" min="0.5" max="2" step="0.1" value={voicePitch} onChange={(e) => setVoicePitch(Number(e.target.value))} style={{ width: '100%' }} />
            </div>
          </div>
        </section>

        {message && <div style={{ color: message.startsWith('Profile') ? '#86efac' : '#f87171' }}>{message}</div>}
        <button type="button" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button>
      </div>
    </div>
  );
}
