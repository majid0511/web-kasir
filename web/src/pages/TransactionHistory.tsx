import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

type Tx = { id: string; total_amount: number; payment_amount: number; change_given: number; status: string; created_at: string; organizations?: { name: string }[] | null };

export default function TransactionHistory() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);
  useEffect(() => {
    supabase.from('transactions').select('id,total_amount,payment_amount,change_given,status,created_at,organizations(name)').order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) setError(error.message); else setTransactions(data || []);
      setLoading(false);
    });
  }, []);

  const fmt = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header"><h1>Riwayat Transaksi</h1></div>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Tanggal</th><th>Organisasi</th><th>Total</th><th>Pembayaran</th><th>Kembalian</th><th>Status</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={5}>Memuat…</td></tr>
                : transactions.length === 0 ? <tr><td colSpan={5}>Belum ada transaksi.</td></tr>
                : transactions.map(t => (
                  <tr key={t.id}>
                    <td>{new Date(t.created_at).toLocaleString('id-ID')}</td>
                    <td><span className="badge badge-blue">{t.organizations?.[0]?.name || '-'}</span></td>
                    <td>{fmt(t.total_amount)}</td>
                    <td>{fmt(t.payment_amount)}</td>
                    <td>{fmt(t.change_given)}</td>
                    <td><span className={`badge ${t.status === 'completed' ? 'badge-green' : 'badge-gray'}`}>{t.status}</span></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
