import { Outlet, NavLink } from 'react-router-dom';

export default function Layout({ user, onLogout }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        padding: '0.75rem 1.5rem',
        background: 'var(--aura-surface)',
        borderBottom: '1px solid var(--aura-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
      }}>
        <NavLink to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--aura-text)', fontWeight: 700, fontSize: '1.25rem' }}>
          <span style={{ color: 'var(--aura-primary)' }}>◆</span> AURA AI
        </NavLink>
        <nav style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <NavLink to="/" className={({ isActive }) => isActive ? 'nav-active' : ''} style={{ color: 'var(--aura-muted)', padding: '0.4rem 0.8rem', borderRadius: 8 }}>Chat</NavLink>
          <NavLink to="/profile" className={({ isActive }) => isActive ? 'nav-active' : ''} style={{ color: 'var(--aura-muted)', padding: '0.4rem 0.8rem', borderRadius: 8 }}>Profile</NavLink>
          <NavLink to="/memory" className={({ isActive }) => isActive ? 'nav-active' : ''} style={{ color: 'var(--aura-muted)', padding: '0.4rem 0.8rem', borderRadius: 8 }}>Memory</NavLink>
          <span style={{ color: 'var(--aura-muted)', fontSize: '0.9rem' }}>{user?.email}</span>
          <button type="button" onClick={onLogout} style={{ background: 'transparent', color: 'var(--aura-muted)', padding: '0.4rem 0.8rem' }}>Logout</button>
        </nav>
      </header>
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </main>
      <style>{`
        .nav-active { color: var(--aura-primary) !important; font-weight: 500; }
      `}</style>
    </div>
  );
}
