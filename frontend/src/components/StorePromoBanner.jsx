// components/StorePromoBanner.jsx
import React, { useState, useEffect } from 'react';
import { readStoredCoupons } from './AdminCouponsDelivery';

const isCouponValidNow = (coupon) => {
  if (!coupon || !coupon.isActive || !coupon.showOnBanner) return false;
  if (coupon.expiryDate) {
    const endOfDay = new Date(`${coupon.expiryDate}T23:59:59.999`);
    if (Number.isNaN(endOfDay.getTime()) || new Date() > endOfDay) {
      return false;
    }
  }
  return true;
};

export default function StorePromoBanner() {
  const [bannerCoupons, setBannerCoupons] = useState(() =>
    readStoredCoupons().filter(isCouponValidNow)
  );

  useEffect(() => {
    const syncCoupons = () => {
      setBannerCoupons(readStoredCoupons().filter(isCouponValidNow));
    };
    window.addEventListener('storeCouponsUpdated', syncCoupons);
    window.addEventListener('storage', syncCoupons);
    return () => {
      window.removeEventListener('storeCouponsUpdated', syncCoupons);
      window.removeEventListener('storage', syncCoupons);
    };
  }, []);

  if (bannerCoupons.length === 0) return null;

  return (
    <div
      style={{
        width: '100%',
        margin: 0,
        background: 'linear-gradient(90deg, #B45309 0%, #C2410C 50%, #B45309 100%)',
        color: '#FFFBEB',
        padding: '10px 20px',
        fontFamily: 'sans-serif',
        boxSizing: 'border-box',
        borderTop: '1px solid rgba(255, 255, 255, 0.14)',
        borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
        boxShadow: '0 2px 6px rgba(180, 83, 9, 0.18)',
      }}
    >
      <div
        style={{
          maxWidth: '1240px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          textAlign: 'center',
        }}
      >
        <span
          style={{
            fontSize: '13px',
            fontWeight: '700',
            color: '#FFFBEB',
            letterSpacing: '0.2px',
          }}
        >
          Special Offer:
        </span>

        {bannerCoupons.map((c) => {
          const discountText =
            c.discountType === 'percentage'
              ? `${c.discountValue}% OFF`
              : `LKR ${c.discountValue} OFF`;
          const minText =
            Number(c.minOrderAmount) > 0
              ? ` on orders over LKR ${c.minOrderAmount}`
              : '';

          return (
            <div
              key={c.id}
              style={{
                fontSize: '13px',
                lineHeight: '1.4',
                display: 'inline-flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <span>
                Use code{' '}
                <strong
                  style={{
                    backgroundColor: '#111827',
                    color: '#FDE68A',
                    padding: '2px 8px',
                    borderRadius: '3px',
                    letterSpacing: '0.5px',
                    fontWeight: '800',
                  }}
                >
                  {c.code}
                </strong>{' '}
                for <strong>{discountText}</strong>
                {minText}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}