import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

type Product = { id: string; name: string; price: number; stock: number };
type CartItem = { product_id: string; name: string; price: number; qty: number };

export default function POS() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [payment, setPayment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);
  useEffect(() => { supabase.from('products').select('id,name,price,stock').then(({ data }) => setProducts(data || [])); }, []);

  const addToCart = (p: Product) => {
    if (p.stock <= 0) return;
    setCart(prev => {
      const ex = prev.find(i => i.product_id === p.id);
      return ex ? prev.map(i => i.product_id === p.id ? { ...i, qty: i.qty + 1 } : i)
                : [...prev, { product_id: p.id, name: p.name, price: Number(p.price), qty: 1 }];
    });
  };

  const updateQty = (product_id: string, delta: number) =>
    setCart(prev => prev.map(i => i.product_id === product_id ? { ...i, qty: Math.max(1, i.qty + delta) } : i));

  const removeItem = (product_id: string) => setCart(prev => prev.filter(i => i.product_id !== product_id));

  const totalAmount = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const payAmt = parseFloat(payment) || 0;
  const change = payAmt - totalAmount;

  const fmt = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    if (cart.length === 0) { setError('Keranjang kosong'); return; }
    if (payAmt < totalAmount) { setError('Pembayaran tidak cukup'); return; }
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Tidak terautentikasi');
      const { error } = await supabase.rpc('create_transaction', {
        p_cashier_id: user.id,
        p_items: cart.map(i => ({ product_id: i.product_id, quantity: i.qty, unit_price: i.price })),
        p_payment_amount: payAmt,
      });
      if (error) throw error;
      setCart([]); setPayment('');
      navigate('/transactions');
    } catch (e: unknown) {
  setError(e instanceof Error ? e.message : 'Terjadi kesalahan');
}
    setLoading(false);
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header"><h1>Point of Sale</h1></div>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="pos-grid">
          {/* Produk */}
          <div>
            <h2 className="font-semibold mb-3">Pilih Produk</h2>
            <div className="product-grid">
              {products.map(p => (
                <div key={p.id} className={`product-tile ${p.stock <= 0 ? 'out-of-stock' : ''}`} onClick={() => addToCart(p)}>
                  <div className="tile-name">{p.name}</div>
                  <div className="tile-price">{fmt(p.price)}</div>
                  <div className="tile-stock">Stok: {p.stock}</div>
                </div>
              ))}
            </div>
          </div>
          {/* Keranjang */}
          <div>
            <div className="card">
              <h2 className="font-semibold mb-3">Keranjang</h2>
              {cart.length === 0 ? <p className="text-muted text-sm">Belum ada item.</p> : (
                <table className="data-table mb-3">
                  <thead><tr><th>Produk</th><th>Qty</th><th>Sub</th><th></th></tr></thead>
                  <tbody>
                    {cart.map(item => (
                      <tr key={item.product_id}>
                        <td>{item.name}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <button className="btn btn-ghost btn-sm" onClick={() => updateQty(item.product_id, -1)}>−</button>
                            {item.qty}
                            <button className="btn btn-ghost btn-sm" onClick={() => updateQty(item.product_id, 1)}>+</button>
                          </div>
                        </td>
                        <td>{fmt(item.price * item.qty)}</td>
                        <td><button className="btn btn-danger btn-sm" onClick={() => removeItem(item.product_id)}>✕</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div className="mb-3" style={{ borderTop: '1px solid #f0f1f4', paddingTop: '0.75rem' }}>
                <div className="flex justify-between mb-1"><span className="text-muted text-sm">Total</span><strong>{fmt(totalAmount)}</strong></div>
                {payAmt > 0 && <div className="flex justify-between"><span className="text-muted text-sm">Kembalian</span><strong style={{ color: change >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(change)}</strong></div>}
              </div>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="payment">Jumlah Pembayaran</label>
                  <input id="payment" type="number" step="1" required className="input" value={payment} onChange={e => setPayment(e.target.value)} />
                </div>
                <button type="submit" disabled={loading || cart.length === 0} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                  {loading ? 'Menyimpan…' : 'Simpan Transaksi'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
