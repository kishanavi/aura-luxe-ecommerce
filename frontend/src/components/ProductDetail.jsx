// components/ProductDetail.jsx
import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';

const LETTER_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const NUMBER_SIZES = ['30', '32', '34', '36', '38', '40'];

const isNumberSizeProduct = (prod) => {
  if (!prod) return false;
  const sub = String(prod.subCategory || '').toLowerCase();
  const prodName = String(prod.name || '').toLowerCase();

  // Dress, Frock, Top, Shirt, Hoodie போன்றவை வந்தால் Letter size தான்
  const isUpperOrDress =
    sub.includes('dress') ||
    sub.includes('frock') ||
    sub.includes('top') ||
    sub.includes('shirt') ||
    sub.includes('hoodie') ||
    sub.includes('skirt') ||
    sub.includes('blouse') ||
    sub.includes('body suit') ||
    prodName.includes('dress') ||
    prodName.includes('frock') ||
    prodName.includes('top') ||
    prodName.includes('shirt') ||
    prodName.includes('hoodie');

  if (isUpperOrDress) return false;

  return (
    sub.includes('denim') ||
    sub.includes('trouser') ||
    sub.includes('pant') ||
    sub.includes('jean') ||
    sub.includes('short') ||
    prodName.includes('denim') ||
    prodName.includes('trouser') ||
    prodName.includes('pant') ||
    prodName.includes('jean') ||
    prodName.includes('short')
  );
};

const getProductAvailableSizes = (prod) => {
  if (!prod) return LETTER_SIZES;

  const useNumberSizes = isNumberSizeProduct(prod);
  const validSet = useNumberSizes ? NUMBER_SIZES : LETTER_SIZES;
  const keys = [];

  if (Array.isArray(prod.colors)) {
    prod.colors.forEach((col) => {
      if (col.sizes && !Array.isArray(col.sizes) && typeof col.sizes === 'object') {
        Object.keys(col.sizes).forEach((k) => {
          const normalizedKey = useNumberSizes ? String(k) : String(k).toUpperCase();
          if (validSet.includes(normalizedKey) && !keys.includes(normalizedKey)) {
            keys.push(normalizedKey);
          }
        });
      }
    });
  }

  // Database-இல் sizes keys இருந்தால் அவற்றை வரிசையாகக் காட்டும்; இல்லையென்றால் default validSet காட்டும்
  if (keys.length > 0) {
    return validSet.filter((sz) => keys.includes(sz));
  }

  return validSet;
};

export default function ProductDetail({
  products = [],
  wishlistItems = [],
  onToggleWishlist,
  onAddToCart,
}) {
  const { id } = useParams();
  const navigate = useNavigate();

  const product = products.find((p) => p._id === id || p.id === id);
  const productSizes = getProductAvailableSizes(product);

  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [selectedSize, setSelectedSize] = useState(productSizes[0] || 'S');
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [hasUserSelectedOption, setHasUserSelectedOption] = useState(false);
  const [previewImg, setPreviewImg] = useState('');
  const [previewPos, setPreviewPos] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isZoomed, setIsZoomed] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = windowWidth < 640;
  const isMidSize = windowWidth >= 640 && windowWidth < 1100;

  // ஒவ்வொரு கலரிலும் உள்ள எல்லாப் போட்டோக்களையும் [{ url, posX, posY, colorIdx, colorName }] வடிவில் எடுக்கும் helper
  const getColorPhotos = (colorObj, colorIdx = 0) => {
    if (!colorObj) return [];
    const fallbackX = colorObj.posX ?? 50;
    const fallbackY = colorObj.posY ?? 0;

    if (Array.isArray(colorObj.images) && colorObj.images.length > 0) {
      return colorObj.images
        .map((item) => {
          if (typeof item === 'string') {
            return {
              url: item,
              posX: fallbackX,
              posY: fallbackY,
              colorIdx,
              colorName: colorObj.colorName || 'Default',
            };
          }
          return {
            url: item.url || item.image || '',
            posX: item.posX ?? fallbackX,
            posY: item.posY ?? fallbackY,
            colorIdx,
            colorName: colorObj.colorName || 'Default',
          };
        })
        .filter((ph) => Boolean(ph.url));
    }

    if (colorObj.image) {
      return [
        {
          url: colorObj.image,
          posX: fallbackX,
          posY: fallbackY,
          colorIdx,
          colorName: colorObj.colorName || 'Default',
        },
      ];
    }

    return [];
  };

  const checkStockAvailability = (colorObj, size) => {
    if (!colorObj) return false;

    if (colorObj.sizes && !Array.isArray(colorObj.sizes) && typeof colorObj.sizes === 'object') {
      const sizeKey = Object.keys(colorObj.sizes).find(
        (k) => String(k).toUpperCase() === String(size).toUpperCase()
      );
      if (sizeKey !== undefined) {
        return Number(colorObj.sizes[sizeKey]) > 0;
      }
    }

    if (Array.isArray(colorObj.sizes)) {
      const foundSize = colorObj.sizes.find(
        (s) => String(s.size || s.name || '').toUpperCase() === String(size).toUpperCase()
      );
      if (foundSize) {
        const qty = foundSize.stock ?? foundSize.quantity ?? foundSize.qty ?? 0;
        return Number(qty) > 0;
      }
    }

    if (Array.isArray(product?.variants)) {
      const variant = product.variants.find(
        (v) =>
          (v.color === colorObj.colorName || v.colorName === colorObj.colorName) &&
          String(v.size || '').toUpperCase() === String(size).toUpperCase()
      );
      if (variant) {
        const qty = variant.stock ?? variant.quantity ?? 0;
        return Number(qty) > 0;
      }
    }

    if (colorObj.stock !== undefined) return Number(colorObj.stock) > 0;
    if (colorObj.quantity !== undefined) return Number(colorObj.quantity) > 0;

    return true;
  };

  // எல்லா கலர்கள் மற்றும் எல்லா சைஸ்களிலும் மொத்த ஸ்டாக் எவ்வளவு என்று கணக்கிடும் ஃபங்ஷன்
  const getTotalProductStock = (prod) => {
    if (!prod) return 0;

    if (Array.isArray(prod.colors) && prod.colors.length > 0) {
      return prod.colors.reduce((total, col) => {
        if (col.sizes && !Array.isArray(col.sizes) && typeof col.sizes === 'object') {
          const sizeSum = Object.values(col.sizes).reduce(
            (sum, qty) => sum + (Number(qty) || 0),
            0
          );
          return total + sizeSum;
        }
        if (Array.isArray(col.sizes)) {
          const sizeSum = col.sizes.reduce(
            (sum, s) => sum + (Number(s.stock ?? s.quantity ?? s.qty ?? 0) || 0),
            0
          );
          return total + sizeSum;
        }
        return total + (Number(col.stock ?? col.quantity ?? 0) || 0);
      }, 0);
    }

    if (Array.isArray(prod.variants) && prod.variants.length > 0) {
      return prod.variants.reduce(
        (sum, v) => sum + (Number(v.stock ?? v.quantity ?? 0) || 0),
        0
      );
    }

    return Number(prod.stock ?? prod.quantity ?? 0) || 0;
  };

  const isFullyOutOfStock = product ? getTotalProductStock(product) === 0 : false;

  const hasAnyColorForSelectedSize =
    Array.isArray(product?.colors) && product.colors.length > 0
      ? product.colors.some((col) => checkStockAvailability(col, selectedSize))
      : !isFullyOutOfStock;

  const isCurrentSelectionAvailable =
    Array.isArray(product?.colors) && product.colors.length > 0
      ? checkStockAvailability(product.colors[selectedColorIdx], selectedSize)
      : !isFullyOutOfStock;

  const isAddToCartDisabled =
    isFullyOutOfStock || !hasAnyColorForSelectedSize || !isCurrentSelectionAvailable;

  useEffect(() => {
    if (product && product.colors && product.colors.length > 0) {
      const currentColor = product.colors[selectedColorIdx];
      if (!checkStockAvailability(currentColor, selectedSize)) {
        const firstAvailableIdx = product.colors.findIndex((col) =>
          checkStockAvailability(col, selectedSize)
        );
        if (firstAvailableIdx !== -1) {
          const nextCol = product.colors[firstAvailableIdx];
          const nextPhotos = getColorPhotos(nextCol, firstAvailableIdx);
          setSelectedColorIdx(firstAvailableIdx);
          setPreviewImg(nextPhotos[0]?.url || nextCol.image || '');
          setPreviewPos(
            nextPhotos[0] ? { posX: nextPhotos[0].posX, posY: nextPhotos[0].posY } : null
          );
        }
      }
    }
  }, [selectedSize, product]);

  useEffect(() => {
    if (product) {
      const sizes = getProductAvailableSizes(product);
      const firstCol = product.colors && product.colors[0];
      const firstPhotos = firstCol ? getColorPhotos(firstCol, 0) : [];
      const initialImg =
        firstPhotos[0]?.url ||
        firstCol?.image ||
        (product.images && product.images[0]) ||
        product.image ||
        '';

      let defaultSize = sizes[0] || 'S';
      if (Array.isArray(product.colors)) {
        const availableSz = sizes.find((sz) =>
          product.colors.some((col) => checkStockAvailability(col, sz))
        );
        if (availableSz) defaultSize = availableSz;
      }

      setSelectedSize(defaultSize);
      setSelectedColorIdx(0);
      setHasUserSelectedOption(false);
      setPreviewImg(initialImg);
      setPreviewPos(
        firstPhotos[0] ? { posX: firstPhotos[0].posX, posY: firstPhotos[0].posY } : null
      );
    }
  }, [product]);

  if (!product) {
    return (
      <div style={{ padding: '80px', textAlign: 'center', fontFamily: 'sans-serif' }}>
        <h2 style={{ fontSize: '22px', color: '#1E1E1E', marginBottom: '10px' }}>
          Product Not Found
        </h2>
        <button
          type="button"
          onClick={() => navigate(-1)}
          style={{
            padding: '10px 20px',
            backgroundColor: '#1E1E1E',
            color: '#FFF',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          Go Back
        </button>
      </div>
    );
  }

  const colorsList = product.colors || [];
  const currentVariant = colorsList[selectedColorIdx] || colorsList[0] || {};
  const currentPhotos = getColorPhotos(currentVariant, selectedColorIdx);

  const thumbnailPhotos = (() => {
    const allPhotos = [];
    const seenUrls = new Set();

    currentPhotos.forEach((ph) => {
      if (ph.url && !seenUrls.has(ph.url)) {
        seenUrls.add(ph.url);
        allPhotos.push(ph);
      }
    });

    colorsList.forEach((col, cIdx) => {
      if (cIdx === selectedColorIdx) return;
      getColorPhotos(col, cIdx).forEach((ph) => {
        if (ph.url && !seenUrls.has(ph.url)) {
          seenUrls.add(ph.url);
          allPhotos.push(ph);
        }
      });
    });

    if (Array.isArray(product.images)) {
      product.images.forEach((imgUrl) => {
        const urlStr =
          typeof imgUrl === 'string' ? imgUrl : imgUrl?.url || imgUrl?.image || '';
        if (urlStr && !seenUrls.has(urlStr)) {
          seenUrls.add(urlStr);
          allPhotos.push({
            url: urlStr,
            posX: currentVariant.posX ?? 50,
            posY: currentVariant.posY ?? 0,
            colorIdx: selectedColorIdx,
            colorName: currentVariant.colorName || 'Default',
          });
        }
      });
    }

    return allPhotos;
  })();

  const displayedImage =
    previewImg ||
    currentPhotos[0]?.url ||
    currentVariant.image ||
    (product.images && product.images[0]) ||
    product.image ||
    'https://via.placeholder.com/500';

  const matchedPhotoObj =
    previewPos ||
    thumbnailPhotos.find((ph) => ph.url === displayedImage) ||
    currentPhotos[0] ||
    null;

  const currentPosX = matchedPhotoObj?.posX ?? currentVariant.posX ?? 50;
  const currentPosY = matchedPhotoObj?.posY ?? currentVariant.posY ?? 0;

  const categorySlug = product.category
    ? `/${String(product.category).trim().toLowerCase().replace(/\s+/g, '-')}`
    : '/new-arrivals';

  const subCategorySlug = product.subCategory
    ? `${categorySlug}/${String(product.subCategory).trim().toLowerCase().replace(/\s+/g, '-')}`
    : null;

  const prodId = product._id || product.id;
  const activeColorName = currentVariant.colorName || 'Default';
  const currentWishlistKey = `${prodId}_${
    hasUserSelectedOption ? `${activeColorName}_${selectedSize}` : 'no-options'
  }`;

  const isWishlisted = Array.isArray(wishlistItems)
    ? wishlistItems.some((item) => item.wishlistKey === currentWishlistKey)
    : false;

  const handleWishlistClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (typeof onToggleWishlist !== 'function') return;

    const mainImage =
      currentPhotos[0]?.url ||
      currentVariant.image ||
      (product.images && product.images[0]) ||
      product.image ||
      '';

    onToggleWishlist({
      productId: prodId,
      name: product.name,
      price: product.price,
      salePrice: product.salePrice,
      isOnSale: product.isOnSale,
      description: product.description,
      category: product.category,
      subCategory: product.subCategory,
      image: hasUserSelectedOption ? displayedImage : mainImage,
      hasSelectedOptions: hasUserSelectedOption,
      selectedSize: hasUserSelectedOption ? selectedSize : null,
      selectedColor: hasUserSelectedOption ? activeColorName : null,
      availableSizes: productSizes,
      colors: colorsList,
      quantity,
    });
  };

  const handleMouseMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setMousePos({ x, y });
  };

  return (
    <div
      style={{
        backgroundColor: '#FAF8F5',
        minHeight: '100vh',
        padding: isMobile ? '18px 12px 40px' : isMidSize ? '28px 18px 50px' : '40px 20px',
        fontFamily: 'sans-serif',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          backgroundColor: '#FFFFFF',
          padding: isMobile ? '18px 14px' : isMidSize ? '26px 24px' : '45px',
          borderRadius: '16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
          boxSizing: 'border-box',
        }}
      >
        {/* Clickable Breadcrumb */}
        <div
          style={{
            fontSize: '13px',
            color: '#666',
            marginBottom: isMobile ? '18px' : '30px',
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          <Link
            to="/"
            style={{ color: '#666', textDecoration: 'none' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#1E1E1E';
              e.currentTarget.style.textDecoration = 'underline';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#666';
              e.currentTarget.style.textDecoration = 'none';
            }}
          >
            Home
          </Link>
          <span>/</span>
          <Link
            to={categorySlug}
            style={{ color: '#666', textDecoration: 'none' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#1E1E1E';
              e.currentTarget.style.textDecoration = 'underline';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#666';
              e.currentTarget.style.textDecoration = 'none';
            }}
          >
            {product.category || 'Collection'}
          </Link>
          {product.subCategory && subCategorySlug && (
            <>
              <span>/</span>
              <Link
                to={subCategorySlug}
                style={{ color: '#666', textDecoration: 'none' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#1E1E1E';
                  e.currentTarget.style.textDecoration = 'underline';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#666';
                  e.currentTarget.style.textDecoration = 'none';
                }}
              >
                {product.subCategory}
              </Link>
            </>
          )}
          <span>/</span>
          <span style={{ color: '#1E1E1E', fontWeight: '600' }}>{product.name}</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile
              ? 'minmax(0, 1fr)'
              : isMidSize
              ? 'minmax(0, 1fr) minmax(0, 1fr)'
              : 'minmax(0, 480px) minmax(0, 1fr)',
            gap: isMobile ? '24px' : isMidSize ? '28px' : '60px',
            alignItems: 'start',
          }}
        >
          {/* இடதுபக்க படம் - 3:4 Fixed Ratio Standard Frame (Customer View) */}
          <div
            style={{
              width: '100%',
              maxWidth: '480px',
              justifySelf: isMobile ? 'center' : 'stretch',
              minWidth: 0,
            }}
          >
            <div
              onMouseEnter={() => setIsZoomed(true)}
              onMouseLeave={() => setIsZoomed(false)}
              onMouseMove={handleMouseMove}
              style={{
                width: '100%',
                aspectRatio: '3 / 4',
                backgroundColor: '#FAF8F5',
                borderRadius: '12px',
                overflow: 'hidden',
                position: 'relative',
                cursor: 'zoom-in',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isFullyOutOfStock && (
                <span
                  style={{
                    position: 'absolute',
                    top: '14px',
                    left: '14px',
                    backgroundColor: '#DC2626',
                    color: '#FFFFFF',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: '800',
                    letterSpacing: '0.5px',
                    zIndex: 10,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  }}
                >
                  OUT OF STOCK
                </span>
              )}

              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: '14px',
                  right: '14px',
                  zIndex: 10,
                  pointerEvents: 'none',
                  opacity: isZoomed ? 0.45 : 0.9,
                  filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.45))',
                  transition: 'opacity 0.2s ease',
                }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="7.5" />
                  <line x1="21" y1="21" x2="16.4" y2="16.4" />
                </svg>
              </div>

              <img
                src={displayedImage}
                alt={product.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: `${currentPosX}% ${currentPosY}%`,
                  transform: isZoomed ? 'scale(1.8)' : 'scale(1)',
                  transformOrigin: `${mousePos.x}% ${mousePos.y}%`,
                  transition: isZoomed ? 'none' : 'transform 0.3s ease',
                  opacity: isFullyOutOfStock ? 0.7 : 1,
                }}
              />
            </div>

            {thumbnailPhotos.length > 0 && (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {thumbnailPhotos.map((ph, idx) => {
                  const targetCol = colorsList[ph.colorIdx];
                  return (
                    <div
                      key={idx}
                      onMouseEnter={() => {
                        setPreviewImg(ph.url);
                        setPreviewPos({ posX: ph.posX ?? 50, posY: ph.posY ?? 0 });
                      }}
                      onClick={() => {
                        setPreviewImg(ph.url);
                        setPreviewPos({ posX: ph.posX ?? 50, posY: ph.posY ?? 0 });
                        if (targetCol && checkStockAvailability(targetCol, selectedSize)) {
                          setSelectedColorIdx(ph.colorIdx);
                          setHasUserSelectedOption(true);
                        }
                      }}
                      style={{
                        width: isMidSize ? '62px' : '75px',
                        height: isMidSize ? '82px' : '100px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        border:
                          displayedImage === ph.url
                            ? '2px solid #1E1E1E'
                            : '1px solid #EAE5DC',
                        cursor: 'pointer',
                        backgroundColor: '#FAF8F5',
                        transition: 'transform 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      title={ph.colorName}
                    >
                      <img
                        src={ph.url}
                        alt={`${ph.colorName} ${idx + 1}`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: `${ph.posX ?? 50}% ${ph.posY ?? 0}%`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* வலதுபக்க விவரங்கள் */}
          <div
            style={{
              width: '100%',
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-start',
            }}
          >
            <h1
              style={{
                fontSize: isMobile ? '24px' : isMidSize ? '26px' : '30px',
                fontWeight: '700',
                color: '#1E1E1E',
                marginBottom: '15px',
                letterSpacing: '-0.5px',
              }}
            >
              {product.name}
            </h1>

            <div
              style={{
                fontSize: isMobile ? '22px' : '26px',
                fontWeight: '700',
                color: '#1E1E1E',
                marginBottom: '25px',
              }}
            >
              {product.isOnSale ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      textDecoration: 'line-through',
                      color: '#888',
                      fontSize: '18px',
                      fontWeight: '400',
                    }}
                  >
                    LKR {product.price}
                  </span>
                  <span style={{ color: '#DC2626' }}>LKR {product.salePrice}</span>
                </div>
              ) : (
                <span>LKR {product.price}</span>
              )}
            </div>

            {/* சைஸ் தேர்வு பகுதி (S..XXL அல்லது 30..40) */}
            <div style={{ marginBottom: '25px' }}>
              <label
                style={{
                  display: 'block',
                  fontWeight: '600',
                  fontSize: '14px',
                  color: '#1E1E1E',
                  marginBottom: '10px',
                }}
              >
                Size:{' '}
                <span style={{ fontWeight: '400', textTransform: 'uppercase' }}>
                  {selectedSize}
                </span>
              </label>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {productSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setSelectedSize(size);
                      setHasUserSelectedOption(true);
                    }}
                    style={{
                      minWidth: '48px',
                      padding: '0 10px',
                      height: '48px',
                      border:
                        selectedSize === size ? '2px solid #1E1E1E' : '1px solid #D1CBD3',
                      backgroundColor: selectedSize === size ? '#1E1E1E' : '#FFF',
                      color: selectedSize === size ? '#FFF' : '#1E1E1E',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      fontSize: '14px',
                      transition: 'all 0.2s',
                    }}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* கலர் தேர்வு பகுதி */}
            <div style={{ marginBottom: '25px' }}>
              <div
                style={{
                  marginBottom: '12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#1E1E1E',
                }}
              >
                Color:{' '}
                <span style={{ fontWeight: '400', textTransform: 'capitalize' }}>
                  {currentVariant.colorName || 'Default'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                {colorsList.map((col, idx) => {
                  const isAvailable = checkStockAvailability(col, selectedSize);
                  const colPhotos = getColorPhotos(col, idx);
                  const colMainImg = colPhotos[0]?.url || col.image || displayedImage;
                  const colPosX = colPhotos[0]?.posX ?? col.posX ?? 50;
                  const colPosY = colPhotos[0]?.posY ?? col.posY ?? 0;

                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        if (isAvailable) {
                          setSelectedColorIdx(idx);
                          setHasUserSelectedOption(true);
                          setPreviewImg(colMainImg);
                          setPreviewPos({ posX: colPosX, posY: colPosY });
                        }
                      }}
                      style={{
                        width: '45px',
                        height: '45px',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        border:
                          selectedColorIdx === idx && isAvailable
                            ? '2px solid #1E1E1E'
                            : '2px solid #EAE5DC',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                        cursor: isAvailable ? 'pointer' : 'not-allowed',
                        position: 'relative',
                        backgroundColor: '#FAF8F5',
                        transition: 'all 0.2s',
                      }}
                      title={col.colorName}
                    >
                      <img
                        src={colMainImg}
                        alt={col.colorName}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: `${colPosX}% ${colPosY}%`,
                          opacity: isAvailable ? 1 : 0.35,
                          filter: isAvailable ? 'none' : 'grayscale(60%)',
                        }}
                      />

                      {!isAvailable && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#DC2626',
                            fontWeight: 'bold',
                            fontSize: '18px',
                            backgroundColor: 'rgba(255,255,255,0.45)',
                          }}
                        >
                          ✕
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* குவாண்டிட்டி மற்றும் Add to Cart */}
            <div
              style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                marginBottom: '20px',
                flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  border: '1px solid #D1CBD3',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  height: '50px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={isAddToCartDisabled}
                  style={{
                    padding: '0 14px',
                    border: 'none',
                    background: '#F5F2EC',
                    cursor: isAddToCartDisabled ? 'not-allowed' : 'pointer',
                    fontSize: '18px',
                    fontWeight: '600',
                    color: '#000',
                  }}
                >
                  -
                </button>
                <span
                  style={{
                    padding: '0 16px',
                    display: 'flex',
                    alignItems: 'center',
                    fontWeight: '600',
                    fontSize: '16px',
                    color: '#000',
                  }}
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  disabled={isAddToCartDisabled}
                  style={{
                    padding: '0 14px',
                    border: 'none',
                    background: '#F5F2EC',
                    cursor: isAddToCartDisabled ? 'not-allowed' : 'pointer',
                    fontSize: '18px',
                    fontWeight: '600',
                    color: '#000',
                  }}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={isAddToCartDisabled}
                onClick={() => {
                  if (isAddToCartDisabled || typeof onAddToCart !== 'function') return;
                  onAddToCart({
                    productId: prodId,
                    name: product.name,
                    price: product.price,
                    salePrice: product.salePrice,
                    isOnSale: product.isOnSale,
                    image: displayedImage,
                    colorName: activeColorName,
                    size: selectedSize,
                    quantity,
                  });
                }}
                style={{
                  flex: '1 1 160px',
                  minWidth: '140px',
                  height: '50px',
                  backgroundColor: isAddToCartDisabled ? '#9CA3AF' : '#1E1E1E',
                  color: '#FFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: isAddToCartDisabled ? 'not-allowed' : 'pointer',
                  fontSize: '15px',
                  letterSpacing: '0.5px',
                }}
              >
                {isAddToCartDisabled ? 'OUT OF STOCK' : 'ADD TO CART'}
              </button>

              <button
                type="button"
                onClick={handleWishlistClick}
                style={{
                  width: '50px',
                  height: '50px',
                  backgroundColor: '#FFF',
                  border: '1px solid #D1CBD3',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px',
                  color: isWishlisted ? '#DC2626' : '#1E1E1E',
                  flexShrink: 0,
                }}
                title="Add to Wishlist"
              >
                {isWishlisted ? '❤️' : '🤍'}
              </button>
            </div>

            <div style={{ marginBottom: '25px' }}>
              <span
                onClick={() => setIsSizeGuideOpen(true)}
                style={{
                  fontSize: '14px',
                  color: '#1E1E1E',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: '600',
                }}
              >
                📏 Size Guide
              </span>
            </div>

            <div
              style={{
                padding: '15px 0',
                borderTop: '1px solid #EAE5DC',
                borderBottom: '1px solid #EAE5DC',
                marginBottom: '20px',
                fontSize: '13px',
                color: '#555',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div>
                📦 <strong>Free Shipping</strong> for Orders Above LKR 6,000
              </div>
              <div>⚡ Fast Delivery Right to Your Doorstep</div>
            </div>

            <p style={{ color: '#666', fontSize: '14px', lineHeight: '1.7', margin: 0 }}>
              {product.description ||
                'Crafted with precision and premium quality fabric, designed to give you both unmatched comfort and modern elegance for any occasion.'}
            </p>
          </div>
        </div>
      </div>

      {isSizeGuideOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFF',
              padding: '30px',
              borderRadius: '12px',
              maxWidth: '600px',
              width: '90%',
              position: 'relative',
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
            }}
          >
            <button
              type="button"
              onClick={() => setIsSizeGuideOpen(false)}
              style={{
                position: 'absolute',
                top: '15px',
                right: '15px',
                background: '#F5F2EC',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                fontSize: '16px',
                cursor: 'pointer',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#1E1E1E',
              }}
            >
              ✕
            </button>
            <h2 style={{ marginBottom: '20px', fontSize: '20px', color: '#1E1E1E' }}>
              Size Guide
            </h2>
            <div
              style={{
                width: '100%',
                maxHeight: '450px',
                overflow: 'hidden',
                display: 'flex',
                justifyContent: 'center',
                backgroundColor: '#FAF8F5',
                borderRadius: '8px',
                padding: '10px',
              }}
            >
              <img
                src={
                  product.sizeGuideImage ||
                  'https://via.placeholder.com/500x350?text=Size+Guide+Chart'
                }
                alt="Size Guide"
                style={{
                  maxWidth: '100%',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: '6px',
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}