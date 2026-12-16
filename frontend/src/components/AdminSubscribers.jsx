// components/AdminSubscribers.jsx
import React, { useState, useEffect, useMemo } from 'react';

const API_BASE_URL =
  import.meta.env?.VITE_API_URL || 'http://localhost:5000';

export default function AdminSubscribers() {
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const fetchSubscribers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/newsletter/subscribers`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || 'Could not fetch subscribers.');
      } else {
        setSubscribers(Array.isArray(data.subscribers) ? data.subscribers : []);
      }
    } catch {
      setError('Cannot connect to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscribers();
  }, []);

  const handleDeleteSubscriber = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/newsletter/subscribers/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSubscribers((prev) => prev.filter((item) => item._id !== id));
      }
    } catch {
      // ignore network error here
    }
  };

  const filteredSubscribers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((item) =>
      String(item.email || '').toLowerCase().includes(q)
    );
  }, [subscribers, search]);

  return (
    <section
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '10px',
        padding: '24px',
        marginBottom: '24px',
        fontFamily: 'sans-serif',
        color: '#111827',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '18px',
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: '800', color: '#111827' }}>
            Newsletter Subscribers
          </h2>
          <p style={{ margin: 0, fontSize: '13px', color: '#6B7280' }}>
            Total Subscribers ({subscribers.length}) • Emails receiving new coupon offers
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search subscriber email..."
            style={{
              padding: '8px 14px',
              border: '1px solid #D1D5DB',
              borderRadius: '999px',
              fontSize: '13px',
              color: '#111827',
              outline: 'none',
              minWidth: '210px',
            }}
          />

          <button
            type="button"
            onClick={fetchSubscribers}
            style={{
              backgroundColor: '#243447',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 14px',
              fontSize: '12.5px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ fontSize: '13.5px', color: '#6B7280', margin: 0 }}>Loading subscribers...</p>
      ) : error ? (
        <p style={{ fontSize: '13.5px', color: '#DC2626', margin: 0, fontWeight: '600' }}>{error}</p>
      ) : filteredSubscribers.length === 0 ? (
        <div
          style={{
            padding: '24px 16px',
            textAlign: 'center',
            color: '#6B7280',
            fontSize: '13.5px',
            border: '1px dashed #D1D5DB',
            borderRadius: '8px',
          }}
        >
          {subscribers.length === 0
            ? 'No subscribers yet.'
            : 'No matching subscriber emails found.'}
        </div>
      ) : (
        <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              backgroundColor: '#FFFFFF',
              fontSize: '13px',
            }}
          >
            <thead>
              <tr style={{ backgroundColor: '#243447', color: '#FFFFFF', textAlign: 'left', fontSize: '12.5px' }}>
                <th style={{ padding: '11px 14px', fontWeight: '700' }}>#</th>
                <th style={{ padding: '11px 14px', fontWeight: '700' }}>Email Address</th>
                <th style={{ padding: '11px 14px', fontWeight: '700' }}>Subscribed Date</th>
                <th style={{ padding: '11px 14px', fontWeight: '700', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubscribers.map((sub, index) => (
                <tr key={sub._id} style={{ borderBottom: '1px solid #E5E7EB' }}>
                  <td style={{ padding: '11px 14px', color: '#6B7280' }}>{index + 1}</td>
                  <td style={{ padding: '11px 14px', fontWeight: '600', color: '#111827' }}>{sub.email}</td>
                  <td style={{ padding: '11px 14px', color: '#4B5563' }}>
                    {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString() : '-'}
                  </td>
                  <td style={{ padding: '11px 14px', textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubscriber(sub._id)}
                      style={{
                        padding: '5px 10px',
                        fontSize: '12px',
                        fontWeight: '600',
                        borderRadius: '6px',
                        border: '1px solid #FCA5A5',
                        backgroundColor: '#FEE2E2',
                        color: '#991B1B',
                        cursor: 'pointer',
                      }}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}