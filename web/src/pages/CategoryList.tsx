import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function CategoryList() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Array<{ id: string; name: string; organization_id: string; organizations?: { name: string }[] | null }>>([]);
  const [loading, setLoading] = useState(true);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);

  useEffect(() => {
    supabase.from('categories').select('id, name, organization_id, organizations(name)').order('name').then(({ data, error }) => {
      if (!error) setCategories(data || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header flex items-center justify-between">
          <div><h1>Daftar Kategori</h1></div>
          <button className="btn btn-primary" onClick={() => navigate('/categories/create')}>+ Kategori Baru</button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Nama</th><th>Organisasi</th><th>Aksi</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3}>Memuat…</td></tr>
              ) : categories.length === 0 ? (
                <tr><td colSpan={3}>Belum ada kategori.</td></tr>
              ) : categories.map(cat => (
                <tr key={cat.id}>
                  <td>{cat.name}</td>
                  <td><span className="badge badge-blue">{cat.organizations?.[0]?.name || '-'}</span></td>
                  <td><button className="btn btn-ghost btn-sm" onClick={() => navigate(`/categories/${cat.id}/edit`)}>Ubah</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
