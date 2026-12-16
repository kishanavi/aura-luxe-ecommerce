// components/AdminCouponsDelivery.jsx
import React, { useState, useEffect, useRef, useMemo } from 'react';

export const COUPONS_STORAGE_KEY = 'store_coupons_list';
export const DELIVERY_STORAGE_KEY = 'store_delivery_settings';
const API_BASE_URL =
  import.meta.env?.VITE_API_URL || 'http://localhost:5000';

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
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const [couponSearch, setCouponSearch] = useState('');
  const [couponStatusFilter, setCouponStatusFilter] = useState('ALL');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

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
    }, 4000);
  };

  const showTimedDeliveryMessage = (msg) => {
    setDeliveryMessage(msg);
    if (deliveryTimerRef.current) clearTimeout(deliveryTimerRef.current);
    deliveryTimerRef.current = setTimeout(() => {
      setDeliveryMessage('');
    }, 3000);
  };

  const notifySubscribersAboutCoupon = async (couponData) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/newsletter/send-coupon`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(couponData),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.sentCount > 0) {
        return ` & emailed ${data.sentCount} subscriber(s).`;
      }
      return '';
    } catch {
      return '';
    }
  };

  const handleAddCoupon = async (e) => {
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

    setIsSendingEmail(true);
    const emailSuffix = await notifySubscribersAboutCoupon(newCoupon);
    setIsSendingEmail(false);

    showTimedCouponMessage(
      `Coupon "${cleanCode}" saved successfully${emailSuffix}`
    );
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

  const filteredCoupons = useMemo(() => {
    const q = couponSearch.trim().toLowerCase();
    return coupons.filter((item) => {
      if (couponStatusFilter === 'ACTIVE' && !item.isActive) return false;
      if (couponStatusFilter === 'INACTIVE' && item.isActive) return false;
      if (couponStatusFilter === 'BANNER' && !item.showOnBanner) return false;

      if (!q) return true;
      return (
        String(item.code || '').toLowerCase().includes(q) ||
        String(item.discountType || '').toLowerCase().includes(q) ||
        String(item.expiryDate || '').toLowerCase().includes(q)
      );
    });
  }, [coupons, couponSearch, couponStatusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [couponSearch, couponStatusFilter, rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredCoupons.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedCoupons = useMemo(() => {
    const startIdx = (safePage - 1) * rowsPerPage;
    return filteredCoupons.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredCoupons, safePage, rowsPerPage]);

  const cardStyle = {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E5E7EB',
    borderRadius: '10px',
    padding: '24px',
    marginBottom: '24px',
    fontFamily: 'sans-serif',
    color: '#111827',
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '12.5px',
    fontWeight: '600',
    color: '#374151',
    marginBottom: '6px',
  };

  const inputStyle = {
    width: '100%',
    padding: '9px 12px',
    border: '1px solid #D1D5DB',
    borderRadius: '6px',
    fontSize: '13.5px',
    color: '#111827',
    backgroundColor: '#FFFFFF',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const pillInputStyle = {
    padding: '8px 14px',
    border: '1px solid #D1D5DB',
    borderRadius: '999px',
    fontSize: '13px',
    color: '#111827',
    backgroundColor: '#FFFFFF',
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <div>
      {/* 1. COUPON MANAGEMENT CARD */}
      <section style={cardStyle}>
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: '800', color: '#111827' }}>
            Coupon Management
          </h2>
          <p style={{ margin: 0, fontSize: '13.5px', color: '#6B7280' }}>
            Total Coupons ({coupons.length}) • Create discount promo codes, notify subscribers, and manage active status.
          </p>
        </div>

        {/* Create Coupon Form */}
        <form
          onSubmit={handleAddCoupon}
          style={{
            backgroundColor: '#F9FAFB',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            padding: '18px',
            marginBottom: '22px',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '14px',
              marginBottom: '14px',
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
            }}
          >
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                fontWeight: '600',
                color: '#1F2937',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={showOnBanner}
                onChange={(e) => setShowOnBanner(e.target.checked)}
                style={{ accentColor: '#243447' }}
              />
              <span>Show this coupon offer on Website / Home Banner</span>
            </label>

            <button
              type="submit"
              disabled={isSendingEmail}
              style={{
                backgroundColor: '#243447',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 18px',
                fontSize: '13px',
                fontWeight: '700',
                cursor: isSendingEmail ? 'not-allowed' : 'pointer',
                opacity: isSendingEmail ? 0.7 : 1,
              }}
            >
              {isSendingEmail ? 'Saving & Notifying...' : '+ Save Coupon'}
            </button>
          </div>

          {couponError && (
            <div style={{ color: '#DC2626', fontSize: '13px', marginTop: '12px', fontWeight: '600' }}>
              {couponError}
            </div>
          )}
          {couponMessage && (
            <div style={{ color: '#166534', fontSize: '13px', marginTop: '12px', fontWeight: '600' }}>
              {couponMessage}
            </div>
          )}
        </form>

        {/* Search & Filter Toolbar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: '1 1 320px' }}>
            <input
              type="text"
              value={couponSearch}
              onChange={(e) => setCouponSearch(e.target.value)}
              placeholder="🔍 Search coupon code or expiry date..."
              style={{
                ...pillInputStyle,
                minWidth: '210px',
                flex: '1 1 220px',
              }}
            />

            <select
              value={couponStatusFilter}
              onChange={(e) => setCouponStatusFilter(e.target.value)}
              style={{
                ...pillInputStyle,
                color: '#374151',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              <option value="ALL">Filter: All ({coupons.length})</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
              <option value="BANNER">On Banner</option>
            </select>
          </div>

          <div style={{ fontSize: '13px', color: '#4B5563', fontWeight: '600' }}>
            Showing {filteredCoupons.length} of {coupons.length} coupons
          </div>
        </div>

        {/* Saved Coupons Table */}
        {paginatedCoupons.length === 0 ? (
          <div
            style={{
              padding: '32px 16px',
              textAlign: 'center',
              color: '#6B7280',
              fontSize: '14px',
              border: '1px dashed #D1D5DB',
              borderRadius: '8px',
            }}
          >
            {coupons.length === 0
              ? 'No coupons added yet.'
              : 'No matching coupons found.'}
          </div>
        ) : (
          <>
            <div
              style={{
                overflowX: 'auto',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  backgroundColor: '#FFFFFF',
                  fontSize: '13px',
                }}
              >
                <thead>
                  <tr
                    style={{
                      backgroundColor: '#243447',
                      color: '#FFFFFF',
                      textAlign: 'left',
                      fontSize: '12.5px',
                    }}
                  >
                    <th style={{ padding: '12px 14px', fontWeight: '700' }}>Coupon Code</th>
                    <th style={{ padding: '12px 14px', fontWeight: '700' }}>Discount</th>
                    <th style={{ padding: '12px 14px', fontWeight: '700' }}>Min Order</th>
                    <th style={{ padding: '12px 14px', fontWeight: '700' }}>Expiry</th>
                    <th style={{ padding: '12px 14px', fontWeight: '700' }}>Status & Banner</th>
                    <th style={{ padding: '12px 14px', fontWeight: '700', textAlign: 'right' }}>
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedCoupons.map((item) => (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: '1px solid #E5E7EB',
                        backgroundColor: '#FFFFFF',
                        verticalAlign: 'middle',
                      }}
                    >
                      <td style={{ padding: '12px 14px', fontWeight: '700', color: '#111827', whiteSpace: 'nowrap' }}>
                        {item.code}
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: '600', color: '#111827', whiteSpace: 'nowrap' }}>
                        {item.discountType === 'percentage'
                          ? `${item.discountValue}%`
                          : `LKR ${item.discountValue}`}
                      </td>
                      <td style={{ padding: '12px 14px', color: '#374151', whiteSpace: 'nowrap' }}>
                        LKR {item.minOrderAmount || 0}
                      </td>
                      <td style={{ padding: '12px 14px', color: '#4B5563', whiteSpace: 'nowrap' }}>
                        {item.expiryDate || 'No Expiry'}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: '11.5px',
                              fontWeight: '700',
                              padding: '3px 9px',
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
                                fontSize: '11.5px',
                                fontWeight: '700',
                                padding: '3px 9px',
                                borderRadius: '999px',
                                backgroundColor: '#DBEAFE',
                                color: '#1E40AF',
                              }}
                            >
                              Banner
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleCouponActive(item.id)}
                            style={{
                              padding: '6px 11px',
                              fontSize: '12px',
                              fontWeight: '600',
                              borderRadius: '6px',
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
                              padding: '6px 11px',
                              fontSize: '12px',
                              fontWeight: '600',
                              borderRadius: '6px',
                              border: '1px solid #FCA5A5',
                              backgroundColor: '#FEE2E2',
                              color: '#991B1B',
                              cursor: 'pointer',
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Pagination Bar */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginTop: '14px',
                fontSize: '13px',
                color: '#4B5563',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>Rows per page</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => setRowsPerPage(Number(e.target.value))}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: '1px solid #D1D5DB',
                    backgroundColor: '#FFFFFF',
                    color: '#111827',
                    fontWeight: '600',
                  }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
                <span>of {filteredCoupons.length} rows</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #D1D5DB',
                    backgroundColor: '#FFFFFF',
                    color: '#111827',
                    cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
                    opacity: safePage <= 1 ? 0.5 : 1,
                  }}
                >
                  ‹
                </button>
                <span style={{ padding: '0 6px', fontWeight: '700', color: '#111827' }}>
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #D1D5DB',
                    backgroundColor: '#FFFFFF',
                    color: '#111827',
                    cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
                    opacity: safePage >= totalPages ? 0.5 : 1,
                  }}
                >
                  ›
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* 2. DELIVERY CHARGE & FREE SHIPPING LIMIT CARD */}
      <section style={cardStyle}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: '24px', fontWeight: '800', color: '#111827' }}>
            Delivery Charge & Free Shipping Settings
          </h2>
          <p style={{ margin: 0, fontSize: '13.5px', color: '#6B7280' }}>
            Active: <strong>Flat Rate LKR {deliverySettings.flatRate}</strong> • <strong>Free above LKR {deliverySettings.freeShippingThreshold}</strong>
          </p>
        </div>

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
                backgroundColor: '#243447',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 20px',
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
            <div style={{ color: '#166534', fontSize: '13px', marginTop: '12px', fontWeight: '600' }}>
              {deliveryMessage}
            </div>
          )}
        </form>
      </section>
    </div>
  );
}