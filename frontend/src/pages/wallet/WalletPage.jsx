import React, { useEffect, useState } from 'react';
import { Wallet, ArrowDownLeft, ArrowUpRight, Clock } from 'lucide-react';
import API from '../../api/axios';

export default function WalletPage() {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([API.get('/api/wallet/'), API.get('/api/wallet/transactions/')])
      .then(([w, t]) => { setWallet(w.data); setTransactions(t.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fade-in">
      <div className="page-header"><h1>Wallet</h1></div>

      {/* Balance card */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, marginBottom: 28 }}>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.1))', borderColor: 'rgba(99,102,241,0.3)' }}>
          <div className="stat-card-icon" style={{ background: 'rgba(99,102,241,0.2)' }}>
            <Wallet size={22} style={{ color: 'var(--primary)' }} />
          </div>
          <div className="stat-card-value" style={{ fontSize: '2.2rem' }}>
            {loading ? '…' : `${wallet?.currency || 'INR'} ${parseFloat(wallet?.balance || 0).toFixed(2)}`}
          </div>
          <div className="stat-card-label">Available Balance</div>
        </div>

        <div className="stat-card" style={{ background: 'var(--bg-card)', display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'center' }}>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            To top up your wallet, please contact the platform admin. Automated recharge coming soon.
          </p>
          <a href="mailto:admin@qrscanai.com" className="btn-primary" style={{ width: 'fit-content', textDecoration: 'none' }}>
            Request Top-Up
          </a>
        </div>
      </div>

      {/* Transactions */}
      <div className="table-card">
        <div className="table-header"><h3>Transaction History</h3></div>
        {loading ? (
          <div className="empty-state"><div className="spinner-ring" /></div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <Clock size={40} style={{ opacity: 0.3 }} />
            <h3>No transactions yet</h3>
            <p>Your transaction history will appear here.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr><th>Type</th><th>Description</th><th>Amount</th><th>Date</th></tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td>
                    {t.transaction_type === 'credit' ? (
                      <span className="badge badge-green" style={{ gap: 4 }}>
                        <ArrowDownLeft size={12} /> Credit
                      </span>
                    ) : (
                      <span className="badge badge-red" style={{ gap: 4 }}>
                        <ArrowUpRight size={12} /> Debit
                      </span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{t.description}</td>
                  <td style={{ fontWeight: 600, color: t.transaction_type === 'credit' ? '#10b981' : '#ef4444' }}>
                    {t.transaction_type === 'credit' ? '+' : '-'}{wallet?.currency || 'INR'} {parseFloat(t.amount).toFixed(2)}
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {new Date(t.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
