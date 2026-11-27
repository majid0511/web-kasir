import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function InventoryReduce() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [amount, setAmount] = useState('1');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError(null);
    const qty = parseInt(amount, 10);
    if (isNaN(qty) || qty <= 0) { setError('Jumlah harus lebih besar dari 0'); setLoading(false); return; }
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Tidak terautentikasi');
      const { error } = await supabase.rpc('adjust_stock', { p_product_id: id, p_change: -qty, p_notes: notes, p_user_id: user.id });
      if (error) throw error;
      navigate(`/inventory/${id}/history`);
    } catch (e: unknown) {
  setError(e instanceof Error ? e.message : 'Terjadi kesalahan');
}
    setLoading(false);
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header"><h1>Kurangi Stok</h1></div>
        <div className="form-card">
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group"><label htmlFor="amount">Jumlah</label><input id="amount" type="number" min="1" required className="input" value={amount} onChange={e => setAmount(e.target.value)} /></div>
            <div className="form-group"><label htmlFor="notes">Catatan (opsional)</label><textarea id="notes" className="input" rows={3} value={notes} onChange={e => setNotes(e.target.value)} /></div>
            <div className="flex gap-2 mt-3">
              <button type="submit" disabled={loading} className="btn btn-danger">{loading ? 'Menyimpan…' : 'Simpan'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Batal</button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
