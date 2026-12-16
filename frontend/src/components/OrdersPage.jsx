import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';

const STEPS = ['Placed', 'Shipped', 'Out for Delivery', 'Delivered'];

const FALLBACK_IMG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='110' viewBox='0 0 90 110'%3E%3Crect width='90' height='110' fill='%23F3F4F6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239CA3AF' font-family='sans-serif' font-size='11'%3ENo Image%3C/text%3E%3C/svg%3E";

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Please login to view your orders.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await API.get('/orders/my-orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(Array.isArray(res.data?.orders) ? res.data.orders : []);
      setError('');
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to fetch orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const formatLKR = (amount) =>
    Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  if (loading) {
    return (
      <div style={{ maxWidth: '1000px', margin: '36px auto', padding: '0 20px' }}>
        <p style={{ color: '#555' }}>Loading your orders & tracking...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: '1000px', margin: '36px auto', padding: '0 20px' }}>
        <p style={{ color: '#B91C1C', marginBottom: '16px' }}>{error}</p>
        <button
          type="button"
          onClick={() => navigate('/account?tab=orders')}
          style={{
            padding: '10px 20px',
            backgroundColor: '#1E1E1E',
            color: '#FFF',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600',
          }}
        >
          Back to Account
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '36px auto', padding: '0 20px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '26px', fontWeight: '700', color: '#111827' }}>
            Order History & Live Tracking
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#6B7280' }}>
            Track every order from placement to delivery
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={loadOrders}
            style={{
              padding: '9px 16px',
              backgroundColor: '#FFFFFF',
              color: '#111827',
              border: '1px solid #D1D5DB',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '13px',
            }}
          >
            Refresh Status
          </button>
          <button
            type="button"
            onClick={() => navigate('/account?tab=orders')}
            style={{
              padding: '9px 16px',
              backgroundColor: '#1E1E1E',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '13px',
            }}
          >
            ← Back to Account
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '10px',
            padding: '32px',
            textAlign: 'center',
          }}
        >
          <p style={{ margin: '0 0 16px', color: '#555' }}>No orders placed yet.</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            style={{
              padding: '11px 24px',
              backgroundColor: '#1E1E1E',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '13px',
            }}
          >
            BROWSE PRODUCTS
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {orders.map((ord) => {
            const currentStatus = ord.orderStatus || 'Placed';
            const activeStep = Math.max(0, STEPS.indexOf(currentStatus));
            const orderDate = ord.createdAt
              ? new Date(ord.createdAt).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : '—';

            return (
              <div
                key={ord._id || ord.orderNumber}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '10px',
                  padding: '22px',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
                }}
              >
                {/* Top Summary */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    paddingBottom: '14px',
                    borderBottom: '1px solid #F3F4F6',
                  }}
                >
                  <div>
                    <span
                      style={{
                        display: 'inline-block',
                        backgroundColor: '#F3F4F6',
                        color: '#111827',
                        fontWeight: '700',
                        fontSize: '13px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        marginRight: '10px',
                      }}
                    >
                      {ord.orderNumber}
                    </span>
                    <span style={{ fontSize: '13px', color: '#6B7280' }}>
                      Ordered on {orderDate}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: '#111827' }}>
                      Total: LKR {formatLKR(ord.total)}
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '2px' }}>
                      {ord.paymentMethod} • {ord.paymentStatus || 'Pending'}
                    </div>
                  </div>
                </div>

                {/* Styled Stepper: Placed -> Shipped -> Out for Delivery -> Delivered */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '10px',
                    margin: '18px 0',
                  }}
                >
                  {STEPS.map((step, idx) => {
                    const done = idx <= activeStep;
                    const isCurrent = step === currentStatus;
                    const isFinalStage =
                      step === 'Out for Delivery' || step === 'Delivered';

                    return (
                      <div
                        key={step}
                        style={{
                          padding: '12px 14px',
                          borderRadius: '8px',
                          background: done
                            ? isFinalStage
                              ? 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)'
                              : '#F9FAFB'
                            : '#F9FAFB',
                          border: isCurrent
                            ? '1.5px solid #059669'
                            : done
                              ? '1px solid #A7F3D0'
                              : '1px solid #E5E7EB',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '11px',
                            fontWeight: '600',
                            color: done ? '#047857' : '#9CA3AF',
                            marginBottom: '4px',
                          }}
                        >
                          STEP {idx + 1} {done ? '• DONE' : ''}
                        </div>
                        <div
                          style={{
                            fontSize: '13.5px',
                            fontWeight: '700',
                            color: done ? '#064E3B' : '#6B7280',
                          }}
                        >
                          {step}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Line-by-line Products */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {(ord.items || []).map((item, idx) => (
                    <div
                      key={`${ord._id}-item-${idx}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '14px',
                        paddingTop: idx > 0 ? '12px' : '0',
                        borderTop: idx > 0 ? '1px solid #F3F4F6' : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <img
                          src={item.image || FALLBACK_IMG}
                          alt={item.name}
                          style={{
                            width: '62px',
                            height: '78px',
                            objectFit: 'cover',
                            borderRadius: '6px',
                            backgroundColor: '#FAF8F5',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#111827' }}>
                            {item.name}
                          </div>
                          <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '3px' }}>
                            Quantity: {item.quantity || 1}
                            {item.size ? ` • Size: ${item.size}` : ''}
                            {item.color ? ` • Color: ${item.color}` : ''}
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#111827' }}>
                        LKR {formatLKR((Number(item.price) || 0) * (Number(item.quantity) || 1))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}