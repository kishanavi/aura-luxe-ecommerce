// App.jsx
import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import API from './services/api';
import Navbar from './components/Navbar';
import Login from './components/Login';
import ProductList from './components/ProductList';
import ProductDetail from './components/ProductDetail';
import Account from './components/Account';
import Home from './components/Home';
import Footer from './components/Footer';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import Wishlist from './components/Wishlist';
import AddedToWishlistModal from './components/AddedToWishlistModal';
import CartDrawer from './components/CartDrawer';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import StorePromoBanner from './components/StorePromoBanner';
import OrderComplete from './components/OrderComplete';
import OrdersPage from './components/OrdersPage';
import OrderDetailPage from './components/OrderDetailPage';
import LocalDeliveryPage from './components/LocalDeliveryPage';
import ReturnsExchangesPage from './components/ReturnsExchangesPage';
import PrivacyPolicyPage from './components/PrivacyPolicyPage';
import TermsOfServicePage from './components/TermsOfServicePage';

const GUEST_WISHLIST_KEY = 'guest_wishlistItems';
const GUEST_CART_KEY = 'guest_cartItems';

const dispatchWishlistEvent = () => {
  try {
    window.dispatchEvent(new Event('wishlistUpdated'));
  } catch {
    // ignore event errors
  }
};

const getStoredUser = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const savedUser = localStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    return null;
  }
};

const getUserStorageKey = (userObj) => {
  const effectiveUser = userObj || getStoredUser();
  const rawId =
    effectiveUser?._id ||
    effectiveUser?.id ||
    effectiveUser?.email ||
    'default_user';
  return String(rawId).trim().toLowerCase();
};

const getWishlistStorageKey = (userObj) => {
  const token = localStorage.getItem('token');
  const activeUser = userObj || (token ? getStoredUser() : null);
  return activeUser
    ? `user_${getUserStorageKey(activeUser)}_wishlist`
    : GUEST_WISHLIST_KEY;
};

const getCartStorageKey = (userObj) => {
  const token = localStorage.getItem('token');
  const activeUser = userObj || (token ? getStoredUser() : null);
  return activeUser
    ? `user_${getUserStorageKey(activeUser)}_cart`
    : GUEST_CART_KEY;
};

const readJsonArray = (key) => {
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const sanitizeImageForStorage = (img) => {
  if (typeof img === 'string' && img.startsWith('data:image/')) {
    return '';
  }
  return img || '';
};

const writeSafeWishlist = (key, items) => {
  if (!key) return;
  try {
    const storageSafeWishlist = (items || []).map((item) => ({
      ...item,
      image: sanitizeImageForStorage(item.image),
    }));
    localStorage.setItem(key, JSON.stringify(storageSafeWishlist));
  } catch (err) {
    console.warn('localStorage error for wishlist:', err);
  }
};

const writeSafeCart = (key, items) => {
  if (!key) return;
  try {
    const storageSafeCart = (items || []).map((item) => ({
      ...item,
      image: sanitizeImageForStorage(item.image),
    }));
    localStorage.setItem(key, JSON.stringify(storageSafeCart));
  } catch (err) {
    console.warn('localStorage error for cart:', err);
  }
};

const ProtectedAdminRoute = ({ element }) => {
  const isAdminAuthenticated = sessionStorage.getItem('isAdminAuthenticated');
  return isAdminAuthenticated ? element : <Navigate to="/admin/login" replace />;
};

const GuestGuard = ({ isAuthenticated, onRequireAuth, element }) => {
  if (!isAuthenticated) {
    setTimeout(() => {
      if (typeof onRequireAuth === 'function') {
        onRequireAuth();
      }
    }, 0);
    return <Navigate to="/" replace />;
  }
  return element;
};

function App() {
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());

  const isAuthenticated = Boolean(
    localStorage.getItem('token') && (currentUser || getStoredUser())
  );

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [wishlistModalProduct, setWishlistModalProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileScreen, setIsMobileScreen] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  const closedViaBackRef = useRef(false);
  const isInitialMountRef = useRef(true);

  const [allProducts, setAllProducts] = useState([]);

  const [wishlistItems, setWishlistItems] = useState(() => {
    const key = getWishlistStorageKey(null);
    return readJsonArray(key);
  });

  const [cartItems, setCartItems] = useState(() => {
    const key = getCartStorageKey(null);
    return readJsonArray(key);
  });

  const getCartEntryKey = (entry) =>
    `${entry.productId || entry._id}_${entry.colorName || entry.selectedColor || 'Default'}_${entry.size || entry.selectedSize || 'M'}`;

  const getWishlistItemUniqueKey = (item) => {
    const prodId = item.productId || item._id || 'item';
    const hasOpts = Boolean(item.hasSelectedOptions);
    const optPart = hasOpts
      ? `${item.selectedColor || 'Default'}_${item.selectedSize || 'M'}`
      : 'no-options';
    return item.wishlistKey || `${prodId}_${optPart}`;
  };

  const mergeWishlistItems = (existingList, incomingList) => {
    const map = new Map();
    [...(existingList || []), ...(incomingList || [])].forEach((item) => {
      const key = getWishlistItemUniqueKey(item);
      if (!map.has(key)) {
        map.set(key, { ...item, wishlistKey: key });
      }
    });
    return Array.from(map.values());
  };

  const mergeCartItems = (existingList, incomingList) => {
    const copy = [...(existingList || [])];
    (incomingList || []).forEach((inc) => {
      const key = getCartEntryKey(inc);
      const idx = copy.findIndex((c) => getCartEntryKey(c) === key);
      const incQty = Number(inc.quantity) || 1;
      if (idx > -1) {
        copy[idx] = {
          ...copy[idx],
          quantity: (Number(copy[idx].quantity) || 1) + incQty,
        };
      } else {
        copy.push({ ...inc, cartKey: inc.cartKey || key, quantity: incQty });
      }
    });
    return copy;
  };

  useEffect(() => {
    const handleResize = () => {
      setIsMobileScreen(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!isCartOpen) return;

    closedViaBackRef.current = false;
    window.history.pushState({ cartDrawerOpen: true }, '');

    const handlePopState = () => {
      closedViaBackRef.current = true;
      setIsCartOpen(false);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (!closedViaBackRef.current && window.history.state?.cartDrawerOpen) {
        window.history.back();
      }
    };
  }, [isCartOpen]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await API.get('/products/get');
        setAllProducts(res.data);
      } catch (err) {
        console.error('Error fetching products from database:', err);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    const activeUser = isAuthenticated ? currentUser || getStoredUser() : null;
    const wishlistKey = getWishlistStorageKey(activeUser);
    const cartKey = getCartStorageKey(activeUser);

    writeSafeWishlist(wishlistKey, wishlistItems);
    writeSafeCart(cartKey, cartItems);
    dispatchWishlistEvent();
  }, [wishlistItems, cartItems, isAuthenticated, currentUser]);

  const handleAddToCart = (payload, openDrawer = true) => {
    const colorName = payload.colorName || payload.selectedColor || 'Default';
    const size = payload.size || payload.selectedSize || 'M';
    const qtyToAdd = Number(payload.quantity) > 0 ? Number(payload.quantity) : 1;

    const cartEntry = {
      productId: payload.productId || payload._id,
      cartKey: `${payload.productId || payload._id}_${colorName}_${size}`,
      name: payload.name,
      price: payload.price,
      salePrice: payload.salePrice,
      isOnSale: Boolean(payload.isOnSale),
      image: payload.image || '',
      colorName,
      size,
      quantity: qtyToAdd,
    };

    setCartItems((prev) => {
      const targetKey = getCartEntryKey(cartEntry);
      const idx = prev.findIndex((c) => getCartEntryKey(c) === targetKey);
      const nextList =
        idx > -1
          ? prev.map((c, i) =>
              i === idx
                ? { ...c, quantity: (Number(c.quantity) || 1) + qtyToAdd }
                : c
            )
          : [...prev, cartEntry];

      const activeUser = localStorage.getItem('token')
        ? currentUser || getStoredUser()
        : null;
      writeSafeCart(getCartStorageKey(activeUser), nextList);
      return nextList;
    });

    if (openDrawer) {
      setIsCartOpen(true);
    }
  };

  const handleUpdateCartQuantity = (targetItem, delta) => {
    const targetKey = getCartEntryKey(targetItem);
    setCartItems((prev) => {
      const nextList = prev
        .map((c) => {
          if (getCartEntryKey(c) !== targetKey) return c;
          const nextQty = (Number(c.quantity) || 1) + delta;
          return nextQty > 0 ? { ...c, quantity: nextQty } : null;
        })
        .filter(Boolean);

      const activeUser = localStorage.getItem('token')
        ? currentUser || getStoredUser()
        : null;
      writeSafeCart(getCartStorageKey(activeUser), nextList);
      return nextList;
    });
  };

  const handleRemoveFromCart = (targetItem) => {
    const targetKey = getCartEntryKey(targetItem);
    setCartItems((prev) => {
      const nextList = prev.filter((c) => getCartEntryKey(c) !== targetKey);
      const activeUser = localStorage.getItem('token')
        ? currentUser || getStoredUser()
        : null;
      writeSafeCart(getCartStorageKey(activeUser), nextList);
      return nextList;
    });
  };

  const handleClearCart = () => {
    setCartItems([]);
    const activeUser = localStorage.getItem('token')
      ? currentUser || getStoredUser()
      : null;
    writeSafeCart(getCartStorageKey(activeUser), []);
  };

  const handleToggleWishlist = (payload) => {
    const prodId = payload.productId || payload._id;
    if (!prodId) return;

    const hasOpts = Boolean(payload.hasSelectedOptions);
    const optionPart = hasOpts
      ? `${payload.selectedColor || 'Default'}_${payload.selectedSize || 'M'}`
      : 'no-options';
    const key = payload.wishlistKey || `${prodId}_${optionPart}`;

    const exists = wishlistItems.some((item) => item.wishlistKey === key);

    if (exists) {
      setWishlistItems((prev) => {
        const nextList = prev.filter((item) => item.wishlistKey !== key);
        const activeUser = localStorage.getItem('token')
          ? currentUser || getStoredUser()
          : null;
        writeSafeWishlist(getWishlistStorageKey(activeUser), nextList);
        dispatchWishlistEvent();
        return nextList;
      });
      return;
    }

    const newEntry = {
      productId: prodId,
      wishlistKey: key,
      name: payload.name,
      price: payload.price,
      salePrice: payload.salePrice,
      isOnSale: payload.isOnSale,
      category: payload.category,
      subCategory: payload.subCategory,
      image: payload.image,
      hasSelectedOptions: hasOpts,
      selectedSize: hasOpts ? payload.selectedSize || 'M' : null,
      selectedColor: hasOpts ? payload.selectedColor || 'Default' : null,
      quantity: payload.quantity || 1,
    };

    setWishlistItems((prev) => {
      const filtered = hasOpts
        ? prev.filter(
            (item) =>
              !(
                String(item.productId || item._id) === String(prodId) &&
                !item.hasSelectedOptions
              )
          )
        : prev;
      const nextList = [...filtered, newEntry];
      const activeUser = localStorage.getItem('token')
        ? currentUser || getStoredUser()
        : null;
      writeSafeWishlist(getWishlistStorageKey(activeUser), nextList);
      dispatchWishlistEvent();
      return nextList;
    });

    setWishlistModalProduct(newEntry);
  };

  const handleRemoveFromWishlist = (targetItem) => {
    const targetKey = getWishlistItemUniqueKey(targetItem);
    setWishlistItems((prev) => {
      const nextList = prev.filter(
        (item) => getWishlistItemUniqueKey(item) !== targetKey
      );
      const activeUser = localStorage.getItem('token')
        ? currentUser || getStoredUser()
        : null;
      writeSafeWishlist(getWishlistStorageKey(activeUser), nextList);
      dispatchWishlistEvent();
      return nextList;
    });
  };

  const handleUpdateWishlistItem = (updatedItem) => {
    const targetKey = getWishlistItemUniqueKey(updatedItem);
    setWishlistItems((prev) => {
      const nextList = prev.map((item) =>
        getWishlistItemUniqueKey(item) === targetKey ? updatedItem : item
      );
      const activeUser = localStorage.getItem('token')
        ? currentUser || getStoredUser()
        : null;
      writeSafeWishlist(getWishlistStorageKey(activeUser), nextList);
      dispatchWishlistEvent();
      return nextList;
    });
  };

  const handleMoveToCart = (item) => {
    handleAddToCart(
      {
        productId: item.productId || item._id,
        name: item.name,
        price: item.price,
        salePrice: item.salePrice,
        isOnSale: item.isOnSale,
        image: item.image,
        colorName: item.selectedColor || 'Default',
        size: item.selectedSize || 'M',
        quantity: item.quantity || 1,
      },
      true
    );
    handleRemoveFromWishlist(item);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem(GUEST_WISHLIST_KEY);
    localStorage.removeItem(GUEST_CART_KEY);
    setCurrentUser(null);
    setWishlistItems([]);
    setCartItems([]);
    dispatchWishlistEvent();
    window.location.href = '/';
  };

  const handleLoginSuccess = (authMeta = {}) => {
    const userObj = authMeta.user || getStoredUser();

    if (userObj) {
      try {
        localStorage.setItem('user', JSON.stringify(userObj));
      } catch {
        // ignore
      }
    }

    const userWishlistKey = `user_${getUserStorageKey(userObj)}_wishlist`;
    const userCartKey = `user_${getUserStorageKey(userObj)}_cart`;

    const existingUserWishlist = readJsonArray(userWishlistKey);
    const existingUserCart = readJsonArray(userCartKey);

    const guestWishlist = readJsonArray(GUEST_WISHLIST_KEY);
    const guestCart = readJsonArray(GUEST_CART_KEY);

    const mergedWishlist = mergeWishlistItems(
      existingUserWishlist,
      mergeWishlistItems(guestWishlist, wishlistItems)
    );
    const mergedCart = mergeCartItems(
      existingUserCart,
      mergeCartItems(guestCart, cartItems)
    );

    writeSafeWishlist(userWishlistKey, mergedWishlist);
    writeSafeCart(userCartKey, mergedCart);

    localStorage.removeItem(GUEST_WISHLIST_KEY);
    localStorage.removeItem(GUEST_CART_KEY);

    setWishlistItems(mergedWishlist);
    setCartItems(mergedCart);
    setCurrentUser(userObj);
    setIsAuthModalOpen(false);
    dispatchWishlistEvent();
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth') === 'open') {
      setIsAuthModalOpen(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const topSpace = isMobileScreen ? '100px' : '146px';

  const sharedListProps = {
    products: allProducts,
    wishlistItems,
    onToggleWishlist: handleToggleWishlist,
  };

  return (
    <Router>
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin/dashboard"
          element={<ProtectedAdminRoute element={<AdminDashboard />} />}
        />

        <Route
          path="/*"
          element={
            <div
              style={{
                width: '100%',
                minHeight: '100vh',
                backgroundColor: '#FAF8F5',
                margin: 0,
                padding: 0,
                overflowX: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <Navbar
                isAuthenticated={isAuthenticated}
                onOpenAuthModal={() => setIsAuthModalOpen(true)}
                handleLogout={handleLogout}
                onOpenProfile={() => {
                  window.location.href = '/account';
                }}
                wishlistCount={wishlistItems.length}
                cartCount={cartItems.reduce(
                  (sum, c) => sum + (Number(c.quantity) || 1),
                  0
                )}
                onOpenCart={() => setIsCartOpen(true)}
              />

              <div style={{ flex: 1 }}>
                <Routes>
                  <Route
                    path="/"
                    element={
                      <div style={{ marginTop: topSpace, width: '100%' }}>
                        <StorePromoBanner />
                        <Home
                          products={allProducts}
                          wishlistItems={wishlistItems}
                          onToggleWishlist={handleToggleWishlist}
                        />
                      </div>
                    }
                  />
                  <Route
                    path="/search"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList
                          {...sharedListProps}
                          category=""
                          isSearchPage={true}
                        />
                      </div>
                    }
                  />
                  <Route
                    path="/new-arrivals"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="New Arrivals" />
                      </div>
                    }
                  />
                  <Route
                    path="/men"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="Men" />
                      </div>
                    }
                  />
                  <Route
                    path="/orders"
                    element={
                      <div style={{ marginTop: topSpace }}>
                        <OrdersPage />
                      </div>
                    }
                  />
                  <Route
                    path="/orders/:orderId"
                    element={
                      <div style={{ marginTop: topSpace }}>
                        <OrderDetailPage />
                      </div>
                    }
                  />
                  <Route
                    path="/men/:subcategory"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="Men" />
                      </div>
                    }
                  />
                  <Route
                    path="/women"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="Women" />
                      </div>
                    }
                  />
                  <Route
                    path="/women/:subcategory"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="Women" />
                      </div>
                    }
                  />
                  <Route
                    path="/casual-wear"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="Casual Wear" />
                      </div>
                    }
                  />
                  <Route
                    path="/accessories"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="Accessories" />
                      </div>
                    }
                  />
                  <Route
                    path="/accessories/:subcategory"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="Accessories" />
                      </div>
                    }
                  />
                  <Route
                    path="/slippers"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="Slippers" />
                      </div>
                    }
                  />
                  <Route
                    path="/slippers/:subcategory"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} category="Slippers" />
                      </div>
                    }
                  />
                  <Route
                    path="/vouchers"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <h2>Vouchers Page</h2>
                      </div>
                    }
                  />
                  <Route
                    path="/sale"
                    element={
                      <div
                        style={{
                          padding: isMobileScreen ? '16px' : '24px 40px',
                          marginTop: topSpace,
                        }}
                      >
                        <ProductList {...sharedListProps} sale={true} />
                      </div>
                    }
                  />
                  <Route
                    path="/wishlist"
                    element={
                      <div style={{ marginTop: topSpace }}>
                        <Wishlist
                          wishlistItems={wishlistItems}
                          onRemoveFromWishlist={handleRemoveFromWishlist}
                          onMoveToCart={handleMoveToCart}
                          onUpdateWishlistItem={handleUpdateWishlistItem}
                          isAuthenticated={isAuthenticated}
                          onOpenAuthModal={() => setIsAuthModalOpen(true)}
                          allProducts={allProducts}
                        />
                      </div>
                    }
                  />
                  <Route
                    path="/cart"
                    element={
                      <GuestGuard
                        isAuthenticated={isAuthenticated}
                        onRequireAuth={() => setIsAuthModalOpen(true)}
                        element={
                          <div style={{ marginTop: topSpace }}>
                            <Cart
                              cartItems={cartItems}
                              onUpdateQuantity={handleUpdateCartQuantity}
                              onRemoveItem={handleRemoveFromCart}
                              allProducts={allProducts}
                              isAuthenticated={isAuthenticated}
                              onRequireAuth={() => setIsAuthModalOpen(true)}
                            />
                          </div>
                        }
                      />
                    }
                  />
                  <Route
                    path="/checkout"
                    element={
                      <GuestGuard
                        isAuthenticated={isAuthenticated}
                        onRequireAuth={() => setIsAuthModalOpen(true)}
                        element={
                          <div style={{ marginTop: topSpace }}>
                            <Checkout
                              cartItems={cartItems}
                              allProducts={allProducts}
                              onClearCart={handleClearCart}
                              isAuthenticated={isAuthenticated}
                              onRequireAuth={() => setIsAuthModalOpen(true)}
                            />
                          </div>
                        }
                      />
                    }
                  />
                  <Route
                    path="/order-complete"
                    element={
                      <GuestGuard
                        isAuthenticated={isAuthenticated}
                        onRequireAuth={() => setIsAuthModalOpen(true)}
                        element={
                          <div style={{ marginTop: topSpace }}>
                            <OrderComplete
                              allProducts={allProducts}
                              onClearCart={handleClearCart}
                              isAuthenticated={isAuthenticated}
                              onRequireAuth={() => setIsAuthModalOpen(true)}
                            />
                          </div>
                        }
                      />
                    }
                  />
                  <Route
                    path="/category/shirts"
                    element={
                      <div style={{ marginTop: topSpace }}>
                        <ProductList {...sharedListProps} category="Shirts" />
                      </div>
                    }
                  />
                  <Route
                    path="/category/crop-tops"
                    element={
                      <div style={{ marginTop: topSpace }}>
                        <ProductList {...sharedListProps} category="Crop Tops" />
                      </div>
                    }
                  />
                  <Route
                    path="/product/:id"
                    element={
                      <div style={{ marginTop: topSpace }}>
                        <ProductDetail
                          products={allProducts}
                          wishlistItems={wishlistItems}
                          onToggleWishlist={handleToggleWishlist}
                          onAddToCart={handleAddToCart}
                        />
                      </div>
                    }
                  />
                  <Route
                    path="/account"
                    element={
                      <div style={{ width: '100%', marginTop: topSpace }}>
                        <Account
                          handleLogout={handleLogout}
                          onOpenAuthModal={() => setIsAuthModalOpen(true)}
                          wishlistItems={wishlistItems}
                          onRemoveFromWishlist={handleRemoveFromWishlist}
                        />
                      </div>
                    }
                  />
                  <Route path="/delivery-info" element={<div style={{ marginTop: topSpace }}><LocalDeliveryPage /></div>} />
                  <Route path="/returns-exchanges" element={<div style={{ marginTop: topSpace }}><ReturnsExchangesPage /></div>} />
                  <Route path="/privacy-policy" element={<div style={{ marginTop: topSpace }}><PrivacyPolicyPage /></div>} />
                  <Route path="/terms-of-service" element={<div style={{ marginTop: topSpace }}><TermsOfServicePage /></div>} />
                </Routes>
              </div>

              <Footer />

              <CartDrawer
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                cartItems={cartItems}
                onUpdateQuantity={handleUpdateCartQuantity}
                onRemoveItem={handleRemoveFromCart}
                allProducts={allProducts}
                isAuthenticated={isAuthenticated}
                onRequireAuth={() => {
                  setIsCartOpen(false);
                  setIsAuthModalOpen(true);
                }}
              />

              <AddedToWishlistModal
                item={wishlistModalProduct}
                onClose={() => setWishlistModalProduct(null)}
              />

              {isAuthModalOpen && !isAuthenticated && (
                <Login
                  onLoginSuccess={handleLoginSuccess}
                  onClose={() => setIsAuthModalOpen(false)}
                />
              )}
            </div>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;