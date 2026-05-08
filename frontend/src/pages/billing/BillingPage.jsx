import React, { useEffect, useState } from 'react';
import { BarChart3, Cpu, Activity, Clock, Zap } from 'lucide-react';
import API from '../../api/axios';

export default function BillingPage() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ total_tokens: 0, total_charge: 0, requests: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/api/billing/usage/') // I'll need to create this endpoint
      .then((r) => {
        setLogs(r.data.logs);
        setStats(r.data.stats);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>AI Billing & Usage</h1>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(99,102,241,0.12)' }}>
            <Zap size={22} style={{ color: 'var(--primary)' }} />
          </div>
          <div className="stat-card-value">{loading ? '…' : stats.requests}</div>
          <div className="stat-card-label">Total AI Requests</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(139,92,246,0.12)' }}>
            <Cpu size={22} style={{ color: '#8b5cf6' }} />
          </div>
          <div className="stat-card-value">{loading ? '…' : stats.total_tokens.toLocaleString()}</div>
          <div className="stat-card-label">Tokens Consumed</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(16,185,129,0.12)' }}>
            <BarChart3 size={22} style={{ color: '#10b981' }} />
          </div>
          <div className="stat-card-value">{loading ? '…' : `₹${stats.total_charge.toFixed(2)}`}</div>
          <div className="stat-card-label">Total AI Spend</div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-header">
          <h3>Detailed Usage Logs</h3>
        </div>
        {loading ? (
          <div className="empty-state"><div className="spinner-ring" /></div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <Activity size={40} style={{ opacity: 0.3 }} />
            <h3>No usage logs yet</h3>
            <p>Your AI interactions will be logged here.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Tokens (In/Out)</th>
                <th>Charge</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td>
                    <span className="badge badge-blue">
                      {log.request_type.replace('_', ' ')}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 600 }}>{log.input_tokens + log.output_tokens}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 8 }}>
                      ({log.input_tokens} / {log.output_tokens})
                    </span>
                  </td>
                  <td style={{ fontWeight: 600, color: 'var(--danger)' }}>
                    -₹{parseFloat(log.platform_charge).toFixed(2)}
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
