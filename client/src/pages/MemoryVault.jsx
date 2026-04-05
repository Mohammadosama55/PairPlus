import { useState, useEffect } from 'react';
import { memory as memoryApi } from '../api';

const CATEGORIES = ['personal', 'family', 'work', 'preferences'];

export default function MemoryVault() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('personal');
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    memoryApi.list().then(setList).catch(() => setList([])).finally(() => setLoading(false));
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!key.trim() || !value.trim()) return;
    setAdding(true);
    try {
      const newMem = await memoryApi.add(category, key.trim(), value.trim());
      setList((prev) => [newMem, ...prev]);
      setKey('');
      setValue('');
    } catch (err) {
      alert(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this memory?')) return;
    try {
      await memoryApi.delete(id);
      setList((prev) => prev.filter((m) => m._id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '1.5rem' }}>
      <h1 style={{ color: 'var(--aura-primary)', marginBottom: '0.5rem' }}>Memory Vault</h1>
      <p style={{ color: 'var(--aura-muted)', marginBottom: '1.5rem' }}>Facts AURA remembers about you. Add, edit, or delete.</p>

      <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2rem', padding: '1rem', background: 'var(--aura-surface)', borderRadius: 12, border: '1px solid var(--aura-border)' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: 140 }}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="text" placeholder="Key (e.g. favorite color)" value={key} onChange={(e) => setKey(e.target.value)} style={{ flex: 1, minWidth: 160 }} />
        </div>
        <input type="text" placeholder="Value" value={value} onChange={(e) => setValue(e.target.value)} />
        <button type="submit" disabled={adding || !key.trim() || !value.trim()}>{adding ? 'Adding...' : 'Add memory'}</button>
      </form>

      {loading ? (
        <p style={{ color: 'var(--aura-muted)' }}>Loading...</p>
      ) : list.length === 0 ? (
        <p style={{ color: 'var(--aura-muted)' }}>No memories yet. Add some above.</p>
      ) : (
        <ul style={{ listStyle: 'none' }}>
          {list.map((m) => (
            <li
              key={m._id}
              style={{
                padding: '0.75rem 1rem',
                marginBottom: '0.5rem',
                background: 'var(--aura-surface)',
                borderRadius: 10,
                border: '1px solid var(--aura-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '0.5rem',
              }}
            >
              <div>
                <span style={{ color: 'var(--aura-primary)', fontSize: '0.85rem', textTransform: 'capitalize' }}>[{m.category}]</span> {m.key}: {m.value}
              </div>
              <button type="button" onClick={() => handleDelete(m._id)} style={{ background: 'transparent', color: 'var(--aura-muted)', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
