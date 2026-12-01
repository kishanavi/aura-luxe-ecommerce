// components/Navbar.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { readStoredDelivery } from './AdminCouponsDelivery';

export default function Navbar({
  isAuthenticated,
  onOpenAuthModal,
  handleLogout,
  onOpenProfile,
  cartCount = 0,
  onOpenCart,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const userDropdownRef = useRef(null);

  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [mobileExpanded, setMobileExpanded] = useState({});

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [deliverySettings, setDeliverySettings] = useState(() =>
    readStoredDelivery()
  );

  const isMobile = windowWidth <= 768;
  const isCompactDesktop = windowWidth > 768 && windowWidth < 1200;

  useEffect(() => {
    const syncDelivery = () => setDeliverySettings(readStoredDelivery());
    window.addEventListener('storeDeliveryUpdated', syncDelivery);
    window.addEventListener('storage', syncDelivery);
    return () => {
      window.removeEventListener('storeDeliveryUpdated', syncDelivery);
      window.removeEventListener('storage', syncDelivery);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlSearch = params.get('search') ?? params.get('q') ?? '';
    setSearchText(urlSearch);
  }, [location.search]);

  // Route மாறும்போது அல்லது logout ஆகும்போது profile dropdown-ஐ மூடவும்
  useEffect(() => {
    setShowDropdown(false);
  }, [location.pathname, isAuthenticated]);

  // Outside click & Escape key மூலம் profile dropdown-ஐ மூடவும்
  useEffect(() => {
    if (!showDropdown) return;

    const handleOutsideClick = (e) => {
      if (
        userDropdownRef.current &&
        !userDropdownRef.current.contains(e.target)
      ) {
        setShowDropdown(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showDropdown]);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      setWindowWidth(w);
      if (w > 768) {
        setMobileMenuOpen(false);
        setMobileSearchOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const navLinks = [
    { name: 'HOME', href: '/' },
    { name: 'NEW ARRIVALS', href: '/new-arrivals' },
    { name: 'MEN', href: '/men' },
    { name: 'WOMEN', href: '/women' },
    { name: 'CASUAL WEAR', href: '/casual-wear' },
    { name: 'ACCESSORIES', href: '/accessories' },
    { name: 'SLIPPERS', href: '/slippers' },
    { name: 'VOUCHERS', href: '/vouchers' },
    { name: '', href: '/sale', badge: 'SALE' },
    { name: 'ACCOUNT', href: '/account' },
    { name: 'WISHLIST', href: '/wishlist' },
  ];

  const dropdownData = {
    'MEN': ['Denims', 'Gym Wear', 'Hoodies', 'Shirts', 'Shorts', 'T-Shirts', 'Trousers'],
    'WOMEN': ['Crop Tops', 'Denims', 'Dress', 'Frocks', 'Skirts', 'Blouse', 'Body Suit'],
    'SLIPPERS': ['Men Slippers', 'Women Slippers'],
    'ACCESSORIES': ['Belts', 'Caps', 'Perfumes', 'Hats', 'Wallets'],
  };

  const toggleMobileSub = (name) => {
    setMobileExpanded((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const handleNavClick = (e, link) => {
    setShowDropdown(false);

    if (link.name === 'ACCOUNT') {
      const token = localStorage.getItem('token');
      if (!token) {
        e.preventDefault();
        if (isMobile) setMobileMenuOpen(false);
        if (onOpenAuthModal) {
          onOpenAuthModal();
        }
        return;
      }
    }

    if (isMobile) {
      setMobileMenuOpen(false);
    }
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    setShowDropdown(false);
    const trimmed = searchText.trim();
    if (trimmed) {
      navigate(`/search?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/search');
    }
    if (isMobile) {
      setMobileSearchOpen(false);
    }
  };

  const handleClearAndGoHome = () => {
    setShowDropdown(false);
    setSearchText('');
    setMobileSearchOpen(false);
    navigate('/');
  };

  const formattedFreeThreshold = Number(
    deliverySettings?.freeShippingThreshold ?? 6000
  ).toLocaleString('en-US');

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        zIndex: 1000,
        boxSizing: 'border-box',
        backgroundColor: '#FFFFFF',
      }}
    >
      {/* 1. TOP WHITE BAR */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? 'auto 1fr auto' : 'minmax(0, 1fr) auto minmax(0, 1fr)',
          alignItems: 'center',
          height: '68px',
          padding: isMobile ? '0 16px' : isCompactDesktop ? '0 20px' : '0 40px',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #EAE5DC',
          boxSizing: 'border-box',
          width: '100%',
          gap: '10px',
        }}
      >
        {isMobile ? (
          <button
            type="button"
            onClick={() => {
              setShowDropdown(false);
              setMobileMenuOpen(true);
            }}
            aria-label="Open Menu"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '5px',
            }}
          >
            <span style={{ width: '22px', height: '2px', backgroundColor: '#1E1E1E', display: 'block' }} />
            <span style={{ width: '22px', height: '2px', backgroundColor: '#1E1E1E', display: 'block' }} />
            <span style={{ width: '22px', height: '2px', backgroundColor: '#1E1E1E', display: 'block' }} />
          </button>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: isCompactDesktop ? '12px' : '13px',
              color: '#555555',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              minWidth: 0,
            }}
          >
            <span>Customer Service</span>
            <a
              href="tel:+94772818202"
              style={{ fontWeight: '700', color: '#1E1E1E', textDecoration: 'none' }}
            >
              +94 (77) 321 1111
            </a>
          </div>
        )}

        {/* BRAND LOGO */}
        <div
          style={{
            cursor: 'pointer',
            textAlign: 'center',
            justifySelf: 'center',
            border: '1.5px solid #1E1E1E',
            padding: isMobile ? '4px 10px' : isCompactDesktop ? '5px 12px' : '6px 18px',
            letterSpacing: isCompactDesktop ? '1.2px' : '2px',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <Link
            to="/"
            onClick={() => setShowDropdown(false)}
            style={{ textDecoration: 'none' }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: isMobile ? '15px' : isCompactDesktop ? '16px' : '18px',
                fontWeight: '800',
                color: '#1E1E1E',
                fontFamily: 'serif',
              }}
            >
              AURA <span style={{ color: '#C86D51' }}>LUXE</span>
            </h2>
          </Link>
        </div>

        {/* RIGHT ICONS */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: isMobile ? '14px' : isCompactDesktop ? '12px' : '18px',
            minWidth: 0,
          }}
        >
          {!isMobile ? (
            <form
              onSubmit={handleSearchSubmit}
              style={{
                display: 'flex',
                alignItems: 'center',
                border: '1px solid #C8C8C8',
                borderRadius: '2px',
                backgroundColor: '#FFFFFF',
                width: isCompactDesktop ? '165px' : '230px',
                minWidth: 0,
                height: '35px',
                padding: '0 8px 0 10px',
                boxSizing: 'border-box',
                gap: '6px',
              }}
            >
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onFocus={() => setShowDropdown(false)}
                placeholder="Search..."
                aria-label="Search"
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: 'none',
                  outline: 'none',
                  backgroundColor: 'transparent',
                  fontSize: '13px',
                  color: '#1E1E1E',
                }}
              />

              <button
                type="submit"
                aria-label="Search"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#1E1E1E"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>

              {searchText && (
                <button
                  type="button"
                  onClick={handleClearAndGoHome}
                  aria-label="Clear search and go to home"
                  title="Clear & Go to Home"
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0 2px',
                    display: 'flex',
                    alignItems: 'center',
                    fontSize: '13px',
                    fontWeight: '800',
                    color: '#555555',
                    lineHeight: 1,
                    flexShrink: 0,
                  }}
                >
                  ✕
                </button>
              )}
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowDropdown(false);
                setMobileSearchOpen((prev) => !prev);
              }}
              aria-label="Search"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                display: 'flex',
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1E1E1E"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
          )}

          {/* USER ACCOUNT */}
          <div ref={userDropdownRef} style={{ position: 'relative', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => {
                if (isAuthenticated) {
                  setShowDropdown((prev) => !prev);
                } else if (onOpenAuthModal) {
                  onOpenAuthModal();
                }
              }}
              aria-label="User Account"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill={isAuthenticated ? '#C86D51' : 'none'}
                stroke={isAuthenticated ? '#C86D51' : '#1E1E1E'}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </button>

            {isAuthenticated && showDropdown && (
              <div
                style={{
                  position: 'absolute',
                  top: '36px',
                  right: 0,
                  width: '180px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #EAE5DC',
                  borderRadius: '8px',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.08)',
                  padding: '8px 0',
                  zIndex: 1100,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setShowDropdown(false);
                    if (onOpenProfile) onOpenProfile();
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 16px',
                    background: 'none',
                    border: 'none',
                    fontSize: '13px',
                    color: '#1E1E1E',
                    cursor: 'pointer',
                    fontWeight: '600',
                  }}
                >
                  My Profile
                </button>
                <div style={{ height: '1px', backgroundColor: '#EAE5DC', margin: '4px 0' }} />
                <button
                  type="button"
                  onClick={() => {
                    setShowDropdown(false);
                    if (handleLogout) handleLogout();
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 16px',
                    background: 'none',
                    border: 'none',
                    fontSize: '13px',
                    color: '#C86D51',
                    cursor: 'pointer',
                    fontWeight: '700',
                  }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* CART */}
          <button
            type="button"
            onClick={() => {
              setShowDropdown(false);
              onOpenCart?.();
            }}
            aria-label="Shopping Cart"
            style={{
              position: 'relative',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              display: 'flex',
              flexShrink: 0,
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#1E1E1E"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span
              style={{
                position: 'absolute',
                top: '-6px',
                right: '-8px',
                backgroundColor: '#1E1E1E',
                color: '#FFFFFF',
                fontSize: '10px',
                fontWeight: '800',
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* MOBILE FLOATING SEARCH BOX */}
      {isMobile && mobileSearchOpen && (
        <form
          onSubmit={handleSearchSubmit}
          style={{
            position: 'absolute',
            top: '74px',
            right: '16px',
            display: 'flex',
            alignItems: 'center',
            border: '1px solid #C8C8C8',
            borderRadius: '2px',
            backgroundColor: '#FFFFFF',
            width: '230px',
            height: '35px',
            padding: '0 8px 0 10px',
            boxSizing: 'border-box',
            gap: '6px',
            boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
            zIndex: 1150,
          }}
        >
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search..."
            aria-label="Search"
            autoFocus
            style={{
              flex: 1,
              minWidth: 0,
              border: 'none',
              outline: 'none',
              backgroundColor: 'transparent',
              fontSize: '13px',
              color: '#1E1E1E',
            }}
          />

          <button
            type="submit"
            aria-label="Search"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#1E1E1E"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>

          {searchText && (
            <button
              type="button"
              onClick={handleClearAndGoHome}
              aria-label="Clear search and go to home"
              title="Clear & Go to Home"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0 2px',
                display: 'flex',
                alignItems: 'center',
                fontSize: '13px',
                fontWeight: '800',
                color: '#555555',
                lineHeight: 1,
              }}
            >
              ✕
            </button>
          )}
        </form>
      )}

      {/* 2. DESKTOP BLACK CATEGORY BAR WITH LINK */}
      {!isMobile && (
        <div
          style={{
            backgroundColor: '#0A0A0A',
            color: '#FFFFFF',
            height: '46px',
            overflow: 'visible',
            boxSizing: 'border-box',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: isCompactDesktop ? '11px' : '28px',
              height: '100%',
              width: '100%',
              padding: isCompactDesktop ? '0 10px' : '0 20px',
              fontSize: isCompactDesktop ? '11px' : '13px',
              fontWeight: '700',
              letterSpacing: isCompactDesktop ? '0.3px' : '0.8px',
              position: 'relative',
              boxSizing: 'border-box',
            }}
          >
            {navLinks.map((link, index) => {
              const hasDropdown = dropdownData[link.name];
              const subcategories = hasDropdown ? dropdownData[link.name] : [];

              return (
                <div
                  key={index}
                  style={{
                    position: 'relative',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    flexShrink: 0,
                    boxSizing: 'border-box',
                  }}
                  onMouseEnter={() => hasDropdown && setActiveDropdown(link.name)}
                  onMouseLeave={() => hasDropdown && setActiveDropdown(null)}
                >
                  <Link
                    to={link.href}
                    onClick={(e) => handleNavClick(e, link)}
                    style={{
                      color: '#FFFFFF',
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      height: '100%',
                      fontWeight: '700',
                      letterSpacing: isCompactDesktop ? '0.3px' : '0.8px',
                      whiteSpace: 'nowrap',
                      boxSizing: 'border-box',
                    }}
                  >
                    {link.name === '' ? 'SALE' : link.name}
                    {hasDropdown && (
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ marginTop: '1px', flexShrink: 0 }}
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    )}
                    {link.badge && (
                      <span
                        style={{
                          backgroundColor: '#E53935',
                          color: '#FFF',
                          fontSize: '10.5px',
                          padding: '2px 7px',
                          borderRadius: '4px',
                          fontWeight: '800',
                          letterSpacing: '0.5px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {link.badge}
                      </span>
                    )}
                  </Link>

                  {hasDropdown && activeDropdown === link.name && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '46px',
                        left: '0',
                        backgroundColor: '#000000',
                        color: '#FFFFFF',
                        boxShadow: '0 12px 30px rgba(0,0,0,0.4)',
                        borderRadius: '0px 0px 8px 8px',
                        padding: '10px 0',
                        minWidth: '210px',
                        zIndex: 1300,
                        border: '1px solid #222222',
                        boxSizing: 'border-box',
                      }}
                    >
                      {subcategories.map((sub, subIdx) => {
                        const subHref = `${link.href}/${sub.toLowerCase().replace(/\s+/g, '-')}`;
                        return (
                          <Link
                            key={subIdx}
                            to={subHref}
                            onClick={() => {
                              setActiveDropdown(null);
                              setShowDropdown(false);
                            }}
                            style={{
                              display: 'block',
                              padding: '10px 20px',
                              color: '#E0E0E0',
                              textDecoration: 'none',
                              fontSize: '13px',
                              fontWeight: '650',
                              letterSpacing: '0.5px',
                              whiteSpace: 'nowrap',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#1A1A1A';
                              e.currentTarget.style.color = '#FFFFFF';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                              e.currentTarget.style.color = '#E0E0E0';
                            }}
                          >
                            {sub}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. ALL-PAGES FREE DELIVERY STRIP RIGHT BELOW NAVBAR */}
      <div
        style={{
          width: '100%',
          backgroundColor: '#060000',
          color: '#FFFFFF',
          textAlign: 'center',
          padding: '7px 14px',
          fontSize: isMobile ? '11px' : '12px',
          fontWeight: '600',
          letterSpacing: '0.5px',
          borderTop: '1px solid #090101f5',
          boxSizing: 'border-box',
        }}
      >
        Local Delivery Free for Orders Above <strong>LKR {formattedFreeThreshold}</strong>
      </div>

      {/* 4. MOBILE SLIDING DRAWER MENU */}
      {isMobile && mobileMenuOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 1200,
            display: 'flex',
          }}
        >
          <div
            style={{
              width: '280px',
              height: '100%',
              backgroundColor: '#FFFFFF',
              padding: '20px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              overflowY: 'auto',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '15px' }}>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '20px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {navLinks.map((link, index) => {
                  const hasDropdown = dropdownData[link.name];
                  const isExpanded = mobileExpanded[link.name];

                  return (
                    <div key={index}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Link
                          to={link.href}
                          onClick={(e) => handleNavClick(e, link)}
                          style={{
                            color: '#1E1E1E',
                            textDecoration: 'none',
                            fontSize: '14px',
                            fontWeight: '700',
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          <span>{link.name === '' ? 'SALE' : link.name}</span>
                        </Link>

                        {hasDropdown && (
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.preventDefault();
                              ev.stopPropagation();
                              toggleMobileSub(link.name);
                            }}
                            aria-label={`Toggle ${link.name} subcategories`}
                            style={{
                              background: 'none',
                              border: 'none',
                              fontSize: '16px',
                              fontWeight: 'bold',
                              padding: '0 8px',
                              cursor: 'pointer',
                              color: '#1E1E1E',
                            }}
                          >
                            {isExpanded ? '▼' : '›'}
                          </button>
                        )}

                        {link.badge && (
                          <span
                            style={{
                              backgroundColor: '#E53935',
                              color: '#FFF',
                              fontSize: '10px',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontWeight: '800',
                              marginLeft: '6px',
                            }}
                          >
                            {link.badge}
                          </span>
                        )}
                      </div>

                      {hasDropdown && isExpanded && (
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            paddingLeft: '16px',
                            marginTop: '8px',
                            borderLeft: '2px solid #C86D51',
                          }}
                        >
                          {dropdownData[link.name].map((sub, subIdx) => {
                            const subHref = `${link.href}/${sub.toLowerCase().replace(/\s+/g, '-')}`;
                            return (
                              <Link
                                key={subIdx}
                                to={subHref}
                                onClick={() => setMobileMenuOpen(false)}
                                style={{
                                  fontSize: '13px',
                                  color: '#555555',
                                  textDecoration: 'none',
                                  fontWeight: '600',
                                  padding: '4px 0',
                                }}
                              >
                                {sub}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                borderTop: '1px solid #EAE5DC',
                paddingTop: '15px',
                fontSize: '12px',
                color: '#555',
              }}
            >
              <p style={{ margin: '0 0 5px 0' }}>Customer Service:</p>
              <a
                href="tel:+94772818202"
                style={{ fontWeight: '700', color: '#1E1E1E', textDecoration: 'none' }}
              >
                +94 (77) 281 8202
              </a>
            </div>
          </div>

          <div style={{ flex: 1 }} onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}
    </header>
  );
}