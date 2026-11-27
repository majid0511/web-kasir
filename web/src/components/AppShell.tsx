import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import Sidebar from './Sidebar';

// Satu shell untuk semua halaman terproteksi: sidebar tidak dibongkar-pasang saat pindah menu,
// dan pengecekan sesi cukup dilakukan sekali di sini.
export default function AppShell() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); setChecking(false); });
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setChecking(false); });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  if (checking) return <div className="boot" />;
  if (!session) return <Navigate to="/" replace />;

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} />
      <div className={`sidebar-overlay${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(false)} />
      <main className="main-content">
        <button className="mobile-menu-btn" onClick={() => setMenuOpen(true)} aria-label="Buka menu">☰</button>
        <div key={pathname} className="page-enter">
          <Outlet context={{ session }} />
        </div>
      </main>
    </div>
  );
}
