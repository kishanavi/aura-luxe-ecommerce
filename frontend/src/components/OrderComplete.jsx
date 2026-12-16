import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import API from '../services/api';

const FALLBACK_IMG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='110' viewBox='0 0 90 110'%3E%3Crect width='90' height='110' fill='%23F3F4F6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239CA3AF' font-family='sans-serif' font-size='11'%3ENo Image%3C/text%3E%3C/svg%3E";

const LAST_ORDER_STORAGE_KEY = 'last_completed_order';
const CHECKOUT_DRAFT_KEY = 'payhere_checkout_draft';
const THANK_YOU_TEXT = 'Thank you. Your order has been received.';

export default function OrderComplete({
  allProducts = [],
  onClearCart,
  isAuthenticated = false,
  onRequireAuth,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const stateOrder = location.state?.order || null;
  const clearedCartRef = useRef(false);

  const token =
    typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const hasAuth = Boolean(isAuthenticated || token);

  useEffect(() => {
    if (!hasAuth) {
      if (typeof onRequireAuth === 'function') {
        onRequireAuth();
      }
      navigate('/', { replace: true });
    }
  }, [hasAuth, onRequireAuth, navigate]);

  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const isMobile = windowWidth <= 768;

  // பக்கம் திறக்கும்போதே எப்போதும் மேலே scroll ஆக
  useEffect(() => {
    if (!hasAuth) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [hasAuth]);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const initialOrder = useMemo(() => {
    if (stateOrder) {
      try {
        sessionStorage.setItem(
          LAST_ORDER_STORAGE_KEY,
          JSON.stringify(stateOrder)
        );
      } catch {
        // ignore storage errors
      }
      return stateOrder;
    }

    try {
      const saved = sessionStorage.getItem(LAST_ORDER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }, [stateOrder]);

  const [order, setOrder] = useState(initialOrder);

  useEffect(() => {
    setOrder(initialOrder);
  }, [initialOrder]);

  useEffect(() => {
    if (!hasAuth || !order || clearedCartRef.current) return;
    clearedCartRef.current = true;
    try {
      sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
    } catch {
      // ignore storage errors
    }
    if (typeof onClearCart === 'function') {
      onClearCart();
    }
  }, [hasAuth, order, onClearCart]);

  useEffect(() => {
    if (!hasAuth) return;

    const orderNum = order?.orderNumber || order?.orderId;
    const authToken = localStorage.getItem('token');
    const methodUpper = String(order?.paymentMethod || '')
      .trim()
      .toUpperCase();

    if (
      !orderNum ||
      !authToken ||
      methodUpper === 'COD' ||
      order?.paymentStatus === 'Paid'
    ) {
      return;
    }

    let cancelled = false;

    const syncPaymentStatus = async () => {
      try {
        const res = await API.get(`/orders/status/${orderNum}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const latestStatus = res.data?.paymentStatus;
        if (!cancelled && latestStatus) {
          setOrder((prev) => {
            if (!prev || prev.paymentStatus === latestStatus) return prev;
            const updated = { ...prev, paymentStatus: latestStatus };
            try {
              sessionStorage.setItem(
                LAST_ORDER_STORAGE_KEY,
                JSON.stringify(updated)
              );
            } catch {
              // ignore storage errors
            }
            return updated;
          });
        }
      } catch {
        // ignore transient status check error
      }
    };

    syncPaymentStatus();
    const timer = setInterval(syncPaymentStatus, 4000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [
    hasAuth,
    order?.orderNumber,
    order?.orderId,
    order?.paymentMethod,
    order?.paymentStatus,
  ]);

  if (!hasAuth) {
    return null;
  }

  const formatLKR = (num) =>
    Number(num || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const resolveItemImage = (item) => {
    if (item.image && String(item.image).trim() !== '') return item.image;
    const prodId = item.productId || item._id;
    const matched = Array.isArray(allProducts)
      ? allProducts.find((p) => String(p._id || p.id) === String(prodId))
      : null;

    if (matched) {
      const colName = item.colorName || item.color || item.selectedColor;
      const cols = Array.isArray(matched.colors) ? matched.colors : [];
      const colObj =
        cols.find(
          (c) =>
            String(c.colorName || '').toLowerCase() ===
            String(colName || '').toLowerCase()
        ) || cols[0];

      const colImg =
        colObj?.images?.[0]?.url ||
        (typeof colObj?.images?.[0] === 'string' ? colObj.images[0] : '') ||
        colObj?.image;

      if (colImg) return colImg;
      if (Array.isArray(matched.images) && matched.images.length > 0) {
        const first = matched.images[0];
        return typeof first === 'string'
          ? first
          : first?.url || first?.image || FALLBACK_IMG;
      }
      if (matched.image) return matched.image;
    }

    return FALLBACK_IMG;
  };

  const normalizedPaymentMethod = String(order?.paymentMethod || '')
    .trim()
    .toUpperCase();
  const isCOD = normalizedPaymentMethod === 'COD';
  const paymentMethodLabel = isCOD
    ? 'Cash on delivery'
    : order?.cardLast4
    ? `Visa, Mastercard •••• ${order.cardLast4}`
    : 'Visa, Mastercard';

  const isPaid = order?.paymentStatus === 'Paid';
  const paymentStatusLabel = isPaid
    ? 'Paid'
    : isCOD
    ? 'Pay on Delivery'
    : 'Submitted via PayHere';

  const displayOrderId =
    order?.orderNumber || order?.orderId || order?._id || '—';
  const displayEmail =
    order?.customerEmail ||
    order?.contactEmail ||
    order?.shippingAddress?.email ||
    '';

  const items = order?.items || [];
  const subtotal = Number(order?.subtotal || 0);
  const discount = Number(order?.discount || 0);
  const shippingFee = Number(order?.shippingFee || 0);
  const total = Number(order?.total || 0);
  const addr = order?.shippingAddress || {};
  const streetLine = addr.street || addr.address || '';

  return (
    <div
      style={{
        maxWidth: '1240px',
        margin: '0 auto',
        padding: isMobile ? '20px 16px 64px' : '32px 40px 80px',
        fontFamily: 'sans-serif',
        color: '#111827',
      }}
    >
      <style>{`
        @keyframes orderCardReveal {
          0% {
            opacity: 0;
            transform: translateY(18px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes letterFadeIn {
          0% {
            opacity: 0;
            transform: translateY(6px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .order-complete-card {
          animation: orderCardReveal 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .letter-anim-char {
          display: inline-block;
          opacity: 0;
          animation: letterFadeIn 0.25s ease forwards;
        }
      `}</style>

      <h1
        style={{
          margin: '0 0 24px',
          fontSize: isMobile ? '28px' : '36px',
          fontWeight: '700',
          color: '#111827',
        }}
      >
        Order Complete
      </h1>

      {/* Stepper: 1 Shopping Cart -> 2 Checkout details -> 3 Order Complete */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: isMobile ? '12px' : '28px',
          marginBottom: '36px',
          paddingBottom: '18px',
          borderBottom: '1px solid #E5E7EB',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            opacity: 0.5,
          }}
        >
          <span
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: '#9CA3AF',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            1
          </span>
          <span
            style={{
              fontSize: isMobile ? '15px' : '20px',
              fontWeight: '500',
              color: '#374151',
            }}
          >
            Shopping Cart
          </span>
        </div>

        <span style={{ color: '#9CA3AF', fontSize: '16px' }}>›</span>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            opacity: 0.5,
          }}
        >
          <span
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: '#9CA3AF',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            2
          </span>
          <span
            style={{
              fontSize: isMobile ? '15px' : '20px',
              fontWeight: '500',
              color: '#374151',
            }}
          >
            Checkout details
          </span>
        </div>

        <span style={{ color: '#9CA3AF', fontSize: '16px' }}>›</span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: '#111827',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            3
          </span>
          <span
            style={{
              fontSize: isMobile ? '15px' : '20px',
              fontWeight: '700',
              color: '#111827',
            }}
          >
            Order Complete
          </span>
        </div>
      </div>

      {!order ? (
        <div
          className="order-complete-card"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            padding: '48px 24px',
            textAlign: 'center',
            boxShadow: '0 8px 24px rgba(17, 24, 39, 0.04)',
          }}
        >
          <p style={{ margin: '0 0 18px', fontSize: '16px', color: '#4B5563' }}>
            No completed order found.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            style={{
              backgroundColor: '#111827',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '4px',
              padding: '12px 24px',
              fontSize: '12px',
              fontWeight: '700',
              letterSpacing: '0.8px',
              cursor: 'pointer',
            }}
          >
            CONTINUE SHOPPING
          </button>
        </div>
      ) : (
        <div
          className="order-complete-card"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            padding: isMobile ? '22px 18px' : '36px 40px',
            boxShadow: '0 10px 30px rgba(17, 24, 39, 0.05)',
          }}
        >
          {/* Green Status Pill */}
          <span
            style={{
              display: 'inline-block',
              fontSize: '11.5px',
              fontWeight: '700',
              letterSpacing: '0.7px',
              textTransform: 'uppercase',
              color: '#047857',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              padding: '4px 10px',
              borderRadius: '999px',
              marginBottom: '12px',
            }}
          >
            Order Confirmed • {order.orderStatus || 'Placed'}
          </span>

          {/* Letter-by-letter Animated Heading */}
          <h2
            aria-label={THANK_YOU_TEXT}
            style={{
              margin: '0 0 10px',
              fontSize: isMobile ? '20px' : '25px',
              fontWeight: '700',
              color: '#111827',
              letterSpacing: '-0.2px',
              lineHeight: 1.35,
            }}
          >
            {THANK_YOU_TEXT.split('').map((char, index) => (
              <span
                key={index}
                className="letter-anim-char"
                style={{
                  animationDelay: `${index * 0.025}s`,
                  whiteSpace: char === ' ' ? 'pre' : 'normal',
                }}
              >
                {char}
              </span>
            ))}
          </h2>

          {/* Summary Strip (3 items only: Order ID, Payment Method, Payment Status) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
              gap: '16px',
              padding: '20px',
              margin: '20px 0 28px',
              backgroundColor: '#FAFAFA',
              borderRadius: '6px',
              border: '1px solid #E5E7EB',
              fontSize: '13.5px',
            }}
          >
            <div>
              <div
                style={{
                  color: '#6B7280',
                  fontSize: '12px',
                  marginBottom: '5px',
                }}
              >
                Order ID
              </div>
              <strong style={{ fontSize: '14px', wordBreak: 'break-word' }}>
                {displayOrderId}
              </strong>
            </div>

            <div>
              <div
                style={{
                  color: '#6B7280',
                  fontSize: '12px',
                  marginBottom: '5px',
                }}
              >
                Payment Method
              </div>
              <strong style={{ fontSize: '14px' }}>{paymentMethodLabel}</strong>
            </div>

            <div>
              <div
                style={{
                  color: '#6B7280',
                  fontSize: '12px',
                  marginBottom: '5px',
                }}
              >
                Payment Status
              </div>
              <strong
                style={{
                  fontSize: '14px',
                  color: isPaid || isCOD ? '#047857' : '#374151',
                }}
              >
                {paymentStatusLabel}
              </strong>
            </div>
          </div>

          {/* Order Details & Shipping Address */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : '1.45fr 1fr',
              gap: '32px',
              marginBottom: '32px',
              alignItems: 'start',
            }}
          >
            {/* Ordered Items */}
            <div>
              <h3
                style={{
                  margin: '0 0 14px',
                  fontSize: '16px',
                  fontWeight: '700',
                  paddingBottom: '10px',
                  borderBottom: '1px solid #E5E7EB',
                }}
              >
                Order Details
              </h3>

              {items.map((item, idx) => {
                const qty = Number(item.quantity) || 1;
                const unitPrice = Number(item.price || 0);
                const lineTotal = unitPrice * qty;
                return (
                  <div
                    key={`${item.productId || item._id || 'item'}_${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '14px',
                      padding: '14px 0',
                      borderBottom: '1px solid #F3F4F6',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                      }}
                    >
                      <img
                        src={resolveItemImage(item)}
                        alt={item.name}
                        style={{
                          width: '58px',
                          height: '72px',
                          objectFit: 'cover',
                          borderRadius: '6px',
                          border: '1px solid #E5E7EB',
                          backgroundColor: '#FAF8F5',
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div
                          style={{
                            fontSize: '14.5px',
                            fontWeight: '600',
                            marginBottom: '4px',
                          }}
                        >
                          {item.name} × {qty}
                        </div>
                        <div style={{ fontSize: '12.5px', color: '#6B7280' }}>
                          Size: {item.size || 'M'} / Color:{' '}
                          {item.color || 'Default'}
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: '14.5px',
                        fontWeight: '600',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      LKR{formatLKR(lineTotal)}
                    </div>
                  </div>
                );
              })}

              <div
                style={{
                  marginTop: '18px',
                  padding: '16px',
                  backgroundColor: '#FAFAFA',
                  borderRadius: '6px',
                  border: '1px solid #F3F4F6',
                  fontSize: '13.5px',
                  lineHeight: 1.9,
                }}
              >
                <div
                  style={{ display: 'flex', justifyContent: 'space-between' }}
                >
                  <span style={{ color: '#4B5563' }}>Subtotal:</span>
                  <span>LKR{formatLKR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#059669',
                    }}
                  >
                    <span>
                      Discount
                      {order.couponCode ? ` (${order.couponCode})` : ''}:
                    </span>
                    <span>-LKR{formatLKR(discount)}</span>
                  </div>
                )}
                <div
                  style={{ display: 'flex', justifyContent: 'space-between' }}
                >
                  <span style={{ color: '#4B5563' }}>Flat rate:</span>
                  <span>
                    {shippingFee === 0 ? 'Free' : `LKR${formatLKR(shippingFee)}`}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '16px',
                    fontWeight: '700',
                    marginTop: '8px',
                    paddingTop: '10px',
                    borderTop: '1px solid #E5E7EB',
                  }}
                >
                  <span>Total:</span>
                  <span>LKR{formatLKR(total)}</span>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div>
              <h3
                style={{
                  margin: '0 0 14px',
                  fontSize: '16px',
                  fontWeight: '700',
                  paddingBottom: '10px',
                  borderBottom: '1px solid #E5E7EB',
                }}
              >
                Shipping Address
              </h3>
              <div
                style={{
                  fontSize: '14px',
                  lineHeight: 1.8,
                  color: '#374151',
                  backgroundColor: '#FAFAFA',
                  padding: '18px 20px',
                  borderRadius: '6px',
                  border: '1px solid #E5E7EB',
                }}
              >
                <div style={{ fontSize: '15px', marginBottom: '4px' }}>
                  <strong>
                    {addr.firstName} {addr.lastName}
                  </strong>
                </div>
                {streetLine && <div>{streetLine}</div>}
                {addr.apartment && <div>{addr.apartment}</div>}
                <div>
                  {[addr.city, addr.postalCode].filter(Boolean).join(' ')}
                </div>
                <div>{addr.country || 'Sri Lanka'}</div>
                {addr.phone && (
                  <div style={{ marginTop: '6px' }}>Phone: {addr.phone}</div>
                )}
                {displayEmail && <div>Email: {displayEmail}</div>}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => navigate('/')}
              style={{
                backgroundColor: '#111827',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '4px',
                padding: '13px 24px',
                fontSize: '12px',
                fontWeight: '700',
                letterSpacing: '0.8px',
                cursor: 'pointer',
              }}
            >
              CONTINUE SHOPPING
            </button>
            <button
              type="button"
              onClick={() => navigate('/account?tab=orders')}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#111827',
                border: '1px solid #111827',
                borderRadius: '4px',
                padding: '13px 24px',
                fontSize: '12px',
                fontWeight: '700',
                letterSpacing: '0.8px',
                cursor: 'pointer',
              }}
            >
              VIEW MY ORDERS
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
