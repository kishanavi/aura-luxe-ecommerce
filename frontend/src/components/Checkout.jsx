import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import API from '../services/api';
import { readStoredDelivery } from './AdminCouponsDelivery';

const FALLBACK_IMG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='110' viewBox='0 0 90 110'%3E%3Crect width='90' height='110' fill='%23F3F4F6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239CA3AF' font-family='sans-serif' font-size='11'%3ENo Image%3C/text%3E%3C/svg%3E";

const CHECKOUT_DRAFT_KEY = 'payhere_checkout_draft';

const DEFAULT_CONTACT = {
  email: '',
  marketingOptIn: true,
  createAccount: false,
};

const DEFAULT_SHIPPING = {
  label: 'Home',
  country: 'Sri Lanka',
  firstName: '',
  lastName: '',
  address: '',
  apartment: '',
  city: '',
  postalCode: '',
  phone: '',
  sameAsBilling: true,
};

function readCheckoutDraft() {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      contact: { ...DEFAULT_CONTACT, ...(parsed.contact || {}) },
      shippingForm: {
        ...DEFAULT_SHIPPING,
        ...(parsed.shippingForm || {}),
        country: 'Sri Lanka',
      },
    };
  } catch {
    return null;
  }
}

const PAYMENT_METHODS = [
  {
    id: 'cod',
    label: 'Cash on delivery',
    description: 'Pay with cash upon delivery.',
  },
  {
    id: 'card',
    label: 'Visa, Mastercard Credit/Debit Cards',
    description: 'Pay securely using your Visa or Mastercard via PayHere.',
  },
];

function FloatingField({
  label,
  type = 'text',
  value,
  onChange,
  readOnly = false,
  maxLength,
  style = {},
}) {
  const [focused, setFocused] = useState(false);
  const hasValue =
    value !== undefined && value !== null && String(value).length > 0;
  const isFloated = focused || hasValue || readOnly;

  return (
    <div style={{ position: 'relative', width: '100%', ...style }}>
      <label
        style={{
          position: 'absolute',
          left: '12px',
          top: isFloated ? '-8px' : '13px',
          padding: isFloated ? '0 5px' : '0',
          fontSize: isFloated ? '11.5px' : '14px',
          fontWeight: isFloated ? '600' : '400',
          color: focused ? '#111827' : '#6B7280',
          backgroundColor: readOnly ? '#F9FAFB' : '#FFFFFF',
          transition: 'all 0.16s ease',
          pointerEvents: 'none',
          lineHeight: 1.2,
          zIndex: 1,
        }}
      >
        {label}
      </label>
      <input
        type={type}
        value={value ?? ''}
        readOnly={readOnly}
        maxLength={maxLength}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={onChange}
        style={{
          width: '100%',
          padding: '13px 14px',
          border: focused ? '1.5px solid #111827' : '1px solid #D1D5DB',
          borderRadius: '4px',
          fontSize: '14px',
          boxSizing: 'border-box',
          outline: 'none',
          backgroundColor: readOnly ? '#F9FAFB' : '#FFFFFF',
          color: '#111827',
          cursor: readOnly ? 'default' : 'text',
        }}
      />
    </div>
  );
}

export default function Checkout({
  cartItems = [],
  allProducts = [],
  onClearCart,
  isAuthenticated = false,
  onRequireAuth,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state || {};
  const initialDraft = useMemo(() => readCheckoutDraft(), []);
  const hadDraftOnMountRef = useRef(Boolean(initialDraft));

  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const isMobile = windowWidth <= 768;

  const [userData, setUserData] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');

  const [contact, setContact] = useState(
    () => initialDraft?.contact || DEFAULT_CONTACT
  );

  const [shippingForm, setShippingForm] = useState(
    () => initialDraft?.shippingForm || DEFAULT_SHIPPING
  );

  const [showNewAddressBox, setShowNewAddressBox] = useState(false);
  const [saveNewToProfile, setSaveNewToProfile] = useState(true);
  const [newAddressForm, setNewAddressForm] = useState({
    label: 'Home',
    country: 'Sri Lanka',
    firstName: '',
    lastName: '',
    street: '',
    apartment: '',
    city: '',
    postalCode: '',
    phone: '',
    isDefault: false,
  });

  const [deliverySettings, setDeliverySettings] = useState(() =>
    readStoredDelivery()
  );
  const [selectedShippingOption, setSelectedShippingOption] = useState('flat');

  const appliedCoupon = navState.coupon || null;

  const [selectedPayment, setSelectedPayment] = useState('cod');
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('payhere') === 'cancelled') {
      setStatusBanner({
        type: 'error',
        text: 'Payment was cancelled on PayHere. Your checkout details and cart items are still saved below.',
      });
    }
  }, [location.search]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({ contact, shippingForm })
      );
    } catch {
      // ignore storage errors
    }
  }, [contact, shippingForm]);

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
  }, []);

  const applyAddressToShippingForm = (addr) => {
    if (!addr) return;
    setShippingForm((prev) => ({
      ...prev,
      label: addr.label || 'Home',
      country: 'Sri Lanka',
      firstName: addr.firstName || userData?.firstName || '',
      lastName: addr.lastName || userData?.lastName || '',
      address: addr.street || addr.address || '',
      apartment: addr.apartment || '',
      city: addr.city || '',
      postalCode: addr.postalCode || '',
      phone: addr.phone || '',
    }));
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token && !isAuthenticated) {
      return;
    }

    const loadProfileAndAddresses = async () => {
      try {
        const res = await API.get('/auth/profile', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = res.data || {};
        const u = data.user || data.profile || data;
        setUserData(u);

        if (u?.email) {
          setContact((prev) => ({ ...prev, email: prev.email || u.email }));
        }

        const list = Array.isArray(u?.addresses) ? u.addresses : [];
        setSavedAddresses(list);

        if (hadDraftOnMountRef.current) {
          return;
        }

        if (list.length > 0) {
          const defaultAddr =
            list.find((a) => Boolean(a.isDefault)) || list[0];
          const addrKey = String(defaultAddr._id || defaultAddr.id || 0);
          setSelectedAddressId(addrKey);
          applyAddressToShippingForm(defaultAddr);
        } else if (u?.firstName || u?.lastName) {
          setShippingForm((prev) => ({
            ...prev,
            country: 'Sri Lanka',
            firstName: prev.firstName || u.firstName || '',
            lastName: prev.lastName || u.lastName || '',
          }));
        }
      } catch (err) {
        console.warn('Could not load user addresses for checkout:', err);
      }
    };

    loadProfileAndAddresses();
  }, [isAuthenticated]);

  const handleSelectSavedAddress = (idValue) => {
    setSelectedAddressId(idValue);
    setStatusBanner({ type: '', text: '' });
    if (!idValue) return;
    const found = savedAddresses.find(
      (a, idx) => String(a._id || a.id || idx) === String(idValue)
    );
    if (found) {
      applyAddressToShippingForm(found);
    }
  };

  const handleAddToShippingAddress = async (e) => {
    e.preventDefault();
    setStatusBanner({ type: '', text: '' });

    if (
      !newAddressForm.firstName.trim() ||
      !newAddressForm.street.trim() ||
      !newAddressForm.city.trim() ||
      !newAddressForm.phone.trim()
    ) {
      setStatusBanner({
        type: 'error',
        text: 'Please fill First name, Address, City, and Phone to add shipping address.',
      });
      return;
    }

    const token = localStorage.getItem('token');
    let savedRecord = {
      _id: `local_${Date.now()}`,
      ...newAddressForm,
      country: 'Sri Lanka',
    };

    if (saveNewToProfile && token) {
      try {
        const res = await API.post(
          '/auth/address',
          { ...newAddressForm, country: 'Sri Lanka' },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const updatedUser =
          res.data?.user || res.data?.profile || res.data || null;
        if (Array.isArray(updatedUser?.addresses)) {
          setSavedAddresses(updatedUser.addresses);
          const newest =
            updatedUser.addresses[updatedUser.addresses.length - 1] ||
            savedRecord;
          savedRecord = newest;
        } else {
          setSavedAddresses((prev) => [savedRecord, ...prev]);
        }
      } catch (err) {
        console.warn('Saving address to profile failed, using locally:', err);
        setSavedAddresses((prev) => [savedRecord, ...prev]);
      }
    } else {
      setSavedAddresses((prev) => [savedRecord, ...prev]);
    }

    const nextId = String(savedRecord._id || savedRecord.id);
    setSelectedAddressId(nextId);
    applyAddressToShippingForm(savedRecord);
    setShowNewAddressBox(false);
    setNewAddressForm({
      label: 'Home',
      country: 'Sri Lanka',
      firstName: '',
      lastName: '',
      street: '',
      apartment: '',
      city: '',
      postalCode: '',
      phone: '',
      isDefault: false,
    });
    setStatusBanner({
      type: 'success',
      text: 'Shipping address added and auto-filled.',
    });
  };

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

  const subtotal = useMemo(() => {
    return (cartItems || []).reduce((sum, item) => {
      const unitPrice = Number(
        item.isOnSale && item.salePrice ? item.salePrice : item.price || 0
      );
      const qty = Number(item.quantity) || 1;
      return sum + unitPrice * qty;
    }, 0);
  }, [cartItems]);

  const threshold = Number(deliverySettings?.freeShippingThreshold ?? 2000);
  const flatRateAmount = Number(deliverySettings?.flatRate ?? 450);

  const computedShippingFee = useMemo(() => {
    if (typeof navState.shippingFee === 'number' && !appliedCoupon) {
      return navState.shippingFee;
    }
    if (subtotal === 0) return 0;
    if (threshold > 0 && subtotal >= threshold) return 0;
    return flatRateAmount;
  }, [subtotal, threshold, flatRateAmount, navState.shippingFee, appliedCoupon]);

  const discountAmount = appliedCoupon ? Number(appliedCoupon.amount || 0) : 0;
  const activeCouponCode = appliedCoupon?.code || '';
  const finalTotal = Math.max(0, subtotal - discountAmount + computedShippingFee);

  const buildOrderPayload = (paymentStatusValue, paymentMeta = {}) => {
    const resolvedEmail = (contact.email || userData?.email || '').trim();
    const combinedStreet = [shippingForm.address, shippingForm.apartment]
      .filter(Boolean)
      .join(', ');

    return {
      email: resolvedEmail,
      contactEmail: resolvedEmail,
      shippingAddress: {
        firstName: shippingForm.firstName.trim(),
        lastName: shippingForm.lastName.trim(),
        email: resolvedEmail,
        phone: shippingForm.phone.trim(),
        street: combinedStreet || shippingForm.address.trim(),
        address: shippingForm.address.trim(),
        apartment: shippingForm.apartment.trim(),
        city: shippingForm.city.trim(),
        postalCode: shippingForm.postalCode.trim(),
        country: 'Sri Lanka',
      },
      shippingMethod: selectedShippingOption,
      paymentMethod: selectedPayment === 'card' ? 'CARD' : 'COD',
      paymentStatus: paymentStatusValue,
      ...paymentMeta,
      items: cartItems.map((item) => ({
        productId: item.productId || item._id,
        name: item.name,
        quantity: Number(item.quantity) || 1,
        size: item.size || item.selectedSize || 'M',
        color: item.colorName || item.selectedColor || 'Default',
        image: resolveItemImage(item),
        price: Number(
          item.isOnSale && item.salePrice ? item.salePrice : item.price || 0
        ),
      })),
      subtotal,
      discount: discountAmount,
      couponCode: appliedCoupon?.code || null,
      shippingFee: computedShippingFee,
      total: finalTotal,
    };
  };

  const redirectToPayHereCheckout = async (createdOrder, orderPayload) => {
    const payhereOrderId =
      createdOrder?.orderNumber || createdOrder?.orderId || createdOrder?._id;

    if (!payhereOrderId) {
      throw new Error('Order ID missing after creating order');
    }

    const itemsSummary = (orderPayload.items || [])
      .map((i) => `${i.name} (${i.quantity})`)
      .join(', ');

    const res = await API.post('/payhere/init', {
      orderId: payhereOrderId,
      amount: orderPayload.total,
      currency: 'LKR',
      items: itemsSummary || 'Fashion Store Order',
      firstName: orderPayload.shippingAddress?.firstName || '',
      lastName: orderPayload.shippingAddress?.lastName || '',
      email: orderPayload.email || '',
      phone: orderPayload.shippingAddress?.phone || '',
      address: orderPayload.shippingAddress?.address || '',
      city: orderPayload.shippingAddress?.city || '',
      country: 'Sri Lanka',
    });

    const { checkoutUrl, payload } = res.data || {};
    if (!checkoutUrl || !payload) {
      throw new Error('Failed to get PayHere checkout details');
    }

    try {
      sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({ contact, shippingForm })
      );
      const pendingOrderObj = {
        ...orderPayload,
        ...createdOrder,
        orderId: payhereOrderId,
      };
      sessionStorage.setItem(
        'last_completed_order',
        JSON.stringify(pendingOrderObj)
      );
    } catch {
      // ignore storage errors
    }

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = checkoutUrl;

    Object.entries(payload).forEach(([key, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = value ?? '';
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setStatusBanner({ type: '', text: '' });

    if (!cartItems || cartItems.length === 0) {
      setStatusBanner({ type: 'error', text: 'Your cart is empty.' });
      return;
    }

    const customerEmail = (contact.email || userData?.email || '').trim();
    if (!customerEmail) {
      setStatusBanner({
        type: 'error',
        text: 'Please enter an email address to receive your order confirmation.',
      });
      return;
    }

    if (
      !shippingForm.firstName.trim() ||
      !shippingForm.address.trim() ||
      !shippingForm.city.trim() ||
      !shippingForm.phone.trim()
    ) {
      setStatusBanner({
        type: 'error',
        text: 'Please complete First name, Address, City, and Phone.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const isCard = selectedPayment === 'card';
      const orderPayload = buildOrderPayload('Pending');

      const res = await API.post('/orders', orderPayload, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      const createdOrder = res.data?.order || {};

      if (isCard) {
        await redirectToPayHereCheckout(createdOrder, orderPayload);
        return;
      }

      const finalOrderObj = {
        ...orderPayload,
        ...createdOrder,
        orderId: createdOrder.orderNumber || createdOrder._id,
        emailSent: Boolean(res.data?.emailSent ?? createdOrder.emailSent),
      };

      try {
        sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
        sessionStorage.setItem(
          'last_completed_order',
          JSON.stringify(finalOrderObj)
        );
      } catch {
        // ignore storage errors
      }

      if (typeof onClearCart === 'function') {
        onClearCart();
      }

      navigate('/order-complete', { state: { order: finalOrderObj } });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text:
          err.response?.data?.message ||
          err.message ||
          'Failed to place order. Please check your connection and try again.',
      });
      setSubmitting(false);
    }
  };

  const selectStyle = {
    width: '100%',
    padding: '13px 14px',
    border: '1px solid #D1D5DB',
    borderRadius: '4px',
    fontSize: '14px',
    boxSizing: 'border-box',
    outline: 'none',
    backgroundColor: '#FFFFFF',
    color: '#111827',
  };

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
      <style>{`@keyframes checkoutSpinnerRotate { to { transform: rotate(360deg); } }`}</style>

      <h1
        style={{
          margin: '0 0 24px',
          fontSize: isMobile ? '28px' : '36px',
          fontWeight: '700',
          color: '#111827',
        }}
      >
        Checkout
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
          onClick={() => {
            if (!submitting) navigate('/cart');
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            opacity: submitting ? 0.45 : 0.75,
            cursor: submitting ? 'not-allowed' : 'pointer',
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
          }}
        >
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
            2
          </span>
          <span
            style={{
              fontSize: isMobile ? '15px' : '20px',
              fontWeight: '700',
              color: '#111827',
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

      {statusBanner.text && (
        <div
          style={{
            padding: '12px 16px',
            marginBottom: '20px',
            borderRadius: '4px',
            fontSize: '14px',
            backgroundColor:
              statusBanner.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: statusBanner.type === 'success' ? '#047857' : '#B91C1C',
            border: `1px solid ${
              statusBanner.type === 'success' ? '#A7F3D0' : '#FECACA'
            }`,
          }}
        >
          {statusBanner.text}
        </div>
      )}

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
            No items in cart to checkout.
          </p>
          <button
            type="button"
            onClick={() => navigate('/cart')}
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
            GO TO CART
          </button>
        </div>
      ) : (
        <form onSubmit={handlePlaceOrder} noValidate>
          <fieldset
            disabled={submitting}
            style={{
              border: 'none',
              margin: 0,
              padding: 0,
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : '1.45fr 1fr',
              gap: isMobile ? '28px' : '44px',
              alignItems: 'start',
            }}
          >
            {/* LEFT COLUMN */}
            <div>
              {/* Contact Information */}
              <section style={{ marginBottom: '32px' }}>
                <h2
                  style={{
                    margin: '0 0 16px',
                    fontSize: '20px',
                    fontWeight: '700',
                  }}
                >
                  Contact information
                </h2>

                <FloatingField
                  label="Email address"
                  type="email"
                  value={contact.email}
                  onChange={(e) =>
                    setContact((prev) => ({ ...prev, email: e.target.value }))
                  }
                  style={{ marginBottom: '12px' }}
                />

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '13.5px',
                    color: '#374151',
                    marginBottom: '8px',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={contact.marketingOptIn}
                    onChange={(e) =>
                      setContact((prev) => ({
                        ...prev,
                        marketingOptIn: e.target.checked,
                      }))
                    }
                  />
                  <span>
                    Email me cart reminders, new arrivals and offers. I can
                    unsubscribe at any time. (optional)
                  </span>
                </label>

                {!userData && (
                  <div
                    style={{
                      fontSize: '13px',
                      color: '#4B5563',
                      marginBottom: '10px',
                    }}
                  >
                    You are currently checking out as a guest.{' '}
                    {typeof onRequireAuth === 'function' && (
                      <button
                        type="button"
                        onClick={onRequireAuth}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: '#111827',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                          fontSize: '13px',
                        }}
                      >
                        Sign in
                      </button>
                    )}
                  </div>
                )}

                {!userData && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      fontSize: '13.5px',
                      color: '#374151',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={contact.createAccount}
                      onChange={(e) =>
                        setContact((prev) => ({
                          ...prev,
                          createAccount: e.target.checked,
                        }))
                      }
                    />
                    <span>Create an account</span>
                  </label>
                )}
              </section>

              {/* Shipping Address */}
              <section style={{ marginBottom: '32px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    marginBottom: '16px',
                  }}
                >
                  <h2
                    style={{
                      margin: 0,
                      fontSize: '20px',
                      fontWeight: '700',
                    }}
                  >
                    Shipping address
                  </h2>

                  <button
                    type="button"
                    onClick={() => setShowNewAddressBox((prev) => !prev)}
                    style={{
                      background: '#F9FAFB',
                      border: '1px solid #D1D5DB',
                      borderRadius: '4px',
                      padding: '7px 12px',
                      fontSize: '12.5px',
                      fontWeight: '600',
                      color: '#111827',
                      cursor: 'pointer',
                    }}
                  >
                    {showNewAddressBox
                      ? 'Close New Address'
                      : '+ Add New Address'}
                  </button>
                </div>

                {/* Saved Addresses Dropdown / Selector */}
                {savedAddresses.length > 0 && (
                  <div style={{ marginBottom: '16px' }}>
                    <label
                      htmlFor="saved-address-select"
                      style={{
                        display: 'block',
                        fontSize: '12.5px',
                        fontWeight: '600',
                        color: '#374151',
                        marginBottom: '6px',
                      }}
                    >
                      Saved Addresses ({savedAddresses.length})
                    </label>
                    <select
                      id="saved-address-select"
                      value={selectedAddressId}
                      onChange={(e) => handleSelectSavedAddress(e.target.value)}
                      style={selectStyle}
                    >
                      <option value="">-- Choose a saved address --</option>
                      {savedAddresses.map((addr, idx) => {
                        const idVal = String(addr._id || addr.id || idx);
                        const summaryLabel = `${addr.label || 'Address'} — ${
                          addr.firstName || ''
                        } ${addr.lastName || ''}, ${
                          addr.street || addr.address || ''
                        }, ${addr.city || ''}${addr.isDefault ? ' (Default)' : ''}`;
                        return (
                          <option key={idVal} value={idVal}>
                            {summaryLabel}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                {/* New Address Box */}
                {showNewAddressBox && (
                  <div
                    style={{
                      border: '1px solid #D1D5DB',
                      borderRadius: '6px',
                      padding: '18px 16px',
                      marginBottom: '18px',
                      backgroundColor: '#FAFAFA',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '14px',
                        fontWeight: '700',
                        marginBottom: '14px',
                      }}
                    >
                      New Shipping Address
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                        gap: '14px',
                        marginBottom: '14px',
                      }}
                    >
                      <FloatingField
                        label="Label (e.g. Home, Office)"
                        value={newAddressForm.label}
                        onChange={(e) =>
                          setNewAddressForm((p) => ({
                            ...p,
                            label: e.target.value,
                          }))
                        }
                      />
                      <FloatingField
                        label="Phone *"
                        value={newAddressForm.phone}
                        onChange={(e) =>
                          setNewAddressForm((p) => ({
                            ...p,
                            phone: e.target.value,
                          }))
                        }
                      />
                      <FloatingField
                        label="First name *"
                        value={newAddressForm.firstName}
                        onChange={(e) =>
                          setNewAddressForm((p) => ({
                            ...p,
                            firstName: e.target.value,
                          }))
                        }
                      />
                      <FloatingField
                        label="Last name"
                        value={newAddressForm.lastName}
                        onChange={(e) =>
                          setNewAddressForm((p) => ({
                            ...p,
                            lastName: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <FloatingField
                      label="Street address *"
                      value={newAddressForm.street}
                      onChange={(e) =>
                        setNewAddressForm((p) => ({
                          ...p,
                          street: e.target.value,
                        }))
                      }
                      style={{ marginBottom: '14px' }}
                    />

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                        gap: '14px',
                        marginBottom: '14px',
                      }}
                    >
                      <FloatingField
                        label="City *"
                        value={newAddressForm.city}
                        onChange={(e) =>
                          setNewAddressForm((p) => ({
                            ...p,
                            city: e.target.value,
                          }))
                        }
                      />
                      <FloatingField
                        label="Postal code"
                        value={newAddressForm.postalCode}
                        onChange={(e) =>
                          setNewAddressForm((p) => ({
                            ...p,
                            postalCode: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '13px',
                        marginBottom: '14px',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={saveNewToProfile}
                        onChange={(e) => setSaveNewToProfile(e.target.checked)}
                      />
                      <span>Save this address to my account profile</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleAddToShippingAddress}
                      style={{
                        backgroundColor: '#111827',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '10px 16px',
                        fontSize: '12.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                      }}
                    >
                      Add to Shipping Address
                    </button>
                  </div>
                )}

                {/* Active Shipping Form Fields (Country fixed to Sri Lanka) */}
                <FloatingField
                  label="Country/Region"
                  value="Sri Lanka"
                  readOnly={true}
                  style={{ marginBottom: '14px' }}
                />

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                    gap: '14px',
                    marginBottom: '14px',
                  }}
                >
                  <FloatingField
                    label="First name"
                    value={shippingForm.firstName}
                    onChange={(e) =>
                      setShippingForm((p) => ({
                        ...p,
                        firstName: e.target.value,
                      }))
                    }
                  />
                  <FloatingField
                    label="Last name"
                    value={shippingForm.lastName}
                    onChange={(e) =>
                      setShippingForm((p) => ({
                        ...p,
                        lastName: e.target.value,
                      }))
                    }
                  />
                </div>

                <FloatingField
                  label="Address"
                  value={shippingForm.address}
                  onChange={(e) =>
                    setShippingForm((p) => ({ ...p, address: e.target.value }))
                  }
                  style={{ marginBottom: '14px' }}
                />

                <FloatingField
                  label="+ Add apartment, suite, etc."
                  value={shippingForm.apartment}
                  onChange={(e) =>
                    setShippingForm((p) => ({
                      ...p,
                      apartment: e.target.value,
                    }))
                  }
                  style={{ marginBottom: '14px' }}
                />

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                    gap: '14px',
                    marginBottom: '14px',
                  }}
                >
                  <FloatingField
                    label="City"
                    value={shippingForm.city}
                    onChange={(e) =>
                      setShippingForm((p) => ({ ...p, city: e.target.value }))
                    }
                  />
                  <FloatingField
                    label="Postal code"
                    value={shippingForm.postalCode}
                    onChange={(e) =>
                      setShippingForm((p) => ({
                        ...p,
                        postalCode: e.target.value,
                      }))
                    }
                  />
                </div>

                <FloatingField
                  label="Phone"
                  value={shippingForm.phone}
                  onChange={(e) =>
                    setShippingForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  style={{ marginBottom: '14px' }}
                />

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '13.5px',
                    color: '#374151',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={shippingForm.sameAsBilling}
                    onChange={(e) =>
                      setShippingForm((p) => ({
                        ...p,
                        sameAsBilling: e.target.checked,
                      }))
                    }
                  />
                  <span>Use same address for billing</span>
                </label>
              </section>

              {/* Shipping Options */}
              <section style={{ marginBottom: '32px' }}>
                <h2
                  style={{
                    margin: '0 0 14px',
                    fontSize: '20px',
                    fontWeight: '700',
                  }}
                >
                  Shipping options
                </h2>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '15px 16px',
                    border: '1.5px solid #111827',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <input
                      type="radio"
                      name="shippingOption"
                      checked={selectedShippingOption === 'flat'}
                      onChange={() => setSelectedShippingOption('flat')}
                    />
                    <span style={{ fontSize: '14px', fontWeight: '500' }}>
                      Flat rate
                    </span>
                  </span>
                  <span style={{ fontSize: '14px', fontWeight: '600' }}>
                    {computedShippingFee === 0
                      ? 'Free'
                      : `LKR${formatLKR(computedShippingFee)}`}
                  </span>
                </label>
              </section>

              {/* Payment Options (COD & Visa/MasterCard) */}
              <section style={{ marginBottom: '24px' }}>
                <h2
                  style={{
                    margin: '0 0 14px',
                    fontSize: '20px',
                    fontWeight: '700',
                  }}
                >
                  Payment options
                </h2>

                <div
                  style={{
                    border: '1px solid #D1D5DB',
                    borderRadius: '6px',
                    overflow: 'hidden',
                  }}
                >
                  {PAYMENT_METHODS.map((method, idx) => {
                    const isSelected = selectedPayment === method.id;
                    return (
                      <div
                        key={method.id}
                        onClick={() => setSelectedPayment(method.id)}
                        style={{
                          padding: '15px 16px',
                          borderTop: idx === 0 ? 'none' : '1px solid #E5E7EB',
                          border: isSelected
                            ? '1.5px solid #111827'
                            : undefined,
                          backgroundColor: '#FFFFFF',
                          cursor: 'pointer',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                          }}
                        >
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              cursor: 'pointer',
                              flex: 1,
                            }}
                          >
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={isSelected}
                              onChange={() => setSelectedPayment(method.id)}
                            />
                            <span
                              style={{
                                fontSize: '14px',
                                fontWeight: isSelected ? '600' : '400',
                              }}
                            >
                              {method.label}
                            </span>
                          </label>
                        </div>

                        {method.description && isSelected && (
                          <div
                            style={{
                              marginTop: '8px',
                              paddingLeft: '26px',
                              fontSize: '13px',
                              color: '#4B5563',
                            }}
                          >
                            {method.description}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  width: '100%',
                  backgroundColor: submitting ? '#374151' : '#111827',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '15px 20px',
                  fontSize: '13px',
                  fontWeight: '700',
                  letterSpacing: '0.8px',
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  opacity: submitting ? 0.9 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                }}
              >
                {submitting && (
                  <span
                    aria-hidden="true"
                    style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid rgba(255, 255, 255, 0.35)',
                      borderTopColor: '#FFFFFF',
                      borderRadius: '50%',
                      display: 'inline-block',
                      animation: 'checkoutSpinnerRotate 0.75s linear infinite',
                      flexShrink: 0,
                    }}
                  />
                )}
                <span>
                  {submitting
                    ? selectedPayment === 'card'
                      ? 'REDIRECTING TO PAYHERE...'
                      : 'PLACING ORDER...'
                    : selectedPayment === 'card'
                    ? 'PROCEED TO CARD PAYMENT'
                    : 'PLACE ORDER'}
                </span>
              </button>

              {submitting && (
                <div
                  role="status"
                  aria-live="polite"
                  style={{
                    marginTop: '12px',
                    padding: '11px 14px',
                    borderRadius: '6px',
                    backgroundColor: '#F3F4F6',
                    border: '1px solid #E5E7EB',
                    color: '#374151',
                    fontSize: '13px',
                    textAlign: 'center',
                    lineHeight: 1.45,
                  }}
                >
                  {selectedPayment === 'card'
                    ? 'Preparing your secure PayHere payment session. Please do not refresh or close this page.'
                    : 'Confirming your order details... Please do not refresh or close this page.'}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: ORDER SUMMARY */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '6px',
                padding: isMobile ? '18px' : '24px',
              }}
            >
              <h2
                style={{
                  margin: '0 0 18px',
                  fontSize: '18px',
                  fontWeight: '700',
                }}
              >
                Order summary
              </h2>

              {cartItems.map((item, idx) => {
                const qty = Number(item.quantity) || 1;
                const unitPrice = Number(
                  item.isOnSale && item.salePrice
                    ? item.salePrice
                    : item.price || 0
                );
                const lineTotal = unitPrice * qty;
                const sizeLabel = item.size || item.selectedSize || 'M';
                const colorLabel =
                  item.colorName || item.selectedColor || 'Default';
                const imgSrc = resolveItemImage(item);

                return (
                  <div
                    key={`${item.productId || item._id || 'item'}_${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '14px',
                      paddingBottom: '18px',
                      marginBottom: '14px',
                      borderBottom: '1px solid #E5E7EB',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '14px', flex: 1 }}>
                      <div style={{ position: 'relative', flexShrink: 0 }}>
                        <img
                          src={imgSrc}
                          alt={item.name}
                          style={{
                            width: '64px',
                            height: '80px',
                            objectFit: 'cover',
                            borderRadius: '4px',
                            backgroundColor: '#FAF8F5',
                          }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            top: '-8px',
                            right: '-8px',
                            minWidth: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            backgroundColor: '#111827',
                            color: '#FFFFFF',
                            fontSize: '11px',
                            fontWeight: '700',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '0 5px',
                            boxSizing: 'border-box',
                          }}
                        >
                          {qty}
                        </span>
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: '14px',
                            fontWeight: '600',
                            marginBottom: '4px',
                          }}
                        >
                          {item.name}
                        </div>
                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: '600',
                            marginBottom: '4px',
                          }}
                        >
                          LKR{formatLKR(unitPrice)}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6B7280' }}>
                          Size: {sizeLabel} / Color: {colorLabel}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: '14px', fontWeight: '600' }}>
                      LKR{formatLKR(lineTotal)}
                    </div>
                  </div>
                );
              })}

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
                <span style={{ fontWeight: '600' }}>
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
                  <span>
                    Discount{activeCouponCode ? ` (${activeCouponCode})` : ''}
                  </span>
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
                <span style={{ fontWeight: '600' }}>
                  {computedShippingFee === 0
                    ? 'Free'
                    : `LKR${formatLKR(computedShippingFee)}`}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  paddingTop: '16px',
                }}
              >
                <span style={{ fontSize: '16px', fontWeight: '700' }}>
                  Total
                </span>
                <span style={{ fontSize: '22px', fontWeight: '700' }}>
                  LKR{formatLKR(finalTotal)}
                </span>
              </div>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
