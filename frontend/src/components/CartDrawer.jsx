// components/CartDrawer.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { readStoredDelivery } from './AdminCouponsDelivery';

const FALLBACK_IMG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='110' viewBox='0 0 90 110'%3E%3Crect width='90' height='110' fill='%23F3F4F6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239CA3AF' font-family='sans-serif' font-size='11'%3ENo Image%3C/text%3E%3C/svg%3E";

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems = [],
  onUpdateQuantity,
  onRemoveItem,
  allProducts = [],
  isAuthenticated = false,
  onRequireAuth,
}) {
  const navigate = useNavigate();
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [deliverySettings, setDeliverySettings] = useState(() =>
    readStoredDelivery()
  );

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const syncDelivery = () => setDeliverySettings(readStoredDelivery());
    syncDelivery();
    window.addEventListener('storeDeliveryUpdated', syncDelivery);
    window.addEventListener('storage', syncDelivery);
    return () => {
      window.removeEventListener('storeDeliveryUpdated', syncDelivery);
      window.removeEventListener('storage', syncDelivery);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isMobile = windowWidth <= 640;
  const freeShippingThreshold = Number(
    deliverySettings?.freeShippingThreshold ?? 6000
  );

  const getItemKey = (item, idx = 0) =>
    item.cartKey ||
    `${item.productId || item._id || 'item'}_${item.colorName || item.selectedColor || 'Default'}_${item.size || item.selectedSize || 'M'}_${idx}`;

  const resolveItemImage = (item) => {
    if (item.image && String(item.image).trim() !== '') return item.image;
    const prodId = item.productId || item._id;
    const matched = Array.isArray(allProducts)
      ? allProducts.find((p) => String(p._id || p.id) === String(prodId))
      : null;

    if (matched) {
      const colName = item.colorName || item.selectedColor;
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

  const formatLKR = (num) =>
    Number(num || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const subtotal = (cartItems || []).reduce((sum, item) => {
    const unitPrice = Number(
      item.isOnSale && item.salePrice ? item.salePrice : item.price || 0
    );
    const qty = Number(item.quantity) || 1;
    return sum + unitPrice * qty;
  }, 0);

  const remainingForFreeShipping = Math.max(
    0,
    freeShippingThreshold - subtotal
  );
  const progressPercent =
    freeShippingThreshold > 0
      ? Math.min(100, Math.max(0, (subtotal / freeShippingThreshold) * 100))
      : 100;
  const hasUnlockedFreeShipping =
    freeShippingThreshold <= 0 || subtotal >= freeShippingThreshold;

  const handleProceedNavigation = (targetPath) => {
    onClose?.();
    if (!isAuthenticated) {
      if (typeof onRequireAuth === 'function') {
        onRequireAuth();
      }
      return;
    }
    navigate(targetPath);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.52)',
        zIndex: 1500,
        display: 'flex',
        justifyContent: 'flex-end',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: isMobile ? '100vw' : '440px',
          maxWidth: '100vw',
          height: '100%',
          backgroundColor: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-8px 0 28px rgba(0, 0, 0, 0.18)',
          boxSizing: 'border-box',
        }}
      >
        {/* Top Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 22px',
            borderBottom: '1px solid #E5E7EB',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: '18px',
              fontWeight: '700',
              color: '#111827',
            }}
          >
            Shopping Cart
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Shopping Cart"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '22px',
              lineHeight: 1,
              color: '#374151',
              cursor: 'pointer',
              padding: '2px 6px',
            }}
          >
            ×
          </button>
        </div>

        {/* Red Free Shipping Progress Banner */}
        <div
          style={{
            backgroundColor: '#E53935',
            color: '#FFFFFF',
            padding: '12px 22px',
          }}
        >
          <div
            style={{
              fontSize: '13px',
              fontWeight: '600',
              marginBottom: '8px',
              textAlign: 'center',
            }}
          >
            {hasUnlockedFreeShipping ? (
              'You have unlocked Free Shipping!'
            ) : (
              <>
                Add <strong>LKR{formatLKR(remainingForFreeShipping)}</strong> more
                to get <strong>Free Shipping</strong>
              </>
            )}
          </div>

          <div
            style={{
              width: '100%',
              height: '6px',
              backgroundColor: 'rgba(255, 255, 255, 0.35)',
              borderRadius: '999px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progressPercent}%`,
                height: '100%',
                backgroundColor: '#FFFFFF',
                borderRadius: '999px',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>

        {/* Cart Items List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '14px 22px',
          }}
        >
          {!cartItems || cartItems.length === 0 ? (
            <div
              style={{
                height: '100%',
                minHeight: '220px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                color: '#6B7280',
                gap: '14px',
              }}
            >
              <p style={{ margin: 0, fontSize: '15px' }}>
                Your cart is currently empty.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  navigate('/');
                }}
                style={{
                  backgroundColor: '#1E1E1E',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '10px 20px',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                CONTINUE SHOPPING
              </button>
            </div>
          ) : (
            cartItems.map((item, idx) => {
              const key = getItemKey(item, idx);
              const qty = Number(item.quantity) || 1;
              const unitPrice = Number(
                item.isOnSale && item.salePrice ? item.salePrice : item.price || 0
              );
              const lineTotal = unitPrice * qty;
              const sizeLabel = item.size || item.selectedSize || 'M';
              const colorLabel = item.colorName || item.selectedColor || 'Default';
              const imgSrc = resolveItemImage(item);

              return (
                <div
                  key={key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '14px 0',
                    borderBottom: '1px solid #EFEFEF',
                  }}
                >
                  <img
                    src={imgSrc}
                    alt={item.name}
                    style={{
                      width: '62px',
                      height: '78px',
                      objectFit: 'cover',
                      borderRadius: '4px',
                      backgroundColor: '#FAF8F5',
                      flexShrink: 0,
                    }}
                  />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: '600',
                        color: '#1F2937',
                        marginBottom: '8px',
                        lineHeight: 1.35,
                      }}
                    >
                      {item.name} - {sizeLabel}, {colorLabel}
                    </div>

                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        border: '1px solid #D1D5DB',
                        borderRadius: '3px',
                        height: '30px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity?.(item, -1)}
                        aria-label="Decrease quantity"
                        style={{
                          width: '28px',
                          height: '100%',
                          border: 'none',
                          background: '#FFFFFF',
                          color: '#374151',
                          fontSize: '14px',
                          cursor: 'pointer',
                        }}
                      >
                        -
                      </button>
                      <span
                        style={{
                          padding: '0 10px',
                          fontSize: '12.5px',
                          fontWeight: '600',
                          color: '#111827',
                        }}
                      >
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity?.(item, 1)}
                        aria-label="Increase quantity"
                        style={{
                          width: '28px',
                          height: '100%',
                          border: 'none',
                          background: '#FFFFFF',
                          color: '#374151',
                          fontSize: '14px',
                          cursor: 'pointer',
                        }}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      height: '78px',
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onRemoveItem?.(item)}
                      aria-label={`Remove ${item.name}`}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#9CA3AF',
                        fontSize: '15px',
                        lineHeight: 1,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      ×
                    </button>

                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#111827',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      LKR{formatLKR(lineTotal)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer: Subtotal + VIEW CART + CHECKOUT */}
        <div
          style={{
            borderTop: '1px solid #E5E7EB',
            padding: '16px 22px 22px',
            backgroundColor: '#FFFFFF',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px',
            }}
          >
            <span
              style={{
                fontSize: '14px',
                fontWeight: '700',
                color: '#111827',
              }}
            >
              Subtotal:
            </span>
            <span
              style={{
                fontSize: '15px',
                fontWeight: '700',
                color: '#111827',
              }}
            >
              LKR{formatLKR(subtotal)}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              type="button"
              onClick={() => handleProceedNavigation('/cart')}
              style={{
                width: '100%',
                backgroundColor: '#1E1E1E',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '3px',
                padding: '13px 16px',
                fontSize: '12px',
                fontWeight: '700',
                letterSpacing: '0.8px',
                cursor: 'pointer',
              }}
            >
              VIEW CART
            </button>

            <button
              type="button"
              onClick={() => handleProceedNavigation('/checkout')}
              style={{
                width: '100%',
                backgroundColor: '#1E1E1E',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '3px',
                padding: '13px 16px',
                fontSize: '12px',
                fontWeight: '700',
                letterSpacing: '0.8px',
                cursor: 'pointer',
              }}
            >
              CHECKOUT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}