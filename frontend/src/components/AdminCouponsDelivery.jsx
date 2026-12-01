// components/AdminCouponsDelivery.jsx
import React, { useState, useEffect, useRef } from 'react';

export const COUPONS_STORAGE_KEY = 'store_coupons_list';
export const DELIVERY_STORAGE_KEY = 'store_delivery_settings';

export const DEFAULT_DELIVERY_SETTINGS = {
  flatRate: 450,
  freeShippingThreshold: 6000,
};

export const readStoredCoupons = () => {
  try {
    const raw = localStorage.getItem(COUPONS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const readStoredDelivery = () => {
  try {
    const raw = localStorage.getItem(DELIVERY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      flatRate:
        parsed?.flatRate !== undefined && parsed?.flatRate !== ''
          ? Number(parsed.flatRate)
          : DEFAULT_DELIVERY_SETTINGS.flatRate,
      freeShippingThreshold:
        parsed?.freeShippingThreshold !== undefined &&
        parsed?.freeShippingThreshold !== ''
          ? Number(parsed.freeShippingThreshold)
          : DEFAULT_DELIVERY_SETTINGS.freeShippingThreshold,
    };
  } catch {
    return DEFAULT_DELIVERY_SETTINGS;
  }
};

export default function AdminCouponsDelivery() {
  const [coupons, setCoupons] = useState(() => readStoredCoupons());
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState('percentage'); // 'percentage' | 'fixed'
  const [discountValue, setDiscountValue] = useState('');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [expiryDate, setExpiryDate] = useState('');
  const [showOnBanner, setShowOnBanner] = useState(true);
  const [couponMessage, setCouponMessage] = useState('');
  const [couponError, setCouponError] = useState('');

  const [deliverySettings, setDeliverySettings] = useState(() =>
    readStoredDelivery()
  );
  const [flatRateInput, setFlatRateInput] = useState(() =>
    String(readStoredDelivery().flatRate)
  );
  const [freeThresholdInput, setFreeThresholdInput] = useState(() =>
    String(readStoredDelivery().freeShippingThreshold)
  );
  const [deliveryMessage, setDeliveryMessage] = useState('');
  const [deliveryError, setDeliveryError] = useState('');

  const couponTimerRef = useRef(null);
  const deliveryTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(coupons));
      window.dispatchEvent(new Event('storeCouponsUpdated'));
    } catch (err) {
      console.warn('Error saving coupons:', err);
    }
  }, [coupons]);

  useEffect(() => {
    return () => {
      if (couponTimerRef.current) clearTimeout(couponTimerRef.current);
      if (deliveryTimerRef.current) clearTimeout(deliveryTimerRef.current);
    };
  }, []);

  const showTimedCouponMessage = (msg) => {
    setCouponMessage(msg);
    if (couponTimerRef.current) clearTimeout(couponTimerRef.current);
    couponTimerRef.current = setTimeout(() => {
      setCouponMessage('');
    }, 3000);
  };

  const showTimedDeliveryMessage = (msg) => {
    setDeliveryMessage(msg);
    if (deliveryTimerRef.current) clearTimeout(deliveryTimerRef.current);
    deliveryTimerRef.current = setTimeout(() => {
      setDeliveryMessage('');
    }, 3000);
  };

  const handleAddCoupon = (e) => {
    e.preventDefault();
    setCouponMessage('');
    setCouponError('');

    const cleanCode = code.trim().toUpperCase();
    const numericValue = Number(discountValue);
    const numericMin = Number(minOrderAmount || 0);

    if (!cleanCode) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    if (!numericValue || numericValue <= 0) {
      setCouponError('Please enter a valid discount value.');
      return;
    }
    if (discountType === 'percentage' && numericValue > 100) {
      setCouponError('Percentage discount cannot exceed 100%.');
      return;
    }

    const newCoupon = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      code: cleanCode,
      discountType,
      discountValue: numericValue,
      minOrderAmount: numericMin > 0 ? numericMin : 0,
      expiryDate: expiryDate || '',
      showOnBanner: Boolean(showOnBanner),
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    setCoupons((prev) => {
      const withoutDuplicate = prev.filter(
        (c) => String(c.code).toUpperCase() !== cleanCode
      );
      return [newCoupon, ...withoutDuplicate];
    });

    setCode('');
    setDiscountValue('');
    setMinOrderAmount('0');
    setExpiryDate('');
    setShowOnBanner(true);
    showTimedCouponMessage(`Coupon "${cleanCode}" saved successfully.`);
  };

  const handleToggleCouponActive = (id) => {
    setCoupons((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c))
    );
    showTimedCouponMessage('Coupon status updated.');
  };

  const handleDeleteCoupon = (id) => {
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    showTimedCouponMessage('Coupon deleted.');
  };

  const handleSaveDeliverySettings = (e) => {
    e.preventDefault();
    setDeliveryMessage('');
    setDeliveryError('');

    const nextFlatRate = Number(flatRateInput);
    const nextThreshold = Number(freeThresholdInput);

    if (Number.isNaN(nextFlatRate) || nextFlatRate < 0) {
      setDeliveryError('Please enter a valid flat delivery charge.');
      return;
    }
    if (Number.isNaN(nextThreshold) || nextThreshold < 0) {
      setDeliveryError('Please enter a valid free shipping threshold.');
      return;
    }

    const updated = {
      flatRate: nextFlatRate,
      freeShippingThreshold: nextThreshold,
    };

    try {
      localStorage.setItem(DELIVERY_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event('storeDeliveryUpdated'));
      setDeliverySettings(updated);
      showTimedDeliveryMessage(
        `Saved: Flat Rate LKR ${nextFlatRate}, Free Delivery Above LKR ${nextThreshold}.`
      );
    } catch (err) {
      console.warn('Error saving delivery settings:', err);
      setDeliveryError('Failed to save delivery settings.');
    }
  };

  const cardStyle = {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E5E7EB',
    borderRadius: '10px',
    padding: '24px',
    marginBottom: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '13px',
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: '6px',
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #D1D5DB',
    borderRadius: '6px',
    fontSize: '14px',
    color: '#111827',
    backgroundColor: '#FFFFFF',
    boxSizing: 'border-box',
  };

  return (
    <div>
      {/* 1. COUPON MANAGEMENT FORM */}
      <section style={cardStyle}>
        <h2
          style={{
            margin: '0 0 6px',
            fontSize: '20px',
            fontWeight: '700',
            color: '#111827',
          }}
        >
          Coupon Management
        </h2>
        

        <form onSubmit={handleAddCoupon}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
              marginBottom: '16px',
            }}
          >
            <div>
              <label style={labelStyle}>Coupon Code *</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. SAVE500 or MINT20"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Discount Type *</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                style={inputStyle}
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (LKR)</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>
                Discount Value ({discountType === 'percentage' ? '%' : 'LKR'}) *
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === 'percentage' ? 'e.g. 20' : 'e.g. 500'}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Min Order Amount (LKR)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                placeholder="0"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Expiry Date (Optional)</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                style={inputStyle}
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '14px',
              paddingTop: '6px',
            }}
          >
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13.5px',
                fontWeight: '600',
                color: '#1F2937',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={showOnBanner}
                onChange={(e) => setShowOnBanner(e.target.checked)}
              />
              <span>Show this coupon offer on Website / Home Banner</span>
            </label>

            <button
              type="submit"
              style={{
                backgroundColor: '#1E1E1E',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '6px',
                padding: '11px 22px',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              Save Coupon
            </button>
          </div>

          {couponError && (
            <div style={{ color: '#DC2626', fontSize: '13px', marginTop: '12px', fontWeight: '600' }}>
              {couponError}
            </div>
          )}
          {couponMessage && (
            <div style={{ color: '#059669', fontSize: '13px', marginTop: '12px', fontWeight: '600' }}>
              {couponMessage}
            </div>
          )}
        </form>

        {/* Saved Coupons List */}
        <div style={{ marginTop: '24px', borderTop: '1px solid #E5E7EB', paddingTop: '18px' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: '700', color: '#111827' }}>
            Saved Coupons ({coupons.length})
          </h3>

          {coupons.length === 0 ? (
            <p style={{ margin: 0, fontSize: '13.5px', color: '#6B7280' }}>
              No coupons added yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {coupons.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    padding: '12px 14px',
                    border: '1px solid #E5E7EB',
                    borderRadius: '8px',
                    backgroundColor: '#F9FAFB',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: '#111827' }}>
                      {item.code}{' '}
                      <span
                        style={{
                          marginLeft: '8px',
                          fontSize: '11px',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: item.isActive ? '#DCFCE7' : '#FEE2E2',
                          color: item.isActive ? '#166534' : '#991B1B',
                        }}
                      >
                        {item.isActive ? 'Active' : 'Inactive'}
                      </span>
                      {item.showOnBanner && (
                        <span
                          style={{
                            marginLeft: '6px',
                            fontSize: '11px',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: '#DBEAFE',
                            color: '#1E40AF',
                          }}
                        >
                          Banner
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#4B5563', marginTop: '4px' }}>
                      Discount:{' '}
                      {item.discountType === 'percentage'
                        ? `${item.discountValue}%`
                        : `LKR ${item.discountValue}`}{' '}
                      | Min Order: LKR {item.minOrderAmount || 0}
                      {item.expiryDate ? ` | Expires: ${item.expiryDate}` : ' | No Expiry'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => handleToggleCouponActive(item.id)}
                      style={{
                        padding: '6px 12px',
                        fontSize: '12px',
                        fontWeight: '600',
                        borderRadius: '5px',
                        border: '1px solid #D1D5DB',
                        backgroundColor: '#FFFFFF',
                        color: '#111827',
                        cursor: 'pointer',
                      }}
                    >
                      {item.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(item.id)}
                      style={{
                        padding: '6px 12px',
                        fontSize: '12px',
                        fontWeight: '600',
                        borderRadius: '5px',
                        border: 'none',
                        backgroundColor: '#DC2626',
                        color: '#FFFFFF',
                        cursor: 'pointer',
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. DELIVERY CHARGE & FREE SHIPPING LIMIT FORM */}
      <section style={cardStyle}>
        <h2
          style={{
            margin: '0 0 6px',
            fontSize: '20px',
            fontWeight: '700',
            color: '#111827',
          }}
        >
          Delivery Charge & Free Shipping Settings
        </h2>
      

        <form onSubmit={handleSaveDeliverySettings}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px',
              marginBottom: '16px',
            }}
          >
            <div>
              <label style={labelStyle}>Flat Delivery Charge (LKR) *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={flatRateInput}
                onChange={(e) => setFlatRateInput(e.target.value)}
                placeholder="450"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Free Shipping Above Order Total (LKR) *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={freeThresholdInput}
                onChange={(e) => setFreeThresholdInput(e.target.value)}
                placeholder="6000"
                style={inputStyle}
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ fontSize: '13px', color: '#4B5563' }}>
              Current Active: <strong>Flat Rate LKR {deliverySettings.flatRate}</strong> |{' '}
              <strong>Free above LKR {deliverySettings.freeShippingThreshold}</strong>
            </div>

            <button
              type="submit"
              style={{
                backgroundColor: '#1E1E1E',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '6px',
                padding: '11px 22px',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              Save Delivery Settings
            </button>
          </div>

          {deliveryError && (
            <div style={{ color: '#DC2626', fontSize: '13px', marginTop: '12px', fontWeight: '600' }}>
              {deliveryError}
            </div>
          )}
          {deliveryMessage && (
            <div style={{ color: '#059669', fontSize: '13px', marginTop: '12px', fontWeight: '600' }}>
              {deliveryMessage}
            </div>
          )}
        </form>
      </section>
    </div>
  );
}