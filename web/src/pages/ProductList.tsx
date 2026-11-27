import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import '../styles/global.css';
import Sidebar from '../components/Sidebar';

type Product = {
  id: string;
  name: string;
  sku?: string;
  price: number;
  stock: number;
  description?: string;
  organization_id: string;
  category_id?: string;
  organizations?: { name: string }[] | null;
  categories?: { name: string }[] | null;
};

export default function ProductList() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [organizations, setOrganizations] = useState<Array<{ id: string; name: string }>>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; organization_id: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orgFilter, setOrgFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { if (mainRef.current) mainRef.current.classList.add('fade-in'); }, []);

  useEffect(() => {
    Promise.all([
      supabase.from('organizations').select('id, name').order('name'),
      supabase.from('categories').select('id, name, organization_id').order('name'),
    ]).then(([orgRes, catRes]) => {
      if (!orgRes.error) setOrganizations(orgRes.data || []);
      if (!catRes.error) setCategories(catRes.data || []);
      loadProducts();
    });
  }, []);

  const loadProducts = async () => {
    try {
      let query = supabase
        .from('products')
        .select('id, name, sku, price, stock, description, organization_id, category_id, organizations(name), categories(name)')
        .order('name', { ascending: true });

      if (orgFilter) query = query.eq('organization_id', orgFilter);
      if (catFilter) query = query.eq('category_id', catFilter);
      if (stockFilter === 'in_stock') query = query.gt('stock', 0);
      if (stockFilter === 'out_of_stock') query = query.eq('stock', 0);

      const { data, error } = await query;
      if (error) throw error;
      setProducts(data || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredCategories = categories.filter(
    c => !orgFilter || c.organization_id === orgFilter
  );

  const fmt = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" ref={mainRef}>
        <div className="page-header flex items-center justify-between">
          <div>
            <h1>Daftar Produk</h1>
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/products/create')}>+ Produk Baru</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="card" style={{ padding: '1rem 1.5rem' }}>
          <div className="flex flex-wrap gap-3" style={{ gap: '1rem', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ marginBottom: 0, minWidth: '200px' }}>
              <label>Organisasi</label>
              <select className="input select" value={orgFilter} onChange={e => { setOrgFilter(e.target.value); setCatFilter(''); }}>
                <option value="">Semua Organisasi</option>
                {organizations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0, minWidth: '200px' }}>
              <label>Kategori</label>
              <select className="input select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
                <option value="">Semua Kategori</option>
                {filteredCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0, minWidth: '160px' }}>
              <label>Status Stok</label>
              <select className="input select" value={stockFilter} onChange={e => setStockFilter(e.target.value)}>
                <option value="all">Semua</option>
                <option value="in_stock">Tersedia</option>
                <option value="out_of_stock">Habis</option>
              </select>
            </div>
            <button className="btn btn-primary" onClick={loadProducts}>Terapkan</button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Organisasi</th>
                <th>Kategori</th>
                <th>Nama Produk</th>
                <th>SKU</th>
                <th>Harga</th>
                <th>Stok</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7}>Memuat…</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={7}>Tidak ada produk yang cocok.</td></tr>
              ) : (
                products.map(p => (
                  <tr key={p.id}>
                    <td>
                      <span className="badge badge-blue">{p.organizations?.[0]?.name || '-'}</span>
                    </td>
                    <td>
                      <span className="badge badge-gray">{p.categories?.[0]?.name || '-'}</span>
                    </td>
                    <td>{p.name}</td>
                    <td>{p.sku || '-'}</td>
                    <td>{fmt(p.price)}</td>
                    <td>
                      <span className={`badge ${p.stock > 0 ? 'badge-green' : 'badge-red'}`}>{p.stock}</span>
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/products/${p.id}/edit`)}>Ubah</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
