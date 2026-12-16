import React, { useState } from 'react';
import { apiRequest } from '../api';

export default function AuthPanel({ onAuthSuccess, onNotify }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      onAuthSuccess(data.token, data.user);
      onNotify(`Signed in as ${data.user.name}`);
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name, email, password },
      });
      if (data.devVerificationToken) {
        setTokenInput(data.devVerificationToken);
      }
      setMode('verify');
      onNotify(data.message);
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await apiRequest('/auth/verify-email', {
        method: 'POST',
        body: { token: tokenInput },
      });
      setMode('login');
      onNotify(data.message);
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: { email },
      });
      if (data.devResetToken) {
        setTokenInput(data.devResetToken);
      }
      setMode('reset');
      onNotify(data.message);
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: { token: tokenInput, newPassword },
      });
      setMode('login');
      onNotify(data.message);
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ maxWidth: 460, margin: '24px auto' }}>
      <div className="nav-group" style={{ marginBottom: 16 }}>
        <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Login</button>
        <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Register</button>
        <button className={mode === 'verify' ? 'active' : ''} onClick={() => setMode('verify')}>Verify Email</button>
        <button className={mode === 'forgot' ? 'active' : ''} onClick={() => setMode('forgot')}>Forgot Password</button>
      </div>

      {mode === 'login' && (
        <form onSubmit={handleLogin}>
          <h3>Account Sign In</h3>
          <div className="field">
            <label>Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      )}

      {mode === 'register' && (
        <form onSubmit={handleRegister}>
          <h3>Create Customer Account</h3>
          <div className="field">
            <label>Full Name</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label>Password (min 6 chars)</label>
            <input type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
      )}

      {mode === 'verify' && (
        <form onSubmit={handleVerify}>
          <h3>Verify Email Address</h3>
          <div className="field">
            <label>Verification Token</label>
            <input type="text" required value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} />
          </div>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? 'Verifying...' : 'Confirm Verification'}
          </button>
        </form>
      )}

      {mode === 'forgot' && (
        <form onSubmit={handleForgot}>
          <h3>Request Password Reset</h3>
          <div className="field">
            <label>Registered Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? 'Sending...' : 'Send Reset Token'}
          </button>
        </form>
      )}

      {mode === 'reset' && (
        <form onSubmit={handleReset}>
          <h3>Set New Password</h3>
          <div className="field">
            <label>Reset Token</label>
            <input type="text" required value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} />
          </div>
          <div className="field">
            <label>New Password (min 6 chars)</label>
            <input type="password" minLength={6} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
      )}
    </div>
  );
}
