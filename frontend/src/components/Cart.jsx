// components/Cart.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { readStoredCoupons, readStoredDelivery } from './AdminCouponsDelivery';

const FALLBACK_IMG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='110' viewBox='0 0 90 110'%3E%3Crect width='90' height='110' fill='%23F3F4F6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239CA3AF' font-family='sans-serif' font-size='11'%3ENo Image%3C/text%3E%3C/svg%3E";

export default function Cart({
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
  const [isCouponOpen, setIsCouponOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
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
    window.addEventListener('storeDeliveryUpdated', syncDelivery);
    window.addEventListener('storage', syncDelivery);
    return () => {
      window.removeEventListener('storeDeliveryUpdated', syncDelivery);
      window.removeEventListener('storage', syncDelivery);
    };
  }, []);

  const isMobile = windowWidth <= 768;

  const getItemKey = (item, idx = 0) =>
    item.cartKey ||
    `${item.productId || item._id || 'item'}_${item.colorName || item.selectedColor || 'Default'}_${item.size || item.selectedSize || 'M'}_${idx}`;

  const findMatchedProduct = (item) => {
    const prodId = item.productId || item._id;
    if (!Array.isArray(allProducts)) return null;
    return (
      allProducts.find(
        (p) =>
          (prodId && String(p._id || p.id) === String(prodId)) ||
          (!prodId && item.name && String(p.name || '').toLowerCase() === String(item.name).toLowerCase())
      ) || null
    );
  };

  const getMaxAvailableStock = (item) => {
    const matched = findMatchedProduct(item);
    const sizeLabel = String(item.size || item.selectedSize || '').trim();
    const colorLabel = String(item.colorName || item.selectedColor || '').trim();

    if (matched) {
      const cols = Array.isArray(matched.colors) ? matched.colors : [];
      if (cols.length > 0) {
        const colObj = cols.find(
          (c) => String(c.colorName || '').trim().toLowerCase() === colorLabel.toLowerCase()
        );
        if (colObj) {
          if (colObj.sizes && !Array.isArray(colObj.sizes) && typeof colObj.sizes === 'object') {
            const matchedSizeKey = Object.keys(colObj.sizes).find(
              (k) => String(k).toUpperCase() === sizeLabel.toUpperCase()
            );
            if (matchedSizeKey !== undefined) {
              return Math.max(0, Number(colObj.sizes[matchedSizeKey]) || 0);
            }
          }
          if (Array.isArray(colObj.sizes)) {
            const foundSize = colObj.sizes.find(
              (s) => String(s.size || s.name || '').toUpperCase() === sizeLabel.toUpperCase()
            );
            if (foundSize) {
              return Math.max(
                0,
                Number(foundSize.stock ?? foundSize.quantity ?? foundSize.qty ?? 0) || 0
              );
            }
          }
          if (colObj.stock !== undefined || colObj.quantity !== undefined) {
            return Math.max(0, Number(colObj.stock ?? colObj.quantity ?? 0) || 0);
          }
        }
      }

      if (Array.isArray(matched.variants) && matched.variants.length > 0) {
        const variant = matched.variants.find(
          (v) =>
            String(v.color || v.colorName || '').trim().toLowerCase() ===
              colorLabel.toLowerCase() &&
            String(v.size || '').toUpperCase() === sizeLabel.toUpperCase()
        );
        if (variant) {
          return Math.max(0, Number(variant.stock ?? variant.quantity ?? 0) || 0);
        }
      }

      if (matched.stock !== undefined || matched.quantity !== undefined) {
        return Math.max(0, Number(matched.stock ?? matched.quantity ?? 0) || 0);
      }
    }

    if (item.maxStock !== undefined && item.maxStock !== null) {
      return Math.max(0, Number(item.maxStock) || 0);
    }

    return null;
  };

  const resolveItemImage = (item) => {
    if (item.image && String(item.image).trim() !== '') return item.image;
    const matched = findMatchedProduct(item);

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
    const qty = Math.max(1, Number(item.quantity) || 1);
    return sum + unitPrice * qty;
  }, 0);

  const shippingFee =
    subtotal === 0
      ? 0
      : subtotal >= deliverySettings.freeShippingThreshold
      ? 0
      : deliverySettings.flatRate;

  const discountAmount = appliedCoupon ? appliedCoupon.amount : 0;
  const estimatedTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    const allCoupons = readStoredCoupons();
    const matched = allCoupons.find(
      (c) => String(c.code || '').toUpperCase() === code
    );

    if (!matched || !matched.isActive) {
      setAppliedCoupon(null);
      setCouponError('Invalid or inactive coupon code.');
      return;
    }

    if (matched.expiryDate) {
      const endOfDay = new Date(`${matched.expiryDate}T23:59:59.999`);
      if (Number.isNaN(endOfDay.getTime()) || new Date() > endOfDay) {
        setAppliedCoupon(null);
        setCouponError('This coupon has expired.');
        return;
      }
    }

    const minAmt = Number(matched.minOrderAmount || 0);
    if (subtotal < minAmt) {
      setAppliedCoupon(null);
      setCouponError(`Minimum order amount is LKR ${formatLKR(minAmt)}.`);
      return;
    }

    const rawDiscount =
      matched.discountType === 'percentage'
        ? (subtotal * Number(matched.discountValue || 0)) / 100
        : Number(matched.discountValue || 0);

    const finalDiscount = Math.min(subtotal, Math.max(0, rawDiscount));
    setAppliedCoupon({ code: matched.code, amount: finalDiscount });
    setCouponError('');
  };

  const handleProceedToCheckout = () => {
    if (!cartItems || cartItems.length === 0) return;
    if (!isAuthenticated) {
      if (typeof onRequireAuth === 'function') {
        onRequireAuth();
      }
      return;
    }
    navigate('/checkout', {
      state: {
        coupon: appliedCoupon,
        shippingFee,
      },
    });
  };

  return (
    <div
      style={{
        maxWidth: '1240px',
        margin: '0 auto',
        padding: isMobile ? '20px 16px 56px' : '32px 40px 72px',
        fontFamily: 'sans-serif',
        color: '#111827',
      }}
    >
      <h1
        style={{
          margin: '0 0 24px',
          fontSize: isMobile ? '28px' : '36px',
          fontWeight: '700',
          color: '#111827',
        }}
      >
        Cart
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
            1
          </span>
          <span
            style={{
              fontSize: isMobile ? '15px' : '20px',
              fontWeight: '600',
              color: '#111827',
            }}
          >
            Shopping Cart
          </span>
        </div>

        <span style={{ color: '#9CA3AF', fontSize: '16px' }}>›</span>

        <div
          onClick={handleProceedToCheckout}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            opacity: cartItems && cartItems.length > 0 ? 0.85 : 0.45,
            cursor: cartItems && cartItems.length > 0 ? 'pointer' : 'default',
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

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            opacity: 0.45,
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
            3
          </span>
          <span
            style={{
              fontSize: isMobile ? '15px' : '20px',
              fontWeight: '500',
              color: '#374151',
            }}
          >
            Order Complete
          </span>
        </div>
      </div>

      {!cartItems || cartItems.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '6px',
            padding: '48px 24px',
            textAlign: 'center',
          }}
        >
          <p style={{ margin: '0 0 18px', fontSize: '16px', color: '#4B5563' }}>
            Your shopping cart is currently empty.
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
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : '1.65fr 1fr',
            gap: isMobile ? '24px' : '40px',
            alignItems: 'start',
          }}
        >
          {/* Left Column: Cart Products */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '6px',
              padding: isMobile ? '16px' : '24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingBottom: '12px',
                borderBottom: '1px solid #E5E7EB',
                fontSize: '12px',
                fontWeight: '700',
                letterSpacing: '0.6px',
                color: '#4B5563',
                textTransform: 'uppercase',
              }}
            >
              <span>PRODUCT</span>
              <span>TOTAL</span>
            </div>

            {cartItems.map((item, idx) => {
              const key = getItemKey(item, idx);
              const prodId = item.productId || item._id;
              const qty = Math.max(1, Number(item.quantity) || 1);
              const hasSale = Boolean(item.isOnSale && item.salePrice);
              const regularPrice = Number(item.price || 0);
              const effectivePrice = hasSale ? Number(item.salePrice) : regularPrice;
              const lineTotal = effectivePrice * qty;
              const savedAmount =
                hasSale && regularPrice > effectivePrice
                  ? (regularPrice - effectivePrice) * qty
                  : 0;

              const sizeLabel = item.size || item.selectedSize || 'M';
              const colorLabel = item.colorName || item.selectedColor || 'Default';
              const imgSrc = resolveItemImage(item);
              const maxStock = getMaxAvailableStock(item);
              const isMinusDisabled = qty <= 1;
              const isPlusDisabled = maxStock !== null && qty >= maxStock;

              const handleGoToProductDetail = () => {
                if (!prodId) return;
                navigate(`/product/${prodId}`);
              };

              const handleDecreaseQty = () => {
                if (isMinusDisabled) return;
                onUpdateQuantity?.(item, -1);
              };

              const handleIncreaseQty = () => {
                if (isPlusDisabled) return;
                onUpdateQuantity?.(item, 1);
              };

              return (
                <div
                  key={key}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '16px',
                    padding: '20px 0',
                    borderBottom:
                      idx === cartItems.length - 1 ? 'none' : '1px solid #EFEFEF',
                  }}
                >
                  <div style={{ display: 'flex', gap: '16px', flex: 1, minWidth: 0 }}>
                    <img
                      src={imgSrc}
                      alt={item.name}
                      onClick={handleGoToProductDetail}
                      style={{
                        width: '78px',
                        height: '98px',
                        objectFit: 'cover',
                        borderRadius: '4px',
                        backgroundColor: '#FAF8F5',
                        flexShrink: 0,
                        cursor: prodId ? 'pointer' : 'default',
                      }}
                    />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        onClick={handleGoToProductDetail}
                        style={{
                          fontSize: '15px',
                          fontWeight: '600',
                          color: '#111827',
                          marginBottom: '6px',
                          cursor: prodId ? 'pointer' : 'default',
                        }}
                        onMouseEnter={(e) => {
                          if (prodId) e.currentTarget.style.textDecoration = 'underline';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.textDecoration = 'none';
                        }}
                      >
                        {item.name}
                      </div>

                      <div
                        style={{
                          fontSize: '13px',
                          color: '#4B5563',
                          marginBottom: '6px',
                        }}
                      >
                        {hasSale ? (
                          <>
                            <span
                              style={{
                                textDecoration: 'line-through',
                                color: '#9CA3AF',
                                marginRight: '8px',
                              }}
                            >
                              LKR{formatLKR(regularPrice)}
                            </span>
                            <span style={{ fontWeight: '600', color: '#111827' }}>
                              LKR{formatLKR(effectivePrice)}
                            </span>
                          </>
                        ) : (
                          <span style={{ fontWeight: '600', color: '#111827' }}>
                            LKR{formatLKR(effectivePrice)}
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          fontSize: '12.5px',
                          color: '#6B7280',
                          marginBottom: '12px',
                        }}
                      >
                        Size: {sizeLabel} / Color: {colorLabel}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            border: '1px solid #D1D5DB',
                            borderRadius: '4px',
                            height: '32px',
                          }}
                        >
                          <button
                            type="button"
                            onClick={handleDecreaseQty}
                            disabled={isMinusDisabled}
                            aria-label="Decrease quantity"
                            style={{
                              width: '30px',
                              height: '100%',
                              border: 'none',
                              background: '#FFFFFF',
                              color: '#374151',
                              fontSize: '15px',
                              cursor: isMinusDisabled ? 'not-allowed' : 'pointer',
                              opacity: isMinusDisabled ? 0.45 : 1,
                            }}
                          >
                            -
                          </button>
                          <span
                            style={{
                              padding: '0 10px',
                              fontSize: '13px',
                              fontWeight: '600',
                              color: '#111827',
                            }}
                          >
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={handleIncreaseQty}
                            disabled={isPlusDisabled}
                            aria-label="Increase quantity"
                            title={
                              isPlusDisabled
                                ? `Maximum available stock (${maxStock}) reached`
                                : 'Increase quantity'
                            }
                            style={{
                              width: '30px',
                              height: '100%',
                              border: 'none',
                              background: '#FFFFFF',
                              color: '#374151',
                              fontSize: '15px',
                              cursor: isPlusDisabled ? 'not-allowed' : 'pointer',
                              opacity: isPlusDisabled ? 0.45 : 1,
                            }}
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem?.(item)}
                          aria-label={`Remove ${item.name}`}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#6B7280',
                            fontSize: '14px',
                            cursor: 'pointer',
                            padding: '4px',
                          }}
                          title="Remove item"
                        >
                          🗑
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div
                      style={{
                        fontSize: '14px',
                        fontWeight: '700',
                        color: '#111827',
                        marginBottom: savedAmount > 0 ? '6px' : 0,
                      }}
                    >
                      LKR{formatLKR(lineTotal)}
                    </div>
                    {savedAmount > 0 && (
                      <span
                        style={{
                          display: 'inline-block',
                          backgroundColor: '#E5E7EB',
                          color: '#374151',
                          fontSize: '11px',
                          fontWeight: '600',
                          padding: '2px 7px',
                          borderRadius: '3px',
                        }}
                      >
                        Save LKR{formatLKR(savedAmount)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: CART TOTALS */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '6px',
              padding: isMobile ? '18px' : '24px',
            }}
          >
            <div
              style={{
                fontSize: '12px',
                fontWeight: '700',
                letterSpacing: '0.6px',
                color: '#111827',
                paddingBottom: '14px',
                borderBottom: '1px solid #E5E7EB',
                textTransform: 'uppercase',
              }}
            >
              CART TOTALS
            </div>

            {/* Add Coupons Accordion */}
            <div style={{ borderBottom: '1px solid #E5E7EB', padding: '14px 0' }}>
              <button
                type="button"
                onClick={() => setIsCouponOpen((prev) => !prev)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'none',
                  border: 'none',
                  outline: 'none',
                  boxShadow: 'none',
                  WebkitTapHighlightColor: 'transparent',
                  padding: 0,
                  fontSize: '13.5px',
                  fontWeight: '500',
                  color: '#1F2937',
                  cursor: 'pointer',
                }}
              >
                <span>Add coupons</span>
                <span>{isCouponOpen ? '˄' : '˅'}</span>
              </button>

              {isCouponOpen && (
                <form onSubmit={handleApplyCoupon} style={{ marginTop: '12px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Enter coupon code"
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        border: '1px solid #D1D5DB',
                        borderRadius: '4px',
                        fontSize: '13px',
                      }}
                    />
                    <button
                      type="submit"
                      style={{
                        backgroundColor: '#111827',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '8px 14px',
                        fontSize: '12px',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      Apply
                    </button>
                  </div>
                  {couponError && (
                    <div
                      style={{
                        color: '#DC2626',
                        fontSize: '12px',
                        marginTop: '6px',
                      }}
                    >
                      {couponError}
                    </div>
                  )}
                  {appliedCoupon && (
                    <div
                      style={{
                        color: '#059669',
                        fontSize: '12px',
                        marginTop: '6px',
                      }}
                    >
                      Applied {appliedCoupon.code} (-LKR
                      {formatLKR(appliedCoupon.amount)})
                    </div>
                  )}
                </form>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '14px 0',
                borderBottom: '1px solid #EFEFEF',
                fontSize: '13.5px',
              }}
            >
              <span style={{ color: '#4B5563' }}>Subtotal</span>
              <span style={{ fontWeight: '600', color: '#111827' }}>
                LKR{formatLKR(subtotal)}
              </span>
            </div>

            {discountAmount > 0 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '12px 0',
                  borderBottom: '1px solid #EFEFEF',
                  fontSize: '13.5px',
                  color: '#059669',
                }}
              >
                <span>Discount ({appliedCoupon.code})</span>
                <span>-LKR{formatLKR(discountAmount)}</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '14px 0',
                borderBottom: '1px solid #E5E7EB',
                fontSize: '13.5px',
              }}
            >
              <span style={{ color: '#4B5563' }}>Flat rate</span>
              <span style={{ fontWeight: '600', color: '#111827' }}>
                {shippingFee === 0 ? 'Free' : `LKR${formatLKR(shippingFee)}`}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                padding: '16px 0',
              }}
            >
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: '700',
                  color: '#111827',
                }}
              >
                Estimated total
              </span>
              <span
                style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: '#111827',
                }}
              >
                LKR{formatLKR(estimatedTotal)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleProceedToCheckout}
              style={{
                width: '100%',
                backgroundColor: '#111827',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '4px',
                padding: '14px 18px',
                fontSize: '12.5px',
                fontWeight: '700',
                letterSpacing: '0.8px',
                cursor: 'pointer',
              }}
            >
              PROCEED TO CHECKOUT
            </button>
          </div>
        </div>
      )}
    </div>
  );
}