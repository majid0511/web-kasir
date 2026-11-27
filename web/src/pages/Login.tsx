import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (boxRef.current) boxRef.current.classList.add('fade-in');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    else if (data.session) navigate('/dashboard');
    setLoading(false);
  };

  return (
    <div className="login-wrap">
      <div className="login-box fade-in" ref={boxRef}>
        <div className="login-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
            <path d="M3 9l2-5h14l2 5"/><path d="M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0"/>
            <path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>
          </svg>
          Wahidiyah Store
        </div>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.4rem' }}>Masuk ke Kasir</h2>
        <p className="text-muted text-sm mb-4">Gunakan akun staf Anda.</p>

        {error && (
          <div className="alert alert-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" required autoComplete="email" placeholder="nama@wahidiyahstore.id"
              className="input" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="password">Kata Sandi</label>
            <div className="flex gap-2">
              <input id="password" type={showPw ? 'text' : 'password'} required autoComplete="current-password"
                placeholder="Kata sandi" className="input" value={password} onChange={e => setPassword(e.target.value)} />
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowPw(p => !p)}
                aria-label={showPw ? 'Sembunyikan' : 'Tampilkan'}>
                {showPw ? '🙈' : '👁️'}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary w-full mt-2" style={{ width: '100%', justifyContent: 'center' }}>
            {loading ? 'Memverifikasi…' : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  );
}
