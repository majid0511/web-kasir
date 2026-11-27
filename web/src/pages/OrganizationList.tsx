import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function OrganizationList() {
  const navigate = useNavigate();
  const [orgs, setOrgs] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);
  useEffect(() => {
    supabase.from('organizations').select('id, name').then(({ data }) => { setOrgs(data || []); setLoading(false); });
  }, []);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header flex items-center justify-between">
          <div><h1>Daftar Organisasi</h1></div>
          <button className="btn btn-primary" onClick={() => navigate('/organizations/create')}>+ Organisasi Baru</button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Nama</th><th>Aksi</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={2}>Memuat…</td></tr>
                : orgs.length === 0 ? <tr><td colSpan={2}>Belum ada organisasi.</td></tr>
                : orgs.map(o => (
                  <tr key={o.id}>
                    <td>{o.name}</td>
                    <td><button className="btn btn-ghost btn-sm" onClick={() => navigate(`/organizations/${o.id}/edit`)}>Ubah</button></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
