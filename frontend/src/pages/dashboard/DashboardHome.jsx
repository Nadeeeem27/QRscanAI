import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, QrCode, Wallet, Plus, ArrowRight } from 'lucide-react';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

export default function DashboardHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      API.get('/api/dashboard/stats/'),
      API.get('/api/products/?page_size=5'),
    ]).then(([s, p]) => {
      setStats(s.data);
      setProducts(p.data.results || p.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: 'Total Products', value: stats?.product_count ?? '—', icon: Package, color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
    { label: 'QR Codes', value: stats?.qr_count ?? '—', icon: QrCode, color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
    { label: 'Wallet Balance', value: stats ? `${stats.wallet_currency} ${parseFloat(stats.wallet_balance).toFixed(2)}` : '—', icon: Wallet, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Good day, {user?.company_name || user?.email} 👋
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Here's what's happening with your store today.
          </p>
        </div>
        <Link to="/dashboard/products" className="btn-primary">
          <Plus size={16} /> Add Product
        </Link>
      </div>

      <div className="stat-grid">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div className="stat-card" key={label}>
            <div className="stat-card-icon" style={{ background: bg }}>
              <Icon size={22} style={{ color }} />
            </div>
            <div className="stat-card-value">{loading ? '…' : value}</div>
            <div className="stat-card-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="table-card">
        <div className="table-header">
          <h3>Recent Products</h3>
          <Link to="/dashboard/products" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {loading ? (
          <div className="empty-state"><div className="spinner-ring" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <Package size={40} style={{ opacity: 0.3 }} />
            <h3>No products yet</h3>
            <p>Add your first product to get started.</p>
            <Link to="/dashboard/products" className="btn-primary" style={{ marginTop: 8 }}>
              <Plus size={16} /> Add Product
            </Link>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Brand</th>
                <th>Category</th>
                <th>Price</th>
                <th>QR</th>
              </tr>
            </thead>
            <tbody>
              {products.slice(0, 5).map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{p.brand || '—'}</td>
                  <td><span className="badge badge-blue">{p.category || '—'}</span></td>
                  <td>{p.price ? `₹${p.price}` : '—'}</td>
                  <td>{p.qr_image ? <span className="badge badge-green">Ready</span> : <span className="badge badge-red">None</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
