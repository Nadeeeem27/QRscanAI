import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, Wallet } from 'lucide-react';
import API from '../../api/axios';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/dashboard/products': 'Products',
  '/dashboard/qrcodes': 'QR Codes',
  '/dashboard/wallet': 'Wallet',
  '/dashboard/billing': 'Billing',
  '/dashboard/settings': 'Settings',
};

export default function TopNav() {
  const { pathname } = useLocation();
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    API.get('/api/wallet/')
      .then((r) => setBalance(`${r.data.currency} ${parseFloat(r.data.balance).toFixed(2)}`))
      .catch(() => {});
  }, []);

  return (
    <header className="topnav">
      <h2 className="topnav-title">{PAGE_TITLES[pathname] || 'Dashboard'}</h2>
      <div className="topnav-actions">
        {balance !== null && (
          <div className="balance-badge">
            <Wallet size={14} />
            <span>{balance}</span>
          </div>
        )}
        <button className="icon-btn" title="Notifications">
          <Bell size={18} />
        </button>
      </div>
    </header>
  );
}
