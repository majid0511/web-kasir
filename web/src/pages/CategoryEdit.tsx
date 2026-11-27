import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function CategoryEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [orgId, setOrgId] = useState('');
  const [organizations, setOrganizations] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);

  useEffect(() => {
    supabase.from('organizations').select('id, name').order('name').then(({ data }) => {
      setOrganizations(data || []);
    });
  }, []);

  useEffect(() => {
    supabase.from('categories').select('name, organization_id').eq('id', id).single().then(({ data, error }) => {
      if (error) setError(error.message);
      else if (data) {
        setName(data.name ?? '');
        setOrgId(data.organization_id ?? '');
      }
      setLoading(false);
    });
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from('categories').update({ name, organization_id: orgId }).eq('id', id);
    if (error) setError(error.message);
    else navigate('/categories');
    setLoading(false);
  };

  if (loading) return <div className="app-shell"><Sidebar /><main className="main-content">Memuat…</main></div>;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header"><h1>Ubah Kategori</h1></div>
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
