import React, { useEffect, useState } from 'react';
import { User, Lock, RefreshCw } from 'lucide-react';
import API from '../../api/axios';

export default function SettingsPage() {
  const [profile, setProfile] = useState({ first_name: '', last_name: '', company_name: '', phone: '', email: '' });
  const [passwords, setPasswords] = useState({ old_password: '', new_password: '' });
  const [saving, setSaving] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [msg, setMsg] = useState('');
  const [passMsg, setPassMsg] = useState('');

  useEffect(() => {
    API.get('/api/auth/profile/').then((r) => setProfile(r.data)).catch(() => {});
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault(); setSaving(true); setMsg('');
    try {
      await API.patch('/api/auth/profile/', profile);
      setMsg('Profile updated successfully.');
    } catch { setMsg('Failed to update profile.'); }
    finally { setSaving(false); }
  };

  const savePassword = async (e) => {
    e.preventDefault(); setSavingPass(true); setPassMsg('');
    try {
      await API.post('/api/auth/change-password/', passwords);
      setPassMsg('Password changed successfully.');
      setPasswords({ old_password: '', new_password: '' });
    } catch (err) {
      setPassMsg(err.response?.data?.error || 'Failed to change password.');
    } finally { setSavingPass(false); }
  };

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="page-header"><h1>Settings</h1></div>

      {/* Profile */}
      <div className="table-card" style={{ padding: 28, marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div className="stat-card-icon" style={{ background: 'rgba(99,102,241,0.12)', width: 44, height: 44, borderRadius: 12 }}>
            <User size={22} style={{ color: 'var(--primary)' }} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Profile</h3>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Update your account details</p>
          </div>
        </div>
        {msg && <div className="auth-error" style={{ marginBottom: 16, background: msg.includes('success') ? 'rgba(16,185,129,0.1)' : undefined, borderColor: msg.includes('success') ? 'rgba(16,185,129,0.25)' : undefined, color: msg.includes('success') ? '#10b981' : undefined }}>{msg}</div>}
        <form onSubmit={saveProfile}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" value={profile.email} disabled style={{ opacity: 0.5 }} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input className="form-input" value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input className="form-input" value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Company Name</label>
              <input className="form-input" value={profile.company_name} onChange={(e) => setProfile({ ...profile, company_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? <><RefreshCw size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Saving…</> : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* Change Password */}
      <div className="table-card" style={{ padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div className="stat-card-icon" style={{ background: 'rgba(239,68,68,0.1)', width: 44, height: 44, borderRadius: 12 }}>
            <Lock size={22} style={{ color: '#ef4444' }} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Change Password</h3>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Update your login credentials</p>
          </div>
        </div>
        {passMsg && <div className="auth-error" style={{ marginBottom: 16, background: passMsg.includes('success') ? 'rgba(16,185,129,0.1)' : undefined, borderColor: passMsg.includes('success') ? 'rgba(16,185,129,0.25)' : undefined, color: passMsg.includes('success') ? '#10b981' : undefined }}>{passMsg}</div>}
        <form onSubmit={savePassword}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input type="password" className="form-input" value={passwords.old_password} onChange={(e) => setPasswords({ ...passwords, old_password: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input type="password" className="form-input" value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} required />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={savingPass}>
              {savingPass ? <><RefreshCw size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Changing…</> : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
