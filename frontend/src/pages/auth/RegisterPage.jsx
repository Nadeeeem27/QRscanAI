import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, Mail, Lock, Building, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import API from '../../api/axios';
import './auth.css';

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: '', password: '', password2: '', company_name: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const passwordStrength = () => {
    const p = form.password;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    return score;
  };
  const strength = passwordStrength();
  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['', '#ef4444', '#f59e0b', '#3b82f6', '#10b981'];

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.password2) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await API.post('/api/auth/register/', form);
      login(res.data);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const data = err.response?.data;
      const msg = typeof data === 'object'
        ? Object.values(data).flat().join(' ')
        : 'Registration failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-glow" />
      <div className="auth-card">
        <div className="auth-logo">
          <Zap size={28} />
          <span>QRscan<strong>AI</strong></span>
        </div>
        <h1 className="auth-title">Create your account</h1>
        <p className="auth-subtitle">Start managing your products with AI</p>

        {error && (
          <div className="auth-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={submit} className="auth-form">
          <div className="auth-field">
            <label>Company Name</label>
            <div className="input-wrap">
              <Building size={16} className="input-icon" />
              <input
                type="text" name="company_name" placeholder="Acme Store"
                value={form.company_name} onChange={handle} required
              />
            </div>
          </div>
          <div className="auth-field">
            <label>Email</label>
            <div className="input-wrap">
              <Mail size={16} className="input-icon" />
              <input
                type="email" name="email" placeholder="you@company.com"
                value={form.email} onChange={handle} required
                autoComplete="email"
              />
            </div>
          </div>
          <div className="auth-field">
            <label>Password</label>
            <div className="input-wrap">
              <Lock size={16} className="input-icon" />
              <input
                type={showPass ? 'text' : 'password'} name="password"
                placeholder="Min 8 characters" value={form.password} onChange={handle} required
                autoComplete="new-password"
              />
              <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {form.password && (
              <div className="strength-bar">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="strength-segment"
                    style={{ background: i <= strength ? strengthColors[strength] : 'var(--border)' }} />
                ))}
                <span style={{ color: strengthColors[strength], fontSize: '0.72rem' }}>
                  {strengthLabels[strength]}
                </span>
              </div>
            )}
          </div>
          <div className="auth-field">
            <label>Confirm Password</label>
            <div className="input-wrap">
              <Lock size={16} className="input-icon" />
              <input
                type="password" name="password2" placeholder="Re-enter password"
                value={form.password2} onChange={handle} required
                autoComplete="new-password"
              />
              {form.password2 && form.password === form.password2 && (
                <CheckCircle size={15} className="input-icon-right success" />
              )}
            </div>
          </div>
          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? <span className="btn-spinner" /> : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer-text">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
