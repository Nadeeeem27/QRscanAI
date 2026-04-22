import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ProductPage from './pages/ProductPage';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/product/:qr_code" element={<ProductPage />} />
        <Route path="*" element={
          <div className="container" style={{ justifyContent: 'center', alignItems: 'center' }}>
            <h1 style={{ marginBottom: '8px' }}>Scan a Product QR</h1>
            <p style={{ color: 'var(--text-muted)' }}>Scan a valid QR code in the store to see details.</p>
          </div>
        } />
      </Routes>
    </Router>
  );
}

export default App;
