import React, { useEffect, useState } from 'react';
import { apiRequest } from './api';
import AuthPanel from './components/AuthPanel';
import OrderStorefront from './components/OrderStorefront';
import UserOrders from './components/UserOrders';
import AdminDashboard from './components/AdminDashboard';
import './styles.css';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('cc_token') || '');
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('menu');
  const [banner, setBanner] = useState({ text: '', isError: false });

  function notify(text, isError = false) {
    setBanner({ text, isError });
  }

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    apiRequest('/auth/me', { token })
      .then((res) => setUser(res.user))
      .catch(() => {
        localStorage.removeItem('cc_token');
        setToken('');
        setUser(null);
      });
  }, [token]);

  function handleAuthSuccess(newToken, userObj) {
    localStorage.setItem('cc_token', newToken);
    setToken(newToken);
    setUser(userObj);
    setActiveTab(userObj.role === 'admin' ? 'admin' : 'menu');
  }

  function handleLogout() {
    localStorage.removeItem('cc_token');
    setToken('');
    setUser(null);
    setActiveTab('menu');
    notify('Signed out');
  }

  return (
    <div>
      <header className="topbar">
        <div className="brand">CrustCraft</div>
        <nav className="nav-group">
          <button className={activeTab === 'menu' ? 'active' : ''} onClick={() => setActiveTab('menu')}>
            Menu & Builder
          </button>
          <button className={activeTab === 'orders' ? 'active' : ''} onClick={() => setActiveTab('orders')}>
            My Orders
          </button>
          {user?.role === 'admin' && (
            <button className={activeTab === 'admin' ? 'active' : ''} onClick={() => setActiveTab('admin')}>
              Admin Panel
            </button>
          )}
          {user ? (
            <>
              <span className="muted">{user.name} ({user.role})</span>
              <button onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <button className={activeTab === 'auth' ? 'active' : ''} onClick={() => setActiveTab('auth')}>
              Login / Register
            </button>
          )}
        </nav>
      </header>

      <main className="container">
        {banner.text && (
          <div className={`banner ${banner.isError ? 'error' : ''}`}>
            {banner.text}
          </div>
        )}

        {activeTab === 'auth' && !user && (
          <AuthPanel onAuthSuccess={handleAuthSuccess} onNotify={notify} />
        )}

        {activeTab === 'menu' && (
          <OrderStorefront
            token={token}
            user={user}
            onNotify={notify}
            onOrderPlaced={() => setActiveTab('orders')}
          />
        )}

        {activeTab === 'orders' && (
          <UserOrders token={token} onNotify={notify} />
        )}

        {activeTab === 'admin' && user?.role === 'admin' && (
          <AdminDashboard token={token} onNotify={notify} />
        )}
      </main>
    </div>
  );
}
