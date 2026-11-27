import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function InventoryList() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Array<{ id: string; name: string; stock: number; organizations?: { name: string }[] | null }>>([]);
  const [loading, setLoading] = useState(true);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);
  useEffect(() => {
    supabase.from('products').select('id, name, stock, organizations(name)').then(({ data }) => { setProducts(data || []); setLoading(false); });
  }, []);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header"><h1>Inventori Produk</h1></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Organisasi</th><th>Produk</th><th>Stok</th><th>Aksi</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={3}>Memuat…</td></tr>
                : products.length === 0 ? <tr><td colSpan={3}>Belum ada produk.</td></tr>
                : products.map(p => (
                  <tr key={p.id}>
                    <td><span className="badge badge-blue">{p.organizations?.[0]?.name || '-'}</span></td>
                    <td>{p.name}</td>
                    <td><span className={`badge ${p.stock > 0 ? 'badge-green' : 'badge-red'}`}>{p.stock}</span></td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn-success btn-sm" onClick={() => navigate(`/inventory/${p.id}/add`)}>Tambah</button>
                        <button className="btn btn-danger btn-sm" onClick={() => navigate(`/inventory/${p.id}/reduce`)}>Kurangi</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/inventory/${p.id}/history`)}>Riwayat</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
