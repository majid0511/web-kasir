import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function OrganizationEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);
  useEffect(() => {
    supabase.from('organizations').select('name').eq('id', id).single().then(({ data, error }) => {
      if (error) setError(error.message);
      else setName(data?.name ?? '');
      setLoading(false);
    });
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    const { error } = await supabase.from('organizations').update({ name }).eq('id', id);
    if (error) setError(error.message);
    else navigate('/organizations');
    setLoading(false);
  };

  if (loading) return <div className="app-shell"><Sidebar /><main className="main-content">Memuat…</main></div>;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header"><h1>Ubah Organisasi</h1></div>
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
