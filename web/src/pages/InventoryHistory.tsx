import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function InventoryHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [movements, setMovements] = useState<Array<{ id: string; change: number; notes: string; created_at: string; performed_by: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);
  useEffect(() => {
    supabase.from('stock_movements').select('id,change,notes,created_at,performed_by').eq('product_id', id).order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) setError(error.message); else setMovements(data || []);
      setLoading(false);
    });
  }, [id]);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header flex items-center justify-between">
          <div><h1>Riwayat Stok</h1></div>
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>← Kembali</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Tanggal</th><th>Perubahan</th><th>Catatan</th><th>Oleh</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={4}>Memuat…</td></tr>
                : movements.length === 0 ? <tr><td colSpan={4}>Belum ada riwayat.</td></tr>
                : movements.map(m => (
                  <tr key={m.id}>
                    <td>{new Date(m.created_at).toLocaleString('id-ID')}</td>
                    <td><span className={`badge ${m.change > 0 ? 'badge-green' : 'badge-red'}`}>{m.change > 0 ? `+${m.change}` : m.change}</span></td>
                    <td>{m.notes || '-'}</td>
                    <td>{m.performed_by}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
