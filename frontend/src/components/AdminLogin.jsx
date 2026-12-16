import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setSubmitting(true);
      const res = await API.post('/auth/admin-login', { email, password });
      const token = res.data?.token;

      if (!token) {
        setError('Login succeeded, but token was not received.');
        return;
      }

      sessionStorage.setItem('isAdminAuthenticated', 'true');
      sessionStorage.setItem('adminToken', token);
      localStorage.setItem('adminToken', token);
      localStorage.setItem('token', token);
      localStorage.setItem('isAdminAuthenticated', 'true');

      navigate('/admin/dashboard');
    } catch (err) {
      setError(
        err?.response?.data?.message || 'Invalid Admin Email or Password. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F5F5F5',
        padding: '20px',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          padding: '40px',
          borderRadius: '8px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
          width: '100%',
          maxWidth: '400px',
          border: '1px solid #EAEAEA',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <h2
            style={{
              fontSize: '24px',
              fontWeight: '800',
              textTransform: 'uppercase',
              margin: '0 0 8px 0',
              color: '#1E1E1E',
              letterSpacing: '1px',
            }}
          >
            Admin Portal
          </h2>
          <p style={{ fontSize: '13px', color: '#666', margin: 0 }}>
            AURA LUXE Store Management Login
          </p>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: '#FFEBEE',
              color: '#C62828',
              padding: '10px 14px',
              borderRadius: '4px',
              fontSize: '13px',
              marginBottom: '18px',
              border: '1px solid #FFCDD2',
              textAlign: 'center',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '700',
                textTransform: 'uppercase',
                marginBottom: '6px',
                color: '#333',
              }}
            >
              Admin Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@auraluxe.com"
              required
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '4px',
                border: '1px solid #CCCCCC',
                fontSize: '14px',
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '700',
                textTransform: 'uppercase',
                marginBottom: '6px',
                color: '#333',
              }}
            >
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter strong password"
              required
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '4px',
                border: '1px solid #CCCCCC',
                fontSize: '14px',
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              backgroundColor: '#1E1E1E',
              color: '#FFFFFF',
              padding: '14px',
              border: 'none',
              borderRadius: '4px',
              fontSize: '14px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.7 : 1,
              marginTop: '6px',
            }}
          >
            {submitting ? 'Logging in...' : 'Login to Dashboard'}
          </button>
        </form>

        <div
          style={{
            marginTop: '20px',
            padding: '12px',
            backgroundColor: '#F9F9F9',
            borderRadius: '4px',
            fontSize: '12px',
            color: '#555',
            border: '1px dashed #DDD',
          }}
        >
          <strong>Demo Credentials:</strong>
          <br />
          Email: <code>admin@auraluxe.com</code>
          <br />
          Password: <code>Admin@2026!Secure</code>
        </div>
      </div>
    </div>
  );
}