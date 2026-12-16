// components/Wishlist.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const FALLBACK_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='150' viewBox='0 0 120 150'%3E%3Crect width='120' height='150' fill='%23F3F4F6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239CA3AF' font-family='sans-serif' font-size='12'%3ENo Image%3C/text%3E%3C/svg%3E";

function notifyWishlistUpdated() {
  try {
    window.dispatchEvent(new Event('wishlistUpdated'));
  } catch {
    // ignore event errors
  }
}

function CustomCheckbox({ checked, onChange, ariaLabel }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      style={{
        width: '18px',
        height: '18px',
        minWidth: '18px',
        borderRadius: '3px',
        border: checked ? '1.5px solid #1E1E1E' : '1.5px solid #9CA3AF',
        backgroundColor: checked ? '#1E1E1E' : '#FFFFFF',
        color: '#FFFFFF',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        padding: 0,
        transition: 'all 0.15s ease',
      }}
    >
      {checked && (
        <svg
          width="11"
          height="11"
          viewBox="0 0 12 12"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="2 6.5 4.8 9.2 10 3" />
        </svg>
      )}
    </button>
  );
}

export default function Wishlist({
  wishlistItems = [],
  onRemoveFromWishlist,
  onMoveToCart,
  allProducts = [],
  isAuthenticated = false,
  onOpenAuthModal,
}) {
  const navigate = useNavigate();

  const [selectedKeys, setSelectedKeys] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [hoveredBtn, setHoveredBtn] = useState(null);
  const [showAddAllTooltip, setShowAddAllTooltip] = useState(false);
  const [topMessage, setTopMessage] = useState(null);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    notifyWishlistUpdated();
  }, [wishlistItems]);

  const hasSession =
    Boolean(isAuthenticated) || Boolean(localStorage.getItem('token'));

  const getItemKey = (item, idx = 0) =>
    item.wishlistKey ||
    `${item.productId || item._id || 'item'}_${item.selectedColor || 'none'}_${
      item.selectedSize || 'none'
    }_${idx}`;

  useEffect(() => {
    const validKeys = new Set(
      (wishlistItems || []).map((item, idx) => getItemKey(item, idx))
    );
    setSelectedKeys((prev) => prev.filter((k) => validKeys.has(k)));
  }, [wishlistItems]);

  useEffect(() => {
    if (!topMessage) return;
    const timer = setTimeout(() => setTopMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [topMessage]);

  const resolveImage = (item) => {
    if (item.image && String(item.image).trim() !== '') {
      return item.image;
    }

    const matchedProd = Array.isArray(allProducts)
      ? allProducts.find(
          (p) => String(p._id || p.id) === String(item.productId || item._id)
        )
      : null;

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
        (typeof targetCol?.images?.[0] === 'string'
          ? targetCol.images[0]
          : '') ||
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

  const hasValidOptions = (item) =>
    Boolean(item.hasSelectedOptions) &&
    Boolean(item.selectedSize) &&
    Boolean(item.selectedColor);

  const allKeys = (wishlistItems || []).map((item, idx) =>
    getItemKey(item, idx)
  );
  const isAllSelected =
    allKeys.length > 0 && allKeys.every((key) => selectedKeys.includes(key));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedKeys([]);
    } else {
      setSelectedKeys(allKeys);
    }
  };

  const handleToggleItemSelect = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSingleRemove = (item) => {
    if (typeof onRemoveFromWishlist === 'function') {
      onRemoveFromWishlist(item);
    }
    notifyWishlistUpdated();
  };

  const handleSingleMoveToCart = (item, imgSrc) => {
    if (typeof onMoveToCart === 'function') {
      onMoveToCart({ ...item, image: imgSrc });
    }
    notifyWishlistUpdated();
  };

  const handleApplyBulkAction = () => {
    if (!bulkAction || selectedKeys.length === 0) return;

    const chosenItems = (wishlistItems || []).filter((item, idx) =>
      selectedKeys.includes(getItemKey(item, idx))
    );

    if (bulkAction === 'remove') {
      chosenItems.forEach((item) => {
        if (typeof onRemoveFromWishlist === 'function') {
          onRemoveFromWishlist(item);
        }
      });
      notifyWishlistUpdated();
      setSelectedKeys([]);
      setBulkAction('');
    } else if (bulkAction === 'add-to-cart') {
      const missingItems = chosenItems.filter((item) => !hasValidOptions(item));
      const readyItems = chosenItems.filter((item) => hasValidOptions(item));

      if (missingItems.length > 0) {
        const names = missingItems.map((i) => i.name).join(', ');
        setTopMessage({
          type: 'warning',
          text: `Please select Size and Color before adding to cart: ${names}.`,
        });
        return;
      }

      readyItems.forEach((item) => {
        if (typeof onMoveToCart === 'function') {
          onMoveToCart({ ...item, image: resolveImage(item) });
        }
      });
      notifyWishlistUpdated();

      setSelectedKeys([]);
      setBulkAction('');
    }
  };

  const handleAddAllToCart = () => {
    const missingItems = (wishlistItems || []).filter(
      (item) => !hasValidOptions(item)
    );
    const readyItems = (wishlistItems || []).filter((item) =>
      hasValidOptions(item)
    );

    if (missingItems.length > 0) {
      const names = missingItems.map((i) => i.name).join(', ');
      setTopMessage({
        type: 'warning',
        text: `Size and Color are not selected for: ${names}. Please select Size and Color first — items without options cannot be added to the cart.`,
      });
      return;
    }

    if (readyItems.length > 0 && typeof onMoveToCart === 'function') {
      readyItems.forEach((item) => {
        onMoveToCart({ ...item, image: resolveImage(item) });
      });
      notifyWishlistUpdated();
      setTopMessage({
        type: 'success',
        text: 'All items have been added to your cart.',
      });
    }
  };

  const getActionButtonStyle = (btnId, isDisabled = false) => {
    const isHovered = hoveredBtn === btnId && !isDisabled;
    return {
      backgroundColor: isHovered ? '#1E1E1E' : '#EAEAEA',
      color: isHovered ? '#FFFFFF' : '#6B7280',
      border: 'none',
      borderRadius: '4px',
      padding: '11px 20px',
      fontSize: '12px',
      fontWeight: '600',
      letterSpacing: '0.5px',
      cursor: isDisabled ? 'not-allowed' : 'pointer',
      whiteSpace: 'nowrap',
      width: 'auto',
      alignSelf: 'flex-start',
      boxSizing: 'border-box',
      transition: 'background-color 0.18s ease, color 0.18s ease',
    };
  };

  const renderGuestWarningBanner = () => {
    if (hasSession) return null;

    return (
      <div
        role="region"
        aria-label="Wishlist login warning"
        style={{
          backgroundColor: '#F3F4F6',
          borderRadius: '4px',
          padding: isMobile ? '22px 16px' : '28px 20px',
          marginBottom: '20px',
          textAlign: 'center',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            color: '#E53935',
            fontSize: isMobile ? '14px' : '15px',
            fontWeight: '700',
            marginBottom: '10px',
          }}
        >
          Warning! You Will Lose Your Wishlist
        </div>

        <p
          style={{
            color: '#374151',
            fontSize: '13.5px',
            margin: '0 auto 20px',
            maxWidth: '640px',
            lineHeight: 1.5,
          }}
        >
          If you do not sign-up or log in to your account right now , you will
          probably lose your list after leaving the site.
        </p>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={() => onOpenAuthModal?.()}
            style={{
              backgroundColor: '#6B7280',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '3px',
              padding: '11px 24px',
              fontSize: '12px',
              fontWeight: '700',
              letterSpacing: '0.6px',
              cursor: 'pointer',
            }}
          >
            LOGIN
          </button>

          <button
            type="button"
            onClick={() => onOpenAuthModal?.()}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#374151',
              border: '1px solid #D1D5DB',
              borderRadius: '3px',
              padding: '11px 22px',
              fontSize: '12px',
              fontWeight: '700',
              letterSpacing: '0.6px',
              cursor: 'pointer',
            }}
          >
            SIGN-UP
          </button>
        </div>
      </div>
    );
  };

  if (!wishlistItems || wishlistItems.length === 0) {
    return (
      <div
        style={{
          backgroundColor: '#FFFFFF',
          minHeight: '65vh',
          padding: isMobile ? '22px 14px 48px' : '32px 20px 60px',
          fontFamily: 'sans-serif',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <h1
            style={{
              fontSize: isMobile ? '26px' : '30px',
              fontWeight: '700',
              color: '#111827',
              margin: '0 0 20px',
            }}
          >
            Wishlist
          </h1>

          {renderGuestWarningBanner()}

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '36px 20px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '130px',
                height: '110px',
                borderRadius: '14px',
                backgroundColor: '#F3F4F6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '24px',
                color: '#9CA3AF',
                fontSize: '42px',
              }}
            >
              ♡
            </div>

            <h2
              style={{
                fontSize: '18px',
                fontWeight: '700',
                color: '#111827',
                letterSpacing: '0.5px',
                marginBottom: '8px',
              }}
            >
              YOUR WISHLIST IS EMPTY!
            </h2>

            <p
              style={{
                fontSize: '14px',
                color: '#6B7280',
                marginBottom: '24px',
              }}
            >
              You have not added any products to your wishlist.
            </p>

            <button
              type="button"
              onClick={() => navigate('/')}
              onMouseEnter={() => setHoveredBtn('go-shop')}
              onMouseLeave={() => setHoveredBtn(null)}
              style={{
                ...getActionButtonStyle('go-shop', false),
                alignSelf: 'center',
              }}
            >
              GO TO SHOP
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        minHeight: '70vh',
        padding: isMobile ? '22px 14px 48px' : '32px 20px 60px',
        fontFamily: 'sans-serif',
        boxSizing: 'border-box',
        overflowX: 'hidden',
      }}
    >
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          boxSizing: 'border-box',
        }}
      >
        <h1
          style={{
            fontSize: isMobile ? '26px' : '30px',
            fontWeight: '700',
            color: '#111827',
            margin: '0 0 18px',
          }}
        >
          Wishlist
        </h1>

        {renderGuestWarningBanner()}

        {topMessage && (
          <div
            role="alert"
            style={{
              marginBottom: '18px',
              padding: '12px 16px',
              borderRadius: '6px',
              backgroundColor:
                topMessage.type === 'warning' ? '#FEF2F2' : '#F0FDF4',
              border:
                topMessage.type === 'warning'
                  ? '1px solid #FCA5A5'
                  : '1px solid #86EFAC',
              color: topMessage.type === 'warning' ? '#991B1B' : '#166534',
              fontSize: '13.5px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <span>{topMessage.text}</span>
            <button
              type="button"
              onClick={() => setTopMessage(null)}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                fontSize: '16px',
                fontWeight: '700',
                cursor: 'pointer',
                padding: '0 4px',
              }}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {wishlistItems.map((item, idx) => {
            const itemKey = getItemKey(item, idx);
            const id = item.productId || item._id;
            const rawPrice = Number(
              item.isOnSale && item.salePrice ? item.salePrice : item.price || 0
            );
            const formattedPrice = rawPrice.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            });
            const hasOptions = hasValidOptions(item);
            const displayTitle = hasOptions
              ? `${item.name} - ${item.selectedSize}`
              : item.name;
            const imgSrc = resolveImage(item);
            const isChecked = selectedKeys.includes(itemKey);
            const rowBtnId = `row-btn-${itemKey}`;

            return (
              <div
                key={itemKey}
                style={{
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  padding: isMobile ? '14px 16px' : '16px 22px',
                  backgroundColor: '#FFFFFF',
                  display: 'flex',
                  flexDirection: isMobile ? 'column' : 'row',
                  alignItems: isMobile ? 'flex-start' : 'center',
                  justifyContent: 'space-between',
                  gap: isMobile ? '12px' : '20px',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: isMobile ? '12px' : '18px',
                    flex: isMobile ? 'unset' : '1 1 520px',
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '12px',
                      flexShrink: 0,
                    }}
                  >
                    <CustomCheckbox
                      checked={isChecked}
                      onChange={() => handleToggleItemSelect(itemKey)}
                      ariaLabel={`Select ${item.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => handleSingleRemove(item)}
                      aria-label={`Remove ${item.name}`}
                      title="Remove"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#9CA3AF',
                        fontSize: '15px',
                        lineHeight: 1,
                        cursor: 'pointer',
                        padding: '2px',
                      }}
                    >
                      ×
                    </button>
                  </div>

                  <div
                    onClick={() => id && navigate(`/product/${id}`)}
                    style={{
                      width: isMobile ? '76px' : '84px',
                      height: isMobile ? '98px' : '108px',
                      borderRadius: '6px',
                      overflow: 'hidden',
                      backgroundColor: '#FAF8F5',
                      flexShrink: 0,
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={imgSrc}
                      alt={item.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      minWidth: 0,
                    }}
                  >
                    <div
                      onClick={() => id && navigate(`/product/${id}`)}
                      style={{
                        fontSize: '15px',
                        fontWeight: '700',
                        color: '#111827',
                        cursor: 'pointer',
                        wordBreak: 'break-word',
                      }}
                    >
                      {displayTitle}
                    </div>

                    {hasOptions && (
                      <div
                        style={{
                          fontSize: '13px',
                          color: '#374151',
                          lineHeight: 1.4,
                        }}
                      >
                        <strong>Size:</strong> {item.selectedSize}
                        {item.selectedColor
                          ? ` • Color: ${item.selectedColor}`
                          : ''}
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

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: isMobile ? 'flex-start' : 'flex-end',
                    paddingLeft: isMobile ? '30px' : 0,
                  }}
                >
                  {hasOptions ? (
                    <button
                      type="button"
                      onClick={() => handleSingleMoveToCart(item, imgSrc)}
                      onMouseEnter={() => setHoveredBtn(rowBtnId)}
                      onMouseLeave={() => setHoveredBtn(null)}
                      style={getActionButtonStyle(rowBtnId, false)}
                    >
                      ADD TO CART
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => id && navigate(`/product/${id}`)}
                      onMouseEnter={() => setHoveredBtn(rowBtnId)}
                      onMouseLeave={() => setHoveredBtn(null)}
                      style={getActionButtonStyle(rowBtnId, false)}
                    >
                      SELECT OPTIONS
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Bulk Actions Bar */}
        <div
          style={{
            marginTop: '18px',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            padding: isMobile ? '16px' : '14px 22px',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: isMobile ? 'center' : 'space-between',
            gap: '14px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              width: isMobile ? '100%' : 'auto',
            }}
          >
            <CustomCheckbox
              checked={isAllSelected}
              onChange={handleToggleSelectAll}
              ariaLabel="Select all wishlist items"
            />

            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
              style={{
                border: '1px solid #D1D5DB',
                borderRadius: '4px',
                padding: '9px 14px',
                fontSize: '13px',
                color: '#6B7280',
                backgroundColor: '#FFFFFF',
                cursor: 'pointer',
                minWidth: isMobile ? '110px' : '120px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            >
              <option value="">Actions</option>
              <option value="remove">Remove</option>
              <option value="add-to-cart">Add to Cart</option>
            </select>

            <button
              type="button"
              onClick={handleApplyBulkAction}
              disabled={!bulkAction || selectedKeys.length === 0}
              onMouseEnter={() => setHoveredBtn('apply-btn')}
              onMouseLeave={() => setHoveredBtn(null)}
              style={{
                ...getActionButtonStyle(
                  'apply-btn',
                  !bulkAction || selectedKeys.length === 0
                ),
                alignSelf: isMobile ? 'center' : 'auto',
                padding: '10px 18px',
                opacity: !bulkAction || selectedKeys.length === 0 ? 0.7 : 1,
              }}
            >
              APPLY
            </button>
          </div>

          <div
            style={{
              position: 'relative',
              display: 'inline-flex',
              justifyContent: 'center',
              alignSelf: isMobile ? 'center' : 'auto',
            }}
            onMouseEnter={() => {
              setHoveredBtn('add-all-btn');
              setShowAddAllTooltip(true);
            }}
            onMouseLeave={() => {
              setHoveredBtn(null);
              setShowAddAllTooltip(false);
            }}
          >
            <button
              type="button"
              onClick={handleAddAllToCart}
              style={{
                ...getActionButtonStyle('add-all-btn', false),
                alignSelf: 'center',
              }}
            >
              ADD ALL TO CART
            </button>

            {showAddAllTooltip && (
              <div
                role="tooltip"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: '275px',
                  maxWidth: 'calc(100vw - 40px)',
                  backgroundColor: '#2B2B2B',
                  color: '#FFFFFF',
                  padding: '12px 14px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  lineHeight: 1.45,
                  boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
                  zIndex: 50,
                  pointerEvents: 'none',
                  boxSizing: 'border-box',
                }}
              >
                All products on the Wishlist will be added to the cart (except
                out-of-stock products and variable products without specifying
                the variable).
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}