import React, { useEffect, useState, useCallback } from 'react';
import { Download, RefreshCw, Copy, QrCode, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import API from '../../api/axios';

export default function QRCodesPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(null);

  const fetch = useCallback(() => {
    setLoading(true);
    API.get('/api/products/').then((r) => {
      const data = r.data.results ?? r.data;
      setProducts(data.filter((p) => p.qr_image));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const copyLink = (qrCode) => {
    const url = `${window.location.origin}/product/${qrCode}`;
    navigator.clipboard.writeText(url);
  };

  const downloadQR = (imageUrl, name) => {
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `${name.replace(/\s+/g, '_')}_QR.png`;
    a.target = '_blank';
    a.click();
  };

  const regenerate = async (id) => {
    setRegenerating(id);
    try {
      await API.post(`/api/products/${id}/regenerate-qr/`);
      fetch();
    } catch {}
    finally { setRegenerating(null); }
  };

  if (loading) return <div className="empty-state"><div className="spinner-ring" /></div>;

  return (
    <div>
      <div className="page-header">
        <h1>QR Codes</h1>
        <Link to="/dashboard/products" className="btn-primary">
          <Plus size={16} /> Add Product
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="empty-state" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: '64px 24px' }}>
          <QrCode size={48} style={{ opacity: 0.3 }} />
          <h3>No QR codes yet</h3>
          <p>Add a product and a QR code is automatically generated.</p>
          <Link to="/dashboard/products" className="btn-primary" style={{ marginTop: 8 }}>
            <Plus size={16} /> Add Product
          </Link>
        </div>
      ) : (
        <div className="qr-grid">
          {products.map((p) => (
            <div className="qr-card" key={p.id}>
              <div className="qr-card-image">
                <img src={p.qr_image_url || p.qr_image} alt={p.name} />
              </div>
              <div className="qr-card-body">
                <div className="qr-card-name">{p.name}</div>
                <div className="qr-card-meta">{p.brand} {p.category ? `• ${p.category}` : ''}</div>
                <div className="qr-card-actions">
                  <button
                    className="btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '5px 10px' }}
                    onClick={() => downloadQR(p.qr_image_url || p.qr_image, p.name)}
                    title="Download PNG"
                  >
                    <Download size={13} /> Download
                  </button>
                  <button
                    className="btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '5px 10px' }}
                    onClick={() => copyLink(p.qr_code)}
                    title="Copy scan link"
                  >
                    <Copy size={13} /> Copy Link
                  </button>
                  <button
                    className="btn-icon"
                    onClick={() => regenerate(p.id)}
                    disabled={regenerating === p.id}
                    title="Regenerate QR"
                  >
                    <RefreshCw size={15} style={regenerating === p.id ? { animation: 'spin 0.8s linear infinite' } : {}} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
