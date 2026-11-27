import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function OrganizationCreate() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    const { error } = await supabase.rpc('create_organization', { name });
    if (error) setError(error.message);
    else navigate('/organizations');
    setLoading(false);
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header"><h1>Buat Organisasi Baru</h1></div>
        <div className="form-card">
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="name">Nama Organisasi</label>
              <input id="name" type="text" required className="input" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="flex gap-2 mt-3">
              <button type="submit" disabled={loading} className="btn btn-primary">{loading ? 'Menyimpan…' : 'Simpan'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/organizations')}>Batal</button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
