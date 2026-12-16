import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import API from '../services/api';

const STATUS_SEQUENCE = ['Placed', 'Shipped', 'Out for Delivery', 'Delivered'];

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState('');
  const [isPopupOpen, setIsPopupOpen] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsPopupOpen(true);
  }, [orderId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        navigate('/account?tab=orders');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Please login to view order details.');
      setLoading(false);
      return;
    }

    const loadOrder = async () => {
      try {
        if (!order) setLoading(true);
        const res = await API.get('/orders/my-orders', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const list = Array.isArray(res.data?.orders) ? res.data.orders : [];
        const matched = list.find(
          (o) =>
            String(o.orderNumber) === String(orderId) ||
            String(o._id) === String(orderId)
        );
        if (matched) {
          setOrder(matched);
          setError('');
        } else if (!order) {
          setError('Order not found.');
        }
      } catch (err) {
        if (!order) {
          setError(err?.response?.data?.message || 'Failed to load order details.');
        }
      } finally {
        setLoading(false);
      }
    };

    loadOrder();
  }, [orderId]);

  const formatMoney = (val) =>
    `LKR${Number(val || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatShipping = (fee) => {
    const numFee = Number(fee || 0);
    return numFee <= 0 ? 'Free shipping' : formatMoney(numFee);
  };

  const handleClosePopup = () => {
    setIsPopupOpen(false);
    navigate('/account?tab=orders');
  };

  if (loading) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(17, 24, 39, 0.55)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          zIndex: 9999,
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            backgroundColor: '#FFFFFF',
            padding: '28px 36px',
            borderRadius: '8px',
            fontSize: '15px',
            fontWeight: '600',
            color: '#111111',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
          }}
        >
          Loading order details...
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(17, 24, 39, 0.55)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          zIndex: 9999,
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            backgroundColor: '#FFFFFF',
            padding: '28px',
            borderRadius: '8px',
            maxWidth: '420px',
            width: '100%',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
          }}
        >
          <p style={{ color: '#B91C1C', marginTop: 0, marginBottom: '18px' }}>
            {error || 'Order not found.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/account?tab=orders')}
            style={{
              padding: '10px 18px',
              backgroundColor: '#111111',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: '600',
            }}
          >
            Back to Orders
          </button>
        </div>
      </div>
    );
  }

  const placedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';

  const currentStatus = order.orderStatus || 'Placed';
  const activeIdx = Math.max(0, STATUS_SEQUENCE.indexOf(currentStatus));
  const addr = order.shippingAddress || {};

  const isCOD = String(order.paymentMethod || '').toUpperCase() === 'COD';
  const paymentMethodLabel = isCOD ? 'Cash on delivery' : 'Card';

  return (
    <div style={{ minHeight: '70vh', fontFamily: 'sans-serif', color: '#111111' }}>
      {/* Blurred Background Layer */}
      <div
        onClick={handleClosePopup}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(17, 24, 39, 0.58)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          display: isPopupOpen ? 'flex' : 'none',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          zIndex: 9999,
        }}
      >
        {/* Pop-up Window Card */}
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: '820px',
            maxHeight: '88vh',
            overflowY: 'auto',
            backgroundColor: '#FFFFFF',
            borderRadius: '10px',
            padding: '28px',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)',
            position: 'relative',
          }}
        >
          {/* Pop-up Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '16px',
              paddingBottom: '16px',
              marginBottom: '20px',
              borderBottom: '1px solid #E5E7EB',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '2px' }}>
                Hello, <strong>{addr.firstName || 'Customer'}</strong>
              </div>
              <h1 style={{ fontSize: '26px', fontWeight: '700', margin: 0 }}>
                {order.orderNumber}
              </h1>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                onClick={handleClosePopup}
                style={{
                  padding: '8px 14px',
                  backgroundColor: '#F9FAFB',
                  border: '1px solid #D1D5DB',
                  borderRadius: '6px',
                  fontWeight: '600',
                  fontSize: '13px',
                  cursor: 'pointer',
                  color: '#111111',
                }}
              >
                ← Back to Orders
              </button>
              <button
                type="button"
                onClick={handleClosePopup}
                aria-label="Close popup"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: '#F3F4F6',
                  color: '#111111',
                  fontSize: '18px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                ×
              </button>
            </div>
          </div>

          <p style={{ fontSize: '15px', lineHeight: '1.6', marginTop: 0 }}>
            Order <strong>{order.orderNumber}</strong> was placed on{' '}
            <strong>{placedDate}</strong> and is currently{' '}
            <strong>{currentStatus}</strong>.
          </p>

          <h2 style={{ fontSize: '20px', fontWeight: '700', margin: '22px 0 12px' }}>
            Order updates
          </h2>
          <ol style={{ paddingLeft: '20px', margin: '0 0 24px', lineHeight: '1.8', fontSize: '14px' }}>
            {STATUS_SEQUENCE.slice(0, activeIdx + 1).map((st) => (
              <li key={st} style={{ marginBottom: '4px' }}>
                <strong>{st}</strong>
                {st === currentStatus ? ' (Current status)' : ''}
              </li>
            ))}
          </ol>

          <h2 style={{ fontSize: '20px', fontWeight: '700', margin: '0 0 14px' }}>
            Order details
          </h2>

          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '22px',
              fontSize: '14px',
            }}
          >
            <tbody>
              {(order.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td
                    style={{
                      border: '1px solid #D1D5DB',
                      padding: '12px 14px',
                      fontWeight: '600',
                    }}
                  >
                    {item.name}
                    {item.size ? ` - ${item.size}` : ''}
                    {item.color ? `, ${item.color}` : ''} × {item.quantity || 1}
                  </td>
                  <td style={{ border: '1px solid #D1D5DB', padding: '12px 14px' }}>
                    {formatMoney(
                      (Number(item.price) || 0) * (Number(item.quantity) || 1)
                    )}
                  </td>
                </tr>
              ))}
              <tr>
                <td style={{ border: '1px solid #D1D5DB', padding: '12px 14px', fontWeight: '700' }}>
                  Subtotal:
                </td>
                <td style={{ border: '1px solid #D1D5DB', padding: '12px 14px' }}>
                  {formatMoney(order.subtotal)}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #D1D5DB', padding: '12px 14px', fontWeight: '700' }}>
                  Shipping:
                </td>
                <td style={{ border: '1px solid #D1D5DB', padding: '12px 14px' }}>
                  {formatShipping(order.shippingFee)}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #D1D5DB', padding: '12px 14px', fontWeight: '700' }}>
                  Total:
                </td>
                <td style={{ border: '1px solid #D1D5DB', padding: '12px 14px', fontWeight: '700' }}>
                  {formatMoney(order.total)}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #D1D5DB', padding: '12px 14px', fontWeight: '700' }}>
                  Payment method:
                </td>
                <td style={{ border: '1px solid #D1D5DB', padding: '12px 14px' }}>
                  {paymentMethodLabel}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Shipping Address Only */}
          <div style={{ border: '1px solid #D1D5DB', width: '100%', marginBottom: '24px' }}>
            <div
              style={{
                backgroundColor: '#F3F4F6',
                padding: '12px 16px',
                fontSize: '18px',
                fontWeight: '700',
                borderBottom: '1px solid #D1D5DB',
              }}
            >
              Shipping address
            </div>
            <div style={{ padding: '16px', fontSize: '14px', lineHeight: '1.7' }}>
              <div>
                {addr.firstName} {addr.lastName}
              </div>
              <div>{addr.street || addr.address}</div>
              <div>{addr.city}</div>
              <div>{addr.postalCode}</div>
              {addr.phone && <div>📞 {addr.phone}</div>}
              {order.customerEmail && <div>✉️ {order.customerEmail}</div>}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            style={{
              backgroundColor: '#111111',
              color: '#FFFFFF',
              border: 'none',
              padding: '12px 24px',
              fontSize: '13px',
              fontWeight: '700',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            ORDER AGAIN
          </button>
        </div>
      </div>
    </div>
  );
}