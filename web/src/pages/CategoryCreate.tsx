import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function CategoryCreate() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [orgId, setOrgId] = useState('');
  const [organizations, setOrganizations] = useState<Array<{ id: string; name: string }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);

  useEffect(() => {
    supabase.from('organizations').select('id, name').order('name').then(({ data }) => {
      setOrganizations(data || []);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    if (!orgId) { setError('Organisasi harus dipilih'); setLoading(false); return; }
    const { error } = await supabase.from('categories').insert({ name, organization_id: orgId });
    if (error) setError(error.message);
    else navigate('/categories');
    setLoading(false);
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header"><h1>Buat Kategori Baru</h1></div>
        <div className="form-card">
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="organization">Organisasi</label>
              <select id="organization" className="input select" required value={orgId} onChange={e => setOrgId(e.target.value)}>
                <option value="">-- Pilih Organisasi --</option>
                {organizations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="name">Nama Kategori</label>
              <input id="name" type="text" required className="input" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="flex gap-2 mt-3">
              <button type="submit" disabled={loading} className="btn btn-primary">{loading ? 'Menyimpan…' : 'Simpan'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/categories')}>Batal</button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
