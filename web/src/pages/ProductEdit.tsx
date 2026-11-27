import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

export default function ProductEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [orgId, setOrgId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [description, setDescription] = useState('');
  const [organizations, setOrganizations] = useState<Array<{ id: string; name: string }>>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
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
if (!orgId) return;
    supabase.from('categories').select('id, name').eq('organization_id', orgId).order('name').then(({ data }) => {
      setCategories(data || []);
    });
  }, [orgId]);

  useEffect(() => {
    supabase.from('products').select('organization_id, category_id, name, sku, price, stock, description').eq('id', id).single().then(({ data, error: err }) => {
      if (err) { setError(err.message); setLoading(false); return; }
      if (data) {
        setOrgId(data.organization_id ?? '');
        setCategoryId(data.category_id ?? '');
        setName(data.name ?? '');
        setSku(data.sku ?? '');
        setPrice(data.price?.toString() ?? '');
        setStock(data.stock?.toString() ?? '0');
        setDescription(data.description ?? '');
      }
      setLoading(false);
    });
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.from('products').update({
      organization_id: orgId,
      category_id: categoryId || null,
      name,
      sku: sku || null,
      price: parseFloat(price) || 0,
      stock: parseInt(stock, 10) || 0,
      description: description || null,
    }).eq('id', id);
    if (error) setError(error.message);
    else navigate('/products');
    setLoading(false);
  };

  if (loading) return <div className="app-shell"><Sidebar /><main className="main-content">Memuat…</main></div>;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header"><h1>Ubah Produk</h1></div>
        <div className="form-card">
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="organization">Organisasi Pemilik</label>
              <select
  id="organization"
  className="input select"
  required
  value={orgId}
  onChange={e => {
    setOrgId(e.target.value);
    setCategoryId('');
    setCategories([]);
  }}
>
                <option value="">-- Pilih Organisasi --</option>
                {organizations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="category">Kategori</label>
              <select id="category" className="input select" value={categoryId} onChange={e => setCategoryId(e.target.value)}>
                <option value="">-- Pilih Kategori --</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {orgId && categories.length === 0 && <p className="text-muted text-sm">Belum ada kategori untuk organisasi ini.</p>}
            </div>
            <div className="form-group">
              <label htmlFor="name">Nama Produk</label>
              <input id="name" type="text" required className="input" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="sku">SKU</label>
              <input id="sku" type="text" className="input" value={sku} onChange={e => setSku(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="price">Harga Jual (Rp)</label>
              <input id="price" type="number" step="0.01" required className="input" value={price} onChange={e => setPrice(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="stock">Stok</label>
              <input id="stock" type="number" min="0" required className="input" value={stock} onChange={e => setStock(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="description">Deskripsi</label>
              <textarea id="description" className="input" rows={3} value={description} onChange={e => setDescription(e.target.value)} />
            </div>
            <div className="flex gap-2 mt-3">
              <button type="submit" disabled={loading} className="btn btn-primary">{loading ? 'Menyimpan…' : 'Simpan'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/products')}>Batal</button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
