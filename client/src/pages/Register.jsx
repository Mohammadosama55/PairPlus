import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../api';

export default function Register({ onRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await auth.register(email, password);
      onRegister(data.user);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--aura-bg)',
      padding: '1rem',
    }}>
      <div style={{
        width: '100%',
        maxWidth: 400,
        background: 'var(--aura-surface)',
        borderRadius: 20,
        padding: '2rem',
        border: '1px solid var(--aura-border)',
      }}>
        <h1 style={{ textAlign: 'center', color: 'var(--aura-primary)', marginBottom: '0.5rem', fontSize: '1.75rem' }}>AURA AI</h1>
        <p style={{ textAlign: 'center', color: 'var(--aura-muted)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>Create your account</p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {error && <div style={{ color: '#f87171', fontSize: '0.9rem' }}>{error}</div>}
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete="new-password" />
          <button type="submit" disabled={loading}>{loading ? 'Creating account...' : 'Register'}</button>
        </form>
        <p style={{ textAlign: 'center', marginTop: '1rem', color: 'var(--aura-muted)', fontSize: '0.9rem' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
