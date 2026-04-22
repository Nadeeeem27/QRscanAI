import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Tag, Package, Cpu } from 'lucide-react';
import ChatBox from '../components/ChatBox';
import './ProductPage.css';

const ProductPage = () => {
  const { qr_code } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      <div className="container center-all">
        <div className="spinner" style={{ borderColor: 'var(--border-color)', borderTopColor: 'var(--primary-color)' }}></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container center-all">
        <div className="error-card fade-in">
          <h2>Oops!</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container bg-gradient">
      <div className="product-header fade-in">
        <div className="brand-badge">{product.brand}</div>
        <h1 className="product-name">{product.name}</h1>
        <div className="price-tag">${product.price}</div>
      </div>

      <div className="product-content fade-in" style={{ animationDelay: '0.1s' }}>
        <p className="description">{product.description}</p>
        
        <div className="specs-section">
          <h3>Specifications</h3>
          <div className="specs-grid">
            {product.specs && Object.entries(product.specs).map(([key, value]) => (
              <div key={key} className="spec-item">
                <div className="spec-icon">
                  <Package size={16} />
                </div>
                <div className="spec-details">
                  <span className="spec-key">{key}</span>
                  <span className="spec-value">{value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reusable Chat Assistant */}
      <ChatBox productId={product.id} productName={product.name} />
    </div>
  );
};

export default ProductPage;
