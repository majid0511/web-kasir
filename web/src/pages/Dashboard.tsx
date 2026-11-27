import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { rupiah } from '../lib/format';
import Layout from '../components/Layout';

export default function Dashboard() {
  const { session } = useOutletContext<{ session: Session }>();
  const [stats, setStats] = useState({ revenue: 0, transactions: 0, stock: 0 });

  useEffect(() => {
    Promise.all([
      supabase.from('transactions').select('total_amount').eq('status', 'completed'),
      supabase.from('products').select('stock'),
    ]).then(([tx, prod]) => {
      const txs = tx.data || [];
      setStats({
        revenue: txs.reduce((s: number, t: any) => s + Number(t.total_amount ?? 0), 0),
        transactions: txs.length,
        stock: (prod.data || []).reduce((s: number, p: any) => s + (p.stock ?? 0), 0),
      });
    });
  }, []);

  return (
    <Layout title="Dashboard" subtitle={`Selamat datang, ${session.user.email}`}>
      <div className="stat-grid">
        <div className="stat-card"><div className="stat-label">Total Pendapatan</div><div className="stat-value">{rupiah(stats.revenue)}</div></div>
        <div className="stat-card"><div className="stat-label">Total Transaksi</div><div className="stat-value">{stats.transactions}</div></div>
        <div className="stat-card"><div className="stat-label">Total Stok</div><div className="stat-value">{stats.stock}</div></div>
      </div>
    </Layout>
  );
}
