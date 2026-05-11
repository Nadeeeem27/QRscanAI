import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Info, LayoutGrid } from 'lucide-react';
import ChatBox from '../components/ChatBox';
import './ProductPage.css';

const ProductPage = () => {
  const { qr_code } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Helper function to render spec values (handles objects, arrays, etc.)
  const renderSpecValue = (value) => {
    if (value === null || value === undefined) return 'N/A';
    if (typeof value === 'object') {
      if (Array.isArray(value)) {
        return value.join(', ');
      }
      // For objects, format as readable text
      return Object.entries(value)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
    }
    return String(value);
  };

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/product/${qr_code}/`);
        setProduct(response.data);
      } catch (err) {
        setError('Product not found or invalid QR code.');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [qr_code]);

  if (loading) {
    return (
      <div className="light-theme loader-container">
        <div className="loader-spinner"></div>
        <p style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Fetching product details...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="light-theme loader-container">
        <div className="error-container animate-in">
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>😕</div>
          <h2 style={{ marginBottom: '0.5rem' }}>Oops!</h2>
          <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="light-theme product-page-wrapper">
      <div className="product-container">
        <div className="product-card animate-in">
          <div className="product-hero">
            <span className="brand-badge">{product.brand}</span>
            <h1 className="product-name">{product.name}</h1>
            <div className="price-tag">₹{product.price.toLocaleString()}</div>
          </div>

          <div className="product-info">
            <div className="description-section">
              <h3 className="specs-title"><Info size={20} /> About this product</h3>
              <p className="description-text">{product.description}</p>
            </div>
            
            <div className="specs-section">
              <h3 className="specs-title"><LayoutGrid size={20} /> Specifications</h3>
              <div className="specs-grid">
                {product.specs && Object.entries(product.specs).map(([key, value]) => (
                  <div key={key} className="spec-card">
                    <span className="spec-label">{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
                    <span className="spec-data">{renderSpecValue(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reusable Chat Assistant */}
      <ChatBox productId={product.id} productName={product.name} />
    </div>
  );
};

export default ProductPage;
