import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Search, RefreshCw, X } from 'lucide-react';
import API from '../../api/axios';

const EMPTY = { name: '', brand: '', category: '', sku: '', price: '', description: '', specs: '{}' };

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // null | 'add' | 'edit'
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchProducts = useCallback(() => {
    setLoading(true);
    API.get(`/api/products/${search ? `?search=${encodeURIComponent(search)}` : ''}`)
      .then((r) => setProducts(r.data.results ?? r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const openAdd = () => { setForm(EMPTY); setError(''); setModal('add'); };
  const openEdit = (p) => {
    setForm({
      name: p.name, brand: p.brand || '', category: p.category || '',
      sku: p.sku || '', price: p.price || '', description: p.description || '',
      specs: JSON.stringify(p.specs || {}, null, 2),
    });
    setModal({ type: 'edit', id: p.id });
    setError('');
  };

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    let specs = {};
    try { specs = JSON.parse(form.specs || '{}'); } catch { setError('Specs must be valid JSON.'); setSaving(false); return; }
    const payload = { ...form, specs, price: form.price || null };
    try {
      if (modal === 'add') {
        await API.post('/api/products/', payload);
      } else {
        await API.patch(`/api/products/${modal.id}/`, payload);
      }
      setModal(null);
      fetchProducts();
    } catch (err) {
      const d = err.response?.data;
      setError(typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Save failed.');
    } finally { setSaving(false); }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Delete this product and its QR code?')) return;
    await API.delete(`/api/products/${id}/`);
    fetchProducts();
  };

  return (
    <div>
      <div className="page-header">
        <h1>Products</h1>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="search-bar">
            <Search size={15} style={{ color: 'var(--text-muted)' }} />
            <input placeholder="Search products…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button className="btn-primary" onClick={openAdd}><Plus size={16} /> Add Product</button>
        </div>
      </div>

      <div className="table-card">
        {loading ? (
          <div className="empty-state"><div className="spinner-ring" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <h3>No products found</h3>
            <p>{search ? 'Try a different search term.' : 'Add your first product to get started.'}</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th><th>Brand</th><th>SKU</th><th>Category</th><th>Price</th><th>QR</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{p.brand || '—'}</td>
                  <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '0.8rem' }}>{p.sku || '—'}</td>
                  <td>{p.category ? <span className="badge badge-blue">{p.category}</span> : '—'}</td>
                  <td>{p.price ? `₹${p.price}` : '—'}</td>
                  <td>{p.qr_image ? <span className="badge badge-green">Ready</span> : <span className="badge badge-red">None</span>}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn-icon" title="Edit" onClick={() => openEdit(p)}><Pencil size={15} /></button>
                      <button className="btn-icon" title="Delete" onClick={() => deleteProduct(p.id)} style={{ color: 'var(--danger)' }}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 className="modal-title" style={{ margin: 0 }}>{modal === 'add' ? 'Add Product' : 'Edit Product'}</h2>
              <button className="btn-icon" onClick={() => setModal(null)}><X size={20} /></button>
            </div>
            {error && <div className="auth-error" style={{ marginBottom: 16 }}>{error}</div>}
            <form onSubmit={save}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Product Name *</label>
                  <input className="form-input" name="name" value={form.name} onChange={handle} required />
                </div>
                <div className="form-group">
                  <label className="form-label">SKU</label>
                  <input className="form-input" name="sku" value={form.sku} onChange={handle} placeholder="SKU-001" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Brand</label>
                  <input className="form-input" name="brand" value={form.brand} onChange={handle} />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input className="form-input" name="category" value={form.category} onChange={handle} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Price (₹)</label>
                <input className="form-input" name="price" type="number" step="0.01" value={form.price} onChange={handle} />
              </div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label className="form-label" style={{ margin: 0 }}>Description</label>
                  <button 
                    type="button" 
                    className="btn-secondary" 
                    style={{ fontSize: '0.72rem', padding: '4px 10px', gap: 4 }}
                    onClick={async () => {
                      if (!form.name) { alert('Please enter a product name first.'); return; }
                      setSaving(true);
                      try {
                        const res = await API.post('/api/ai/generate-description/', { 
                          name: form.name, 
                          specs: form.specs 
                        });
                        setForm({ ...form, description: res.data.description });
                      } catch (err) {
                        alert(err.response?.data?.error || 'Failed to generate AI description.');
                      } finally { setSaving(false); }
                    }}
                    disabled={saving}
                  >
                    <RefreshCw size={12} style={saving ? { animation: 'spin 0.8s linear infinite' } : {}} />
                    Generate with AI
                  </button>
                </div>
                <textarea className="form-input" name="description" value={form.description} onChange={handle} rows={3} style={{ resize: 'vertical' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Specs (JSON)</label>
                <textarea className="form-input" name="specs" value={form.specs} onChange={handle} rows={3} style={{ resize: 'vertical', fontFamily: 'monospace', fontSize: '0.82rem' }} placeholder='{"Color": "Red", "Weight": "1kg"}' />
              </div>
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? <><RefreshCw size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Saving…</> : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
