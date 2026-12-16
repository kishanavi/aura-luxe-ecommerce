import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import API from '../services/api';

const FALLBACK_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='150' viewBox='0 0 120 150'%3E%3Crect width='120' height='150' fill='%23F3F4F6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239CA3AF' font-family='sans-serif' font-size='12'%3ENo Image%3C/text%3E%3C/svg%3E";

const ORDER_STATUS_STYLES = {
  Placed: {
    bg: '#FEF3C7',
    color: '#92400E',
    border: '#FCD34D',
    dot: '#D97706',
  },
  Shipped: {
    bg: '#DBEAFE',
    color: '#1E40AF',
    border: '#93C5FD',
    dot: '#2563EB',
  },
  'Out for Delivery': {
    bg: '#EDE9FE',
    color: '#5B21B6',
    border: '#C4B5FD',
    dot: '#7C3AED',
  },
  Delivered: {
    bg: '#DCFCE7',
    color: '#166534',
    border: '#86EFAC',
    dot: '#16A34A',
  },
};

function readStoredWishlist() {
  try {
    const saved = localStorage.getItem('wishlistItems');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function OrderStatusBadge({ status }) {
  const style = ORDER_STATUS_STYLES[status] || ORDER_STATUS_STYLES.Placed;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '3px 10px',
        borderRadius: '999px',
        backgroundColor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        fontSize: '12px',
        fontWeight: '700',
        letterSpacing: '0.02em',
        lineHeight: 1.2,
        verticalAlign: 'middle',
      }}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          backgroundColor: style.dot,
          flexShrink: 0,
        }}
      />
      {status}
    </span>
  );
}

export default function Account({
  handleLogout,
  onOpenAuthModal,
  wishlistItems: propWishlistItems,
  onRemoveFromWishlist,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    return ['dashboard', 'orders', 'addresses', 'wishlist', 'details'].includes(tab)
      ? tab
      : 'details';
  });
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const [myOrders, setMyOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [myReviews, setMyReviews] = useState([]);
  const [activeReviewTarget, setActiveReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const [localWishlistItems, setLocalWishlistItems] = useState(() =>
    readStoredWishlist()
  );
  const [allProducts, setAllProducts] = useState([]);

  const wishlistItems = Array.isArray(propWishlistItems)
    ? propWishlistItems
    : localWishlistItems;

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tabFromQuery = params.get('tab');
    const validTabs = ['dashboard', 'orders', 'addresses', 'wishlist', 'details'];

    if (tabFromQuery && validTabs.includes(tabFromQuery)) {
      setActiveTab(tabFromQuery);
    }
  }, [location.search]);

  useEffect(() => {
    const syncWishlist = () => {
      setLocalWishlistItems(readStoredWishlist());
    };

    syncWishlist();
    window.addEventListener('storage', syncWishlist);
    window.addEventListener('wishlistUpdated', syncWishlist);
    return () => {
      window.removeEventListener('storage', syncWishlist);
      window.removeEventListener('wishlistUpdated', syncWishlist);
    };
  }, [activeTab, userData]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await API.get('/products/get');
        if (res.data) {
          setAllProducts(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.error('Error fetching products for wishlist in account:', err);
      }
    };
    fetchProducts();
  }, []);

  const messageTimeoutRef = useRef(null);
  const topRef = useRef(null);

  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: '',
    name: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    firstName: '',
    lastName: '',
    street: '',
    city: '',
    postalCode: '',
    phone: '',
    isDefault: false,
  });

  const token = localStorage.getItem('token');

  useEffect(() => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) {
      navigate('/?auth=open', { replace: true });
      return;
    }
    fetchUserProfile(currentToken);
  }, []);

  const fetchMyOrders = async () => {
    const authToken = localStorage.getItem('token');
    if (!authToken) return;

    try {
      setOrdersLoading(true);
      const res = await API.get('/orders/my-orders', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const list = Array.isArray(res.data?.orders) ? res.data.orders : [];
      setMyOrders(list);
    } catch (err) {
      console.error('Error fetching user orders:', err);
      setMyOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  const fetchMyReviews = async () => {
    const authToken = localStorage.getItem('token');
    if (!authToken) return;

    try {
      const res = await API.get('/reviews/my-reviews', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      setMyReviews(Array.isArray(res.data?.reviews) ? res.data.reviews : []);
    } catch (err) {
      console.error('Error fetching user reviews:', err);
    }
  };

  useEffect(() => {
    if (activeTab !== 'orders') return;
    fetchMyOrders();
    fetchMyReviews();
  }, [activeTab]);

  const fetchUserProfile = async (authToken) => {
    try {
      const res = await API.get('/auth/profile', {
        headers: { Authorization: `Bearer ${authToken || token}` },
      });
      const data = res.data;
      const u = data.user || data.profile || data;
      setUserData(u);
      setProfileForm({
        firstName: u.firstName || '',
        lastName: u.lastName || '',
        name: u.name || '',
        email: u.email || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (err) {
      console.error('Error fetching profile:', err);
      const status = err?.response?.status;
      if (status === 400 || status === 401) {
        localStorage.removeItem('token');
        if (onOpenAuthModal) onOpenAuthModal();
        navigate('/');
      }
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (type, text) => {
    if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
    setMessage({ type, text });

    messageTimeoutRef.current = setTimeout(() => {
      setMessage({ type: '', text: '' });
    }, 3000);
  };

  const findExistingReview = (orderId, productId) =>
    myReviews.find(
      (rev) =>
        String(rev.orderId) === String(orderId) &&
        String(rev.productId) === String(productId)
    );

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!activeReviewTarget) return;

    if (reviewRating < 1 || reviewRating > 5) {
      showNotification('error', 'Please select a star rating from 1 to 5.');
      return;
    }

    if (!reviewComment.trim()) {
      showNotification('error', 'Please enter a review comment.');
      return;
    }

    const authToken = localStorage.getItem('token');
    try {
      setReviewSubmitting(true);
      await API.post(
        '/reviews',
        {
          orderId: activeReviewTarget.orderId,
          productId: activeReviewTarget.productId,
          rating: reviewRating,
          comment: reviewComment.trim(),
        },
        {
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );

      showNotification('success', 'Thank you! Your review has been submitted.');
      setActiveReviewTarget(null);
      setReviewRating(0);
      setReviewComment('');
      fetchMyReviews();
    } catch (err) {
      showNotification(
        'error',
        err?.response?.data?.message || 'Failed to submit review.'
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleOpenFullWishlistPage = () => {
    window.history.replaceState(null, '', '/account?tab=wishlist');
    navigate('/wishlist');
  };

  const getWishlistItemKey = (item, idx = 0) =>
    item.wishlistKey ||
    `${item.productId || item._id || 'item'}_${item.selectedColor || 'none'}_${item.selectedSize || 'none'}_${idx}`;

  const resolveWishlistImage = (item) => {
    if (item.image && String(item.image).trim() !== '') {
      return item.image;
    }

    const matchedProd = allProducts.find(
      (p) => String(p._id || p.id) === String(item.productId || item._id)
    );

    if (matchedProd) {
      const colors = Array.isArray(matchedProd.colors) ? matchedProd.colors : [];
      const selectedColObj = item.selectedColor
        ? colors.find(
            (c) =>
              String(c.colorName || '').toLowerCase() ===
              String(item.selectedColor).toLowerCase()
          )
        : null;

      const targetCol = selectedColObj || colors[0];
      const colImg =
        targetCol?.images?.[0]?.url ||
        (typeof targetCol?.images?.[0] === 'string' ? targetCol.images[0] : '') ||
        targetCol?.image;

      if (colImg) return colImg;

      if (Array.isArray(matchedProd.images) && matchedProd.images.length > 0) {
        const firstProdImg = matchedProd.images[0];
        return typeof firstProdImg === 'string'
          ? firstProdImg
          : firstProdImg?.url || firstProdImg?.image || FALLBACK_PLACEHOLDER;
      }

      if (matchedProd.image) return matchedProd.image;
    }

    return FALLBACK_PLACEHOLDER;
  };

  const handleRemoveWishlistItem = (targetItem, targetIdx) => {
    if (typeof onRemoveFromWishlist === 'function') {
      onRemoveFromWishlist(targetItem);
      window.dispatchEvent(new Event('wishlistUpdated'));
      showNotification('success', 'Removed item from wishlist.');
      return;
    }

    const targetKey = getWishlistItemKey(targetItem, targetIdx);
    const updated = wishlistItems.filter(
      (item, idx) => getWishlistItemKey(item, idx) !== targetKey
    );
    setLocalWishlistItems(updated);
    try {
      const storageSafe = updated.map((item) => {
        const isBase64 =
          typeof item.image === 'string' && item.image.startsWith('data:image/');
        return { ...item, image: isBase64 ? '' : item.image };
      });
      localStorage.setItem('wishlistItems', JSON.stringify(storageSafe));
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      console.warn('Error updating wishlistItems in localStorage:', err);
    }
    showNotification('success', 'Removed item from wishlist.');
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    let errors = {};

    const currentFirstName = profileForm.firstName || userData?.firstName || '';
    const currentLastName = profileForm.lastName || userData?.lastName || '';
    const currentName = profileForm.name || userData?.name || '';
    const currentEmail = profileForm.email || userData?.email || '';

    if (!currentFirstName.trim()) errors.firstName = 'First name is required.';
    if (!currentLastName.trim()) errors.lastName = 'Last name is required.';
    if (!currentName.trim()) errors.name = 'Display name is required.';

    if (!currentEmail.trim()) {
      errors.email = 'Email address is required.';
    } else if (!currentEmail.includes('@') || !currentEmail.includes('.')) {
      errors.email = 'Please enter a valid email address.';
    }

    if (profileForm.newPassword && profileForm.newPassword.trim() !== '') {
      if (profileForm.newPassword.length < 8) {
        errors.newPassword = 'Password must be at least 8 characters long.';
      }
      if (profileForm.newPassword !== profileForm.confirmPassword) {
        errors.confirmPassword = 'New passwords do not match.';
      }
      if (!profileForm.currentPassword) {
        errors.currentPassword = 'Current password is required.';
      }
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      firstName: currentFirstName,
      lastName: currentLastName,
      name: currentName,
      email: currentEmail,
      currentPassword: profileForm.currentPassword,
      newPassword: profileForm.newPassword,
      confirmPassword: profileForm.confirmPassword,
    };

    try {
      const res = await API.put('/auth/profile', payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = res.data;

      showNotification('success', data.message || 'Account details saved successfully!');
      setProfileForm((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }));
      setFormErrors({});
      fetchUserProfile();

      if (topRef.current) {
        topRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    } catch (err) {
      const errMsg =
        err?.response?.data?.message || 'Server error while updating profile.';
      showNotification('error', errMsg);
      if (topRef.current) topRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/auth/address', addressForm, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = res.data;

      showNotification('success', data.message || 'Address added successfully!');
      setShowAddressForm(false);
      setAddressForm({
        label: 'Home',
        firstName: '',
        lastName: '',
        street: '',
        city: '',
        postalCode: '',
        phone: '',
        isDefault: false,
      });
      fetchUserProfile();
      if (topRef.current) topRef.current.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      const errMsg =
        err?.response?.data?.message || 'Failed to add address.';
      showNotification('error', errMsg);
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      await API.delete(`/auth/address/${addressId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      showNotification('success', 'Address removed!');
      fetchUserProfile();
      if (topRef.current) topRef.current.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error('Error deleting address:', err);
    }
  };

  const formatLKR = (amount) =>
    `LKR${Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  if (loading) {
    return (
      <div
        style={{
          minHeight: '75vh',
          padding: isMobile ? '70px 16px 40px' : '40px 50px',
          backgroundColor: '#FFFFFF',
        }}
      >
        <h1 style={{ fontSize: isMobile ? '26px' : '32px', fontWeight: '700', marginBottom: '36px' }}>
          My account
        </h1>
        <div style={{ color: '#666', fontSize: '14px' }}>Loading account...</div>
      </div>
    );
  }

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'orders', label: 'Orders', icon: '📦' },
    { id: 'addresses', label: 'Addresses', icon: '📍' },
    { id: 'wishlist', label: 'Wishlist', icon: '💖' },
    { id: 'details', label: 'Account details', icon: '👤' },
  ];

  const inputStyle = {
    width: '100%',
    padding: '14px 16px',
    border: '1px solid #D1D1D1',
    borderRadius: '4px',
    fontSize: '14px',
    boxSizing: 'border-box',
    outline: 'none',
    backgroundColor: '#FFFFFF',
    color: '#1E1E1E',
  };

  const displayName = userData?.name || profileForm.name || 'User';

  return (
    <div
      ref={topRef}
      style={{
        width: '100%',
        maxWidth: '100%',
        margin: '0',
        padding: isMobile ? '70px 16px 40px' : '40px 50px',
        fontFamily: 'sans-serif',
        color: '#1E1E1E',
        boxSizing: 'border-box',
        backgroundColor: '#FFFFFF',
      }}
    >
      <style>{`
        @keyframes orderSkeletonPulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .order-skeleton-box {
          background: linear-gradient(90deg, #F3F4F6 25%, #E5E7EB 50%, #F3F4F6 75%);
          background-size: 200% 100%;
          animation: orderSkeletonPulse 1.4s ease-in-out infinite;
          border-radius: 4px;
        }
        .review-comment-textarea {
          background-color: #FFFFFF !important;
          color: #111827 !important;
        }
        .review-comment-textarea::placeholder {
          color: #6B7280 !important;
        }
      `}</style>

      <h1
        style={{
          fontSize: isMobile ? '26px' : '32px',
          fontWeight: '700',
          marginBottom: '36px',
          color: '#111',
        }}
      >
        My account
      </h1>

      {message.text && (
        <div
          style={{
            padding: '12px 16px',
            marginBottom: '20px',
            borderRadius: '4px',
            fontSize: '14px',
            backgroundColor: message.type === 'success' ? '#E8F5E9' : '#FFEBEE',
            color: message.type === 'success' ? '#2E7D32' : '#C62828',
            border: `1px solid ${message.type === 'success' ? '#A5D6A7' : '#EF9A9A'}`,
          }}
        >
          {message.text}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          gap: isMobile ? '24px' : '50px',
          alignItems: 'flex-start',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        {/* LEFT SIDEBAR */}
        <div
          style={{
            width: isMobile ? '100%' : '260px',
            flexShrink: '0',
            borderRight: isMobile ? 'none' : '1px solid #EAE5DC',
            paddingRight: isMobile ? '0' : '30px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              paddingBottom: '18px',
              borderBottom: '1px solid #EAE5DC',
              marginBottom: '16px',
            }}
          >
            <div
              style={{
                width: '45px',
                height: '45px',
                borderRadius: '50%',
                backgroundColor: '#E0E0E0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#555',
                fontSize: '18px',
                fontWeight: 'bold',
              }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#666' }}>Hello,</div>
              <div style={{ fontSize: '15px', fontWeight: '700', color: '#111' }}>
                {displayName}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: isMobile ? 'row' : 'column',
              flexWrap: isMobile ? 'wrap' : 'nowrap',
              gap: '0',
            }}
          >
            {menuItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMessage({ type: '', text: '' });
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '14px 12px',
                    background: isActive ? '#FAFAFA' : 'transparent',
                    color: isActive ? '#111' : '#555',
                    border: 'none',
                    borderBottom: '1px solid #EAE5DC',
                    borderRight: isActive && !isMobile ? '3px solid #111' : 'none',
                    fontSize: '14px',
                    fontWeight: isActive ? '700' : '400',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    width: isMobile ? 'auto' : '100%',
                    flex: isMobile ? '1 1 45%' : 'unset',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '15px' }}>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'wishlist' && wishlistItems.length > 0 && (
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: '700',
                        backgroundColor: '#EFECE6',
                        color: '#111',
                        padding: '2px 8px',
                        borderRadius: '999px',
                      }}
                    >
                      {wishlistItems.length}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              onClick={handleLogout}
              style={{
                textAlign: 'left',
                padding: '14px 12px',
                background: 'transparent',
                border: 'none',
                borderBottom: '1px solid #EAE5DC',
                fontSize: '14px',
                fontWeight: '400',
                color: '#C62828',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                width: isMobile ? 'auto' : '100%',
                flex: isMobile ? '1 1 45%' : 'unset',
              }}
            >
              <span style={{ fontSize: '15px' }}>🚪</span>
              <span>Log out</span>
            </button>
          </div>
        </div>

        {/* RIGHT CONTENT AREA */}
        <div style={{ flex: 1, width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
          {activeTab === 'dashboard' && (
            <div
              style={{
                fontSize: '15px',
                lineHeight: '1.8',
                color: '#333',
                background: '#FFFFFF',
                padding: '0',
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              <p style={{ marginTop: 0 }}>
                Hello <strong>{displayName}</strong> (not <strong>{displayName}</strong>?{' '}
                <span
                  onClick={handleLogout}
                  style={{
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    fontWeight: '600',
                    color: '#C86D51',
                  }}
                >
                  Log out
                </span>
                )
              </p>
              <p style={{ marginBottom: 0 }}>
                From your account dashboard you can view your{' '}
                <span
                  onClick={() => setActiveTab('orders')}
                  style={{ textDecoration: 'underline', cursor: 'pointer', fontWeight: '600' }}
                >
                  recent orders
                </span>
                , manage your{' '}
                <span
                  onClick={() => setActiveTab('addresses')}
                  style={{ textDecoration: 'underline', cursor: 'pointer', fontWeight: '600' }}
                >
                  shipping and billing addresses
                </span>
                , check your{' '}
                <span
                  onClick={() => setActiveTab('wishlist')}
                  style={{ textDecoration: 'underline', cursor: 'pointer', fontWeight: '600' }}
                >
                  wishlist items
                </span>
                , and edit your{' '}
                <span
                  onClick={() => setActiveTab('details')}
                  style={{ textDecoration: 'underline', cursor: 'pointer', fontWeight: '600' }}
                >
                  password and account details
                </span>
                .
              </p>
            </div>
          )}

          {activeTab === 'orders' && (
            <div style={{ width: '100%', boxSizing: 'border-box' }}>
              {ordersLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {[0, 1].map((skeletonIdx) => (
                    <div
                      key={skeletonIdx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '20px',
                        padding: '18px 24px',
                        border: '1px solid #E5E7EB',
                        borderRadius: '6px',
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                        <div
                          className="order-skeleton-box"
                          style={{ width: '58px', height: '72px', flexShrink: 0 }}
                        />
                        <div
                          className="order-skeleton-box"
                          style={{ width: '58px', height: '72px', flexShrink: 0 }}
                        />
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            flex: 1,
                            maxWidth: '280px',
                          }}
                        >
                          <div className="order-skeleton-box" style={{ height: '16px', width: '65%' }} />
                          <div className="order-skeleton-box" style={{ height: '14px', width: '48%' }} />
                          <div className="order-skeleton-box" style={{ height: '14px', width: '78%' }} />
                        </div>
                      </div>
                      <div
                        className="order-skeleton-box"
                        style={{ height: '16px', width: '42px', flexShrink: 0 }}
                      />
                    </div>
                  ))}
                </div>
              ) : myOrders.length === 0 ? (
                <div>
                  <p style={{ margin: '0 0 20px 0', color: '#555', fontSize: '15px', lineHeight: '1.6' }}>
                    No order has been made yet. Once you purchase items from our collection, your order history will appear here.
                  </p>
                  <button
                    onClick={() => navigate('/')}
                    style={{
                      backgroundColor: '#1E1E1E',
                      color: '#FFF',
                      border: 'none',
                      padding: '12px 24px',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      borderRadius: '4px',
                    }}
                  >
                    BROWSE PRODUCTS
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '4px',
                    }}
                  >
                    <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#111111' }}>
                      Orders ({myOrders.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        fetchMyOrders();
                        fetchMyReviews();
                      }}
                      style={{
                        backgroundColor: '#FFFFFF',
                        color: '#111111',
                        border: '1px solid #D1D5DB',
                        padding: '7px 14px',
                        fontSize: '12px',
                        fontWeight: '600',
                        borderRadius: '4px',
                        cursor: 'pointer',
                      }}
                    >
                      Refresh Status
                    </button>
                  </div>

                  {myOrders.map((ord) => {
                    const orderItemsList = Array.isArray(ord.items) ? ord.items : [];
                    const varietyImages = orderItemsList.map(
                      (it) => it.image || resolveWishlistImage(it) || FALLBACK_PLACEHOLDER
                    );

                    const dateLabel = ord.createdAt
                      ? new Date(ord.createdAt).toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : '—';

                    const totalItemsCount = orderItemsList.reduce(
                      (sum, it) => sum + (Number(it.quantity) || 1),
                      0
                    );

                    const displayOrderStatus = ord.orderStatus || 'Placed';

                    return (
                      <div
                        key={ord._id || ord.orderNumber}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          padding: '18px 24px',
                          border: '1px solid #D1D5DB',
                          borderRadius: '6px',
                          backgroundColor: '#FFFFFF',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '20px',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '20px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {(varietyImages.length > 0
                                ? varietyImages
                                : [FALLBACK_PLACEHOLDER]
                              ).map((imgSrc, imgIdx) => (
                                <img
                                  key={`${ord._id || ord.orderNumber}-img-${imgIdx}`}
                                  src={imgSrc}
                                  alt={orderItemsList[imgIdx]?.name || 'Order item'}
                                  style={{
                                    width: '58px',
                                    height: '72px',
                                    objectFit: 'cover',
                                    borderRadius: '4px',
                                    backgroundColor: '#F9FAFB',
                                    flexShrink: 0,
                                  }}
                                />
                              ))}
                            </div>
                            <div>
                              <div
                                style={{
                                  fontSize: '16px',
                                  fontWeight: '700',
                                  color: '#111111',
                                  marginBottom: '4px',
                                }}
                              >
                                {dateLabel}
                              </div>
                              <div
                                style={{
                                  fontSize: '14px',
                                  color: '#374151',
                                  marginBottom: '6px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <span style={{ fontWeight: '600', color: '#374151' }}>Status:</span>
                                <OrderStatusBadge status={displayOrderStatus} />
                              </div>
                              <div style={{ fontSize: '14px', color: '#374151' }}>
                                {formatLKR(ord.total)} for {totalItemsCount}{' '}
                                {totalItemsCount === 1 ? 'item' : 'items'}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                              navigate(`/orders/${ord.orderNumber || ord._id}`, {
                                state: { order: ord },
                              });
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#111111';
                              e.currentTarget.style.color = '#FFFFFF';
                              e.currentTarget.style.padding = '8px 16px';
                              e.currentTarget.style.borderRadius = '4px';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                              e.currentTarget.style.color = '#111111';
                              e.currentTarget.style.padding = '6px 10px';
                              e.currentTarget.style.borderRadius = '0px';
                            }}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#111111',
                              fontSize: '14px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              padding: '6px 10px',
                              whiteSpace: 'nowrap',
                              transition: 'all 0.2s ease',
                            }}
                          >
                            View
                          </button>
                        </div>

                        {displayOrderStatus === 'Delivered' && orderItemsList.length > 0 && (
                          <div
                            style={{
                              width: '100%',
                              marginTop: '14px',
                              paddingTop: '14px',
                              borderTop: '1px dashed #E5E7EB',
                              boxSizing: 'border-box',
                            }}
                          >
                            <div
                              style={{
                                fontSize: '12.5px',
                                fontWeight: '700',
                                color: '#166534',
                                marginBottom: '8px',
                              }}
                            >
                              Delivered Items — Rate & Review
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {orderItemsList.map((it, itemIdx) => {
                                const prodId = it.productId || it._id;
                                const existingRev = prodId
                                  ? findExistingReview(ord._id, prodId)
                                  : null;
                                const isFormOpen =
                                  activeReviewTarget &&
                                  String(activeReviewTarget.orderId) === String(ord._id) &&
                                  String(activeReviewTarget.productId) === String(prodId);

                                return (
                                  <div key={`${ord._id}-rev-${prodId || itemIdx}`}>
                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '12px',
                                        flexWrap: 'wrap',
                                        fontSize: '13.5px',
                                      }}
                                    >
                                      <span>
                                        <strong>{it.name}</strong>
                                        {it.size ? ` (${it.size})` : ''}
                                      </span>

                                      {existingRev ? (
                                        <span
                                          style={{
                                            fontSize: '12px',
                                            fontWeight: '700',
                                            color: '#15803D',
                                            backgroundColor: '#F0FDF4',
                                            border: '1px solid #BBF7D0',
                                            padding: '4px 10px',
                                            borderRadius: '999px',
                                          }}
                                        >
                                          Reviewed ★ {existingRev.rating}/5
                                        </span>
                                      ) : (
                                        prodId && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (isFormOpen) {
                                                setActiveReviewTarget(null);
                                              } else {
                                                setActiveReviewTarget({
                                                  orderId: ord._id,
                                                  orderNumber: ord.orderNumber,
                                                  productId: prodId,
                                                  productName: it.name,
                                                });
                                                setReviewRating(0);
                                                setReviewComment('');
                                              }
                                            }}
                                            style={{
                                              backgroundColor: '#111827',
                                              color: '#FFFFFF',
                                              border: 'none',
                                              borderRadius: '4px',
                                              padding: '6px 12px',
                                              fontSize: '12px',
                                              fontWeight: '600',
                                              cursor: 'pointer',
                                            }}
                                          >
                                            {isFormOpen ? 'Close' : 'Write a Review'}
                                          </button>
                                        )
                                      )}
                                    </div>

                                    {isFormOpen && (
                                      <form
                                        onSubmit={handleReviewSubmit}
                                        style={{
                                          marginTop: '10px',
                                          padding: '16px',
                                          backgroundColor: '#FAFAFA',
                                          border: '1px solid #D1D5DB',
                                          borderRadius: '6px',
                                        }}
                                      >
                                        <div style={{ marginBottom: '12px' }}>
                                          <div
                                            style={{
                                              fontSize: '12.5px',
                                              fontWeight: '700',
                                              color: '#111827',
                                              marginBottom: '6px',
                                            }}
                                          >
                                            Select Rating (1 to 5 Stars) *
                                          </div>
                                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                            {[1, 2, 3, 4, 5].map((starNum) => (
                                              <button
                                                key={starNum}
                                                type="button"
                                                onClick={() => setReviewRating(starNum)}
                                                style={{
                                                  background: 'none',
                                                  border: 'none',
                                                  fontSize: '24px',
                                                  cursor: 'pointer',
                                                  padding: '0 2px',
                                                  color:
                                                    starNum <= reviewRating
                                                      ? '#F59E0B'
                                                      : '#D1D5DB',
                                                }}
                                                aria-label={`${starNum} star`}
                                              >
                                                ★
                                              </button>
                                            ))}
                                            {reviewRating > 0 && (
                                              <span
                                                style={{
                                                  marginLeft: '6px',
                                                  fontSize: '12.5px',
                                                  fontWeight: '700',
                                                  color: '#374151',
                                                }}
                                              >
                                                {reviewRating} / 5
                                              </span>
                                            )}
                                          </div>
                                        </div>

                                        <div style={{ marginBottom: '12px' }}>
                                          <textarea
                                            className="review-comment-textarea"
                                            rows={3}
                                            placeholder={`Share your feedback on ${activeReviewTarget.productName}...`}
                                            value={reviewComment}
                                            onChange={(e) => setReviewComment(e.target.value)}
                                            style={{
                                              width: '100%',
                                              padding: '10px 12px',
                                              border: '1px solid #CBD5E1',
                                              borderRadius: '4px',
                                              fontSize: '13.5px',
                                              backgroundColor: '#FFFFFF',
                                              color: '#111827',
                                              boxSizing: 'border-box',
                                              fontFamily: 'inherit',
                                              outline: 'none',
                                            }}
                                          />
                                        </div>

                                        <button
                                          type="submit"
                                          disabled={reviewSubmitting}
                                          style={{
                                            backgroundColor: '#111827',
                                            color: '#FFFFFF',
                                            border: 'none',
                                            borderRadius: '4px',
                                            padding: '8px 16px',
                                            fontSize: '12.5px',
                                            fontWeight: '700',
                                            cursor: reviewSubmitting
                                              ? 'not-allowed'
                                              : 'pointer',
                                          }}
                                        >
                                          {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                                        </button>
                                      </form>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div style={{ width: '100%', boxSizing: 'border-box' }}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: isMobile ? 'column' : 'row',
                  justifyContent: 'space-between',
                  alignItems: isMobile ? 'stretch' : 'center',
                  gap: '16px',
                  marginBottom: '24px',
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              >
                <p style={{ margin: 0, fontSize: '15px', color: '#555', lineHeight: '1.6' }}>
                  The following addresses will be available to choose from on the checkout page.
                </p>
                <button
                  onClick={() => setShowAddressForm(!showAddressForm)}
                  style={{
                    backgroundColor: '#1E1E1E',
                    color: '#FFF',
                    border: 'none',
                    padding: '12px 20px',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    textAlign: 'center',
                    borderRadius: '4px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {showAddressForm ? 'Cancel' : '+ Add New Address'}
                </button>
              </div>

              {showAddressForm && (
                <form
                  onSubmit={handleAddAddress}
                  style={{
                    border: '1px solid #D1D1D1',
                    padding: isMobile ? '20px' : '30px',
                    marginBottom: '24px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '6px',
                    boxSizing: 'border-box',
                    width: '100%',
                  }}
                >
                  <h3
                    style={{
                      marginTop: 0,
                      fontSize: '18px',
                      marginBottom: '20px',
                      fontWeight: '700',
                      color: '#111',
                    }}
                  >
                    Add Shipping / Billing Address
                  </h3>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                      gap: '20px',
                      marginBottom: '20px',
                      width: '100%',
                    }}
                  >
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: '600' }}>
                        Address Label *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.label}
                        onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: '600' }}>
                        Phone Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.phone}
                        onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: '600' }}>
                        First Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.firstName}
                        onChange={(e) => setAddressForm({ ...addressForm, firstName: e.target.value })}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: '600' }}>
                        Last Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.lastName}
                        onChange={(e) => setAddressForm({ ...addressForm, lastName: e.target.value })}
                        style={inputStyle}
                      />
                    </div>
                  </div>
                  <div style={{ marginBottom: '20px', width: '100%' }}>
                    <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: '600' }}>
                      Street Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.street}
                      onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                      gap: '20px',
                      marginBottom: '20px',
                      width: '100%',
                    }}
                  >
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: '600' }}>
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.city}
                        onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: '600' }}>
                        Postal Code
                      </label>
                      <input
                        type="text"
                        value={addressForm.postalCode}
                        onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
                        style={inputStyle}
                      />
                    </div>
                  </div>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      fontSize: '13px',
                      marginBottom: '24px',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={addressForm.isDefault}
                      onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                      style={{ width: '16px', height: '16px' }}
                    />
                    Set as default checkout address
                  </label>
                  <button
                    type="submit"
                    style={{
                      backgroundColor: '#1E1E1E',
                      color: '#FFF',
                      border: 'none',
                      padding: '14px 28px',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      borderRadius: '4px',
                      width: isMobile ? '100%' : 'auto',
                    }}
                  >
                    SAVE ADDRESS
                  </button>
                </form>
              )}

              {userData?.addresses?.length > 0 ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
                    gap: '20px',
                    width: '100%',
                    boxSizing: 'border-box',
                  }}
                >
                  {userData.addresses.map((addr) => (
                    <div
                      key={addr._id}
                      style={{
                        border: '1px solid #D1D1D1',
                        padding: '24px',
                        position: 'relative',
                        borderRadius: '6px',
                        backgroundColor: '#FFF',
                        boxSizing: 'border-box',
                        width: '100%',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '12px',
                        }}
                      >
                        <strong style={{ fontSize: '16px' }}>{addr.label}</strong>
                        {addr.isDefault && (
                          <span
                            style={{
                              backgroundColor: '#1E1E1E',
                              color: '#FFF',
                              fontSize: '10px',
                              padding: '4px 10px',
                              borderRadius: '3px',
                              fontWeight: '700',
                            }}
                          >
                            DEFAULT
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '14px', lineHeight: '1.6', color: '#444' }}>
                        <div>
                          {addr.firstName} {addr.lastName}
                        </div>
                        <div>{addr.street}</div>
                        <div>
                          {addr.city} {addr.postalCode}
                        </div>
                        <div>Phone: {addr.phone}</div>
                      </div>
                      <button
                        onClick={() => handleDeleteAddress(addr._id)}
                        style={{
                          marginTop: '16px',
                          background: 'none',
                          border: 'none',
                          color: '#C62828',
                          fontSize: '12px',
                          cursor: 'pointer',
                          padding: 0,
                          textDecoration: 'underline',
                          fontWeight: '600',
                        }}
                      >
                        Remove address
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '15px', color: '#666', width: '100%', boxSizing: 'border-box' }}>
                  You have not set up any addresses yet. Click "+ Add New Address" above to add one.
                </div>
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div style={{ width: '100%', boxSizing: 'border-box' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                  marginBottom: '20px',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#111' }}>
                  My Wishlist ({wishlistItems.length})
                </h2>
                <button
                  type="button"
                  onClick={handleOpenFullWishlistPage}
                  style={{
                    backgroundColor: '#F5F2EC',
                    color: '#1E1E1E',
                    border: '1px solid #D1CBD3',
                    padding: '9px 16px',
                    fontSize: '12px',
                    fontWeight: '700',
                    borderRadius: '4px',
                    cursor: 'pointer',
                  }}
                >
                  Open Full Wishlist Page →
                </button>
              </div>

              {wishlistItems.length === 0 ? (
                <div
                  style={{
                    border: '1px solid #EAE5DC',
                    borderRadius: '6px',
                    padding: '32px 20px',
                    textAlign: 'center',
                    color: '#555',
                  }}
                >
                  <p style={{ margin: '0 0 16px', fontSize: '15px' }}>
                    Your wishlist is currently empty.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    style={{
                      backgroundColor: '#1E1E1E',
                      color: '#FFF',
                      border: 'none',
                      padding: '12px 24px',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      borderRadius: '4px',
                    }}
                  >
                    BROWSE PRODUCTS
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {wishlistItems.map((item, idx) => {
                    const itemKey = getWishlistItemKey(item, idx);
                    const prodId = item.productId || item._id;
                    const imgSrc = resolveWishlistImage(item);
                    const rawPrice = Number(
                      item.isOnSale && item.salePrice ? item.salePrice : item.price || 0
                    );
                    const formattedPrice = rawPrice.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    });
                    const hasOptions =
                      Boolean(item.hasSelectedOptions) &&
                      Boolean(item.selectedSize) &&
                      Boolean(item.selectedColor);

                    return (
                      <div
                        key={itemKey}
                        style={{
                          border: '1px solid #E5E7EB',
                          borderRadius: '8px',
                          padding: '14px 18px',
                          backgroundColor: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '16px',
                            minWidth: '220px',
                            flex: 1,
                          }}
                        >
                          <img
                            src={imgSrc}
                            alt={item.name}
                            onClick={() => {
                              if (prodId) navigate(`/product/${prodId}`);
                            }}
                            style={{
                              width: '72px',
                              height: '92px',
                              objectFit: 'cover',
                              borderRadius: '6px',
                              backgroundColor: '#FAF8F5',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          />
                          <div>
                            <div
                              onClick={() => {
                                if (prodId) navigate(`/product/${prodId}`);
                              }}
                              style={{
                                fontSize: '15px',
                                fontWeight: '700',
                                color: '#111827',
                                marginBottom: '4px',
                                cursor: 'pointer',
                              }}
                            >
                              {hasOptions
                                ? `${item.name} - ${item.selectedSize}`
                                : item.name}
                            </div>

                            {hasOptions && (
                              <div
                                style={{
                                  fontSize: '13px',
                                  color: '#4B5563',
                                  marginBottom: '4px',
                                }}
                              >
                                Size: <strong>{item.selectedSize}</strong> • Color:{' '}
                                <strong>{item.selectedColor}</strong>
                              </div>
                            )}

                            <div
                              style={{
                                fontSize: '14px',
                                fontWeight: '600',
                                color: '#111827',
                              }}
                            >
                              LKR{formattedPrice}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => {
                              if (prodId) navigate(`/product/${prodId}`);
                            }}
                            style={{
                              backgroundColor: '#1E1E1E',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '4px',
                              padding: '10px 16px',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: 'pointer',
                            }}
                          >
                            {hasOptions ? 'VIEW PRODUCT' : 'SELECT OPTIONS'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveWishlistItem(item, idx)}
                            style={{
                              backgroundColor: '#FEF2F2',
                              color: '#DC2626',
                              border: '1px solid #FECACA',
                              borderRadius: '4px',
                              padding: '10px 14px',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: 'pointer',
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'details' && (
            <div style={{ width: '100%', boxSizing: 'border-box' }}>
              <form onSubmit={handleProfileUpdate} noValidate style={{ width: '100%', boxSizing: 'border-box' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                    gap: '24px',
                    marginBottom: '24px',
                    width: '100%',
                    boxSizing: 'border-box',
                  }}
                >
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', marginBottom: '8px', fontWeight: '600' }}>
                      First name *
                    </label>
                    <input
                      type="text"
                      value={profileForm.firstName !== '' ? profileForm.firstName : userData?.firstName || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                      style={inputStyle}
                    />
                    {formErrors.firstName && (
                      <span style={{ color: '#C62828', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                        {formErrors.firstName}
                      </span>
                    )}
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', marginBottom: '8px', fontWeight: '600' }}>
                      Last name *
                    </label>
                    <input
                      type="text"
                      value={profileForm.lastName !== '' ? profileForm.lastName : userData?.lastName || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                      style={inputStyle}
                    />
                    {formErrors.lastName && (
                      <span style={{ color: '#C62828', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                        {formErrors.lastName}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ marginBottom: '24px', width: '100%', boxSizing: 'border-box' }}>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '8px', fontWeight: '600' }}>
                    Display name *
                  </label>
                  <input
                    type="text"
                    value={profileForm.name !== '' ? profileForm.name : userData?.name || ''}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    style={inputStyle}
                  />
                  {formErrors.name && (
                    <span style={{ color: '#C62828', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                      {formErrors.name}
                    </span>
                  )}
                  <small style={{ display: 'block', marginTop: '6px', color: '#666', fontStyle: 'italic' }}>
                    This will be how your name will be displayed in the account section and in reviews
                  </small>
                </div>

                <div style={{ marginBottom: '36px', width: '100%', boxSizing: 'border-box' }}>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '8px', fontWeight: '600' }}>
                    Email address *
                  </label>
                  <input
                    type="text"
                    value={profileForm.email !== '' ? profileForm.email : userData?.email || ''}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    style={inputStyle}
                  />
                  {formErrors.email && (
                    <span style={{ color: '#C62828', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                      {formErrors.email}
                    </span>
                  )}
                  <small style={{ display: 'block', marginTop: '6px', color: '#666', fontStyle: 'italic' }}>
                    This email address will be used to log in to your account.
                  </small>
                </div>

                <h3
                  style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    marginBottom: '20px',
                    borderTop: '1px solid #EAE5DC',
                    paddingTop: '24px',
                  }}
                >
                  Password change
                </h3>

                <div style={{ marginBottom: '20px', position: 'relative', width: '100%', boxSizing: 'border-box' }}>
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    placeholder="Current password (leave blank to leave unchanged)"
                    value={profileForm.currentPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, currentPassword: e.target.value })}
                    style={{ ...inputStyle, paddingRight: '45px' }}
                  />
                  <span
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    style={{ position: 'absolute', right: '16px', top: '16px', cursor: 'pointer', color: '#666' }}
                  >
                    {showCurrentPassword ? '👁️‍🗨️' : '👁️'}
                  </span>
                  {formErrors.currentPassword && (
                    <span style={{ color: '#C62828', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                      {formErrors.currentPassword}
                    </span>
                  )}
                </div>

                <div style={{ marginBottom: '20px', position: 'relative', width: '100%', boxSizing: 'border-box' }}>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="New password (leave blank to leave unchanged)"
                    value={profileForm.newPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                    style={{ ...inputStyle, paddingRight: '45px' }}
                  />
                  <span
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    style={{ position: 'absolute', right: '16px', top: '16px', cursor: 'pointer', color: '#666' }}
                  >
                    {showNewPassword ? '👁️‍🗨️' : '👁️'}
                  </span>
                  {formErrors.newPassword && (
                    <span style={{ color: '#C62828', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                      {formErrors.newPassword}
                    </span>
                  )}
                </div>

                <div style={{ marginBottom: '30px', position: 'relative', width: '100%', boxSizing: 'border-box' }}>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm new password"
                    value={profileForm.confirmPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, confirmPassword: e.target.value })}
                    style={{ ...inputStyle, paddingRight: '45px' }}
                  />
                  <span
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{ position: 'absolute', right: '16px', top: '16px', cursor: 'pointer', color: '#666' }}
                  >
                    {showConfirmPassword ? '👁️‍🗨️' : '👁️'}
                  </span>
                  {formErrors.confirmPassword && (
                    <span style={{ color: '#C62828', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                      {formErrors.confirmPassword}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  style={{
                    backgroundColor: '#000000',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '14px 32px',
                    fontSize: '13px',
                    fontWeight: '700',
                    letterSpacing: '0.5px',
                    cursor: 'pointer',
                    borderRadius: '4px',
                    width: isMobile ? '100%' : 'auto',
                  }}
                >
                  SAVE CHANGES
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}