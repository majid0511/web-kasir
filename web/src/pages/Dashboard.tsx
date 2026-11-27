import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function Dashboard() {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ revenue: 0, transactions: 0, stock: 0 });
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    Promise.all([
      supabase.from('transactions').select('total_amount'),
      supabase.from('products').select('stock'),
    ]).then(([txRes, prodRes]) => {
      type TransactionRow = { total_amount: number | null };
      type ProductRow = { stock: number | null };

      const transactions = (txRes.data ?? []) as TransactionRow[];
      const products = (prodRes.data ?? []) as ProductRow[];

      const revenue = transactions.reduce((sum, item) => sum + (item.total_amount ?? 0), 0);
      const stock = products.reduce((sum, item) => sum + (item.stock ?? 0), 0);
      setStats({ revenue, transactions: (txRes.data || []).length, stock });
    });
  }, [session]);

  useEffect(() => {
    if (mainRef.current) mainRef.current.classList.add('fade-in');
  }, []);

  if (loading) return <div style={{ padding: '2rem' }}>Memuat…</div>;
  if (!session) { navigate('/'); return null; }

  const fmt = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content fade-in" ref={mainRef}>
        <div className="page-header">
          <h1>Dashboard</h1>
          <p>Selamat datang, {session.user.email}</p>
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-label">Total Revenue</div>
            <div className="stat-value">{fmt(stats.revenue)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Transaksi</div>
            <div className="stat-value">{stats.transactions}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Stok</div>
            <div className="stat-value">{stats.stock}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
