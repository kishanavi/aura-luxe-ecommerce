// components/AdminProducts.jsx
import React, { useState, useEffect, useMemo } from 'react';
import API from '../services/api';

const LETTER_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const NUMBER_SIZES = ['30', '32', '34', '36', '38', '40'];

const getSizeSetForProduct = (category = '', subCategory = '', name = '') => {
  const sub = String(subCategory || '').toLowerCase();
  const prodName = String(name || '').toLowerCase();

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

  if (isUpperOrDress) return LETTER_SIZES;

  const isNumberSizeItem =
    sub.includes('denim') ||
    sub.includes('trouser') ||
    sub.includes('pant') ||
    sub.includes('jean') ||
    sub.includes('short') ||
    prodName.includes('denim') ||
    prodName.includes('trouser') ||
    prodName.includes('pant') ||
    prodName.includes('jean') ||
    prodName.includes('short');

  return isNumberSizeItem ? NUMBER_SIZES : LETTER_SIZES;
};

const buildSizesObject = (sizeKeys, sourceSizes = {}, defaultEmptyVal = '') => {
  const obj = {};
  sizeKeys.forEach((key) => {
    const matchedKey =
      sourceSizes && typeof sourceSizes === 'object'
        ? Object.keys(sourceSizes).find((k) => String(k).toUpperCase() === String(key).toUpperCase())
        : undefined;
    obj[key] =
      matchedKey !== undefined && sourceSizes[matchedKey] !== undefined
        ? sourceSizes[matchedKey]
        : defaultEmptyVal;
  });
  return obj;
};

function ProductsTableSkeleton() {
  const shimmerBox = (width, height = 14, radius = 6) => ({
    width,
    height,
    borderRadius: radius,
    backgroundColor: '#E5E7EB',
    animation: 'productSkeletonPulse 1.3s ease-in-out infinite',
  });

  return (
    <div>
      <style>{`
        @keyframes productSkeletonPulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }
      `}</style>
      <div
        style={{
          overflowX: 'auto',
          borderRadius: '8px',
          border: '1px solid #E5E7EB',
          backgroundColor: '#FFFFFF',
        }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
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
              <th style={{ padding: '12px 14px', fontWeight: '700' }}>Product</th>
              <th style={{ padding: '12px 14px', fontWeight: '700' }}>Category</th>
              <th style={{ padding: '12px 14px', fontWeight: '700' }}>Price</th>
              <th style={{ padding: '12px 14px', fontWeight: '700' }}>Stock Status</th>
              <th style={{ padding: '12px 14px', fontWeight: '700', textAlign: 'right' }}>
                Details
              </th>
            </tr>
          </thead>

          <tbody>
            {[0, 1, 2, 3, 4].map((rowIdx) => (
              <tr key={rowIdx} style={{ borderBottom: '1px solid #E5E7EB' }}>
                <td style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ ...shimmerBox('40px', '54px', 6), flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ ...shimmerBox('150px', 14), marginBottom: '6px' }} />
                      <div style={shimmerBox('75px', 11)} />
                    </div>
                  </div>
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <div style={{ ...shimmerBox('80px', 13), marginBottom: '5px' }} />
                  <div style={shimmerBox('65px', 11)} />
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <div style={shimmerBox('90px', 14)} />
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <div style={shimmerBox('96px', 22, 6)} />
                </td>
                <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                  <div style={{ ...shimmerBox('64px', 28, 6), marginLeft: 'auto' }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminProducts({
  activeTab = 'add-product',
  editingProductData = null,
  onClearEditing = () => {},
  onEditProduct = () => {}
}) {
  const categories = ['MEN', 'WOMEN', 'CASUAL WEAR', 'ACCESSORIES', 'SLIPPERS'];

  const dropdownData = {
    'MEN': ['Denims', 'Gym Wear', 'Hoodies', 'Shirts', 'Shorts', 'T-Shirts', 'Trousers'],
    'WOMEN': ['Crop Tops', 'Denims', 'Dress', 'Frocks', 'Skirts', 'Blouse', 'Body Suit'],
    'SLIPPERS': ['Men Slippers', 'Women Slippers'],
    'ACCESSORIES': ['Belts', 'Caps', 'Perfumes', 'Hats', 'Wallets']
  };

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [successMessage, setSuccessMessage] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [catalogSubTab, setCatalogSubTab] = useState('catalog'); // 'catalog' | 'out-of-stock'
  const [catalogSearch, setCatalogSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      const response = await API.get('/products/get');
      setProducts(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (activeTab === 'products') {
      fetchProducts();
    }
  }, [activeTab]);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('MEN');
  const [subCategory, setSubCategory] = useState('Denims');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [isOnSale, setIsOnSale] = useState(false);
  const [salePrice, setSalePrice] = useState('');
  const [isNewArrival, setIsNewArrival] = useState(false);

  const [sizeGuideImage, setSizeGuideImage] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [expandedProductId, setExpandedProductId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);

  const activeSizeKeys = getSizeSetForProduct(
    category,
    subCategory,
    name,
    editingId ? editingProductData?.colors?.[0]?.sizes : null
  );

  const createEmptyColorVariant = (defaultColorName = '', sizeKeys = activeSizeKeys) => ({
    colorName: defaultColorName,
    images: [],
    activePhotoIndex: 0,
    image: '',
    posX: 50,
    posY: 0,
    sizes: buildSizesObject(sizeKeys, {}, '')
  });

  const normalizeColorVariant = (cv, sizeKeys = activeSizeKeys) => {
    const rawImages = Array.isArray(cv?.images) && cv.images.length > 0
      ? cv.images.map((item) => {
          if (typeof item === 'string') {
            return {
              url: item,
              posX: cv.posX ?? 50,
              posY: cv.posY ?? 0
            };
          }
          return {
            url: item.url || item.image || '',
            posX: item.posX ?? cv.posX ?? 50,
            posY: item.posY ?? cv.posY ?? 0
          };
        }).filter((imgObj) => Boolean(imgObj.url))
      : cv?.image
      ? [{ url: cv.image, posX: cv.posX ?? 50, posY: cv.posY ?? 0 }]
      : [];

    const firstImg = rawImages[0] || { url: '', posX: 50, posY: 0 };

    return {
      colorName: cv?.colorName || '',
      images: rawImages,
      activePhotoIndex: 0,
      image: firstImg.url,
      posX: firstImg.posX,
      posY: firstImg.posY,
      sizes: buildSizesObject(sizeKeys, cv?.sizes || {}, '')
    };
  };

  const [colorVariants, setColorVariants] = useState([
    createEmptyColorVariant('Black', NUMBER_SIZES)
  ]);

  useEffect(() => {
    const nextKeys = getSizeSetForProduct(
      category,
      subCategory,
      name,
      editingId ? editingProductData?.colors?.[0]?.sizes : null
    );
    setColorVariants((prev) =>
      prev.map((cv) => ({
        ...cv,
        sizes: buildSizesObject(nextKeys, cv.sizes, '')
      }))
    );
  }, [category, subCategory, name]);

  const resetFormFields = () => {
    const defaultKeys = getSizeSetForProduct('MEN', 'Denims', '');
    setEditingId(null);
    setName('');
    setCategory('MEN');
    setSubCategory('Denims');
    setDescription('');
    setPrice('');
    setIsOnSale(false);
    setSalePrice('');
    setIsNewArrival(false);
    setSizeGuideImage('');
    setColorVariants([createEmptyColorVariant('Black', defaultKeys)]);
    setFormErrors({});
  };

  useEffect(() => {
    if (editingProductData) {
      const nextCat = editingProductData.category || 'MEN';
      const nextSub = dropdownData[nextCat]
        ? (editingProductData.subCategory || dropdownData[nextCat][0])
        : '';
      const nextName = editingProductData.name || '';
      const nextKeys = getSizeSetForProduct(
        nextCat,
        nextSub,
        nextName,
        editingProductData.colors?.[0]?.sizes
      );

      setEditingId(editingProductData._id);
      setName(nextName);
      setCategory(nextCat);
      setSubCategory(nextSub);
      setDescription(editingProductData.description || '');
      setPrice(editingProductData.price ?? '');
      setIsOnSale(editingProductData.isOnSale || false);
      setSalePrice(editingProductData.salePrice || '');
      setIsNewArrival(editingProductData.isNewArrival || false);
      setSizeGuideImage(editingProductData.sizeGuideImage || '');
      setColorVariants(
        editingProductData.colors && editingProductData.colors.length > 0
          ? editingProductData.colors.map((cv) => normalizeColorVariant(cv, nextKeys))
          : [createEmptyColorVariant('Black', nextKeys)]
      );
      setFormErrors({});
    } else if (!editingProductData && editingId) {
      resetFormFields();
    }
  }, [editingProductData]);

  const handleCategoryChange = (e) => {
    const selectedCat = e.target.value;
    setCategory(selectedCat);
    if (dropdownData[selectedCat]) {
      setSubCategory(dropdownData[selectedCat][0]);
    } else {
      setSubCategory('');
    }
  };

  const handleSizeGuideChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSizeGuideImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddColorVariant = () => {
    setColorVariants((prev) => [...prev, createEmptyColorVariant('', activeSizeKeys)]);
  };

  const handleRemoveColorVariant = (index) => {
    if (colorVariants.length === 1) return;
    setColorVariants((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleColorNameChange = (index, value) => {
    setColorVariants((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], colorName: value };
      return updated;
    });
  };

  const handleColorSizeChange = (colorIndex, sizeKey, value) => {
    setColorVariants((prev) => {
      const updated = [...prev];
      updated[colorIndex] = {
        ...updated[colorIndex],
        sizes: {
          ...updated[colorIndex].sizes,
          [sizeKey]: value
        }
      };
      return updated;
    });
  };

  const handleColorFilesChange = (colorIndex, e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              resolve({
                url: reader.result,
                posX: 50,
                posY: 0
              });
            };
            reader.readAsDataURL(file);
          })
      )
    ).then((newPhotoObjs) => {
      setColorVariants((prev) => {
        const updated = [...prev];
        const current = updated[colorIndex];
        const existingPhotos = Array.isArray(current.images) ? current.images : [];
        const combinedPhotos = [...existingPhotos, ...newPhotoObjs];
        const nextActiveIdx = combinedPhotos.length - newPhotoObjs.length;
        const activePhoto = combinedPhotos[nextActiveIdx] || combinedPhotos[0] || { url: '', posX: 50, posY: 0 };

        updated[colorIndex] = {
          ...current,
          images: combinedPhotos,
          activePhotoIndex: nextActiveIdx,
          image: combinedPhotos[0]?.url || '',
          posX: activePhoto.posX ?? 50,
          posY: activePhoto.posY ?? 0
        };
        return updated;
      });
    });

    e.target.value = '';
  };

  const handleSelectPhotoIndex = (colorIndex, photoIdx) => {
    setColorVariants((prev) => {
      const updated = [...prev];
      const current = updated[colorIndex];
      const targetPhoto = current.images[photoIdx];
      if (!targetPhoto) return prev;

      updated[colorIndex] = {
        ...current,
        activePhotoIndex: photoIdx,
        posX: targetPhoto.posX ?? 50,
        posY: targetPhoto.posY ?? 0
      };
      return updated;
    });
  };

  const handleRemovePhotoAtIndex = (colorIndex, photoIdx) => {
    setColorVariants((prev) => {
      const updated = [...prev];
      const current = updated[colorIndex];
      const filteredPhotos = current.images.filter((_, idx) => idx !== photoIdx);
      const nextActiveIdx = Math.max(0, Math.min(current.activePhotoIndex, filteredPhotos.length - 1));
      const activePhoto = filteredPhotos[nextActiveIdx] || { url: '', posX: 50, posY: 0 };

      updated[colorIndex] = {
        ...current,
        images: filteredPhotos,
        activePhotoIndex: nextActiveIdx,
        image: filteredPhotos[0]?.url || '',
        posX: activePhoto.posX ?? 50,
        posY: activePhoto.posY ?? 0
      };
      return updated;
    });
  };

  const handlePositionMove = (colorIndex, axis, value) => {
    const numVal = Number(value);
    setColorVariants((prev) => {
      const updated = [...prev];
      const current = updated[colorIndex];
      const activeIdx = current.activePhotoIndex || 0;
      const updatedImages = (current.images || []).map((imgObj, idx) => {
        if (idx !== activeIdx) return imgObj;
        return {
          ...imgObj,
          posX: axis === 'X' ? numVal : (imgObj.posX ?? 50),
          posY: axis === 'Y' ? numVal : (imgObj.posY ?? 0)
        };
      });

      const activeImg = updatedImages[activeIdx] || {};

      updated[colorIndex] = {
        ...current,
        images: updatedImages,
        posX: activeImg.posX ?? (axis === 'X' ? numVal : current.posX ?? 50),
        posY: activeImg.posY ?? (axis === 'Y' ? numVal : current.posY ?? 0)
      };
      return updated;
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    let errors = {};

    if (!name.trim()) errors.name = 'Product name is required.';
    if (!price) errors.price = 'Regular price is required.';
    if (isOnSale && !salePrice) errors.salePrice = 'Sale price is required when item is on sale.';
    if (!description.trim()) errors.description = 'Description is required.';
    if (!sizeGuideImage) errors.sizeGuideImage = 'Size guide image is required.';

    colorVariants.forEach((cv, idx) => {
      if (!cv.colorName.trim()) {
        errors[`colorName_${idx}`] = 'Color name is required.';
      }
      const hasAnyPhoto = (Array.isArray(cv.images) && cv.images.length > 0) || Boolean(cv.image);
      if (!hasAnyPhoto) {
        errors[`colorImage_${idx}`] = 'At least one photo for this color is required.';
      }

      const isAnySizeEmpty = activeSizeKeys.some(
        (sz) => cv.sizes?.[sz] === '' || cv.sizes?.[sz] === undefined || cv.sizes?.[sz] === null
      );
      if (isAnySizeEmpty) {
        errors[`colorStock_${idx}`] = 'Please fill all size quantities (enter 0 if out of stock).';
      }
    });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setFormErrors({});

    const formattedColors = colorVariants.map((cv) => {
      const normalized = normalizeColorVariant(cv, activeSizeKeys);
      const primaryPhoto = normalized.images[0] || { url: '', posX: 50, posY: 0 };

      const cleanSizes = {};
      activeSizeKeys.forEach((sz) => {
        cleanSizes[sz] = Number(normalized.sizes[sz]) || 0;
      });

      return {
        colorName: normalized.colorName,
        image: primaryPhoto.url,
        images: normalized.images,
        posX: primaryPhoto.posX ?? 50,
        posY: primaryPhoto.posY ?? 0,
        sizes: cleanSizes
      };
    });

    const productData = {
      name,
      category,
      subCategory: dropdownData[category] ? subCategory : 'General',
      description,
      price: Number(price),
      isOnSale,
      salePrice: isOnSale ? Number(salePrice) : 0,
      isNewArrival,
      sizeGuideImage,
      colors: formattedColors
    };

    try {
      if (editingId) {
        await API.put(`/products/update/${editingId}`, productData);
        setSuccessMessage('Product updated successfully in Database!');
        onClearEditing();
      } else {
        await API.post('/products/add', productData);
        setSuccessMessage('Product added successfully to Database!');
      }

      resetFormFields();
      fetchProducts();

      window.scrollTo({ top: 0, behavior: 'smooth' });

      setTimeout(() => {
        setSuccessMessage('');
      }, 4000);
    } catch (err) {
      console.error('Error saving product:', err);
      alert('Failed to save product. Check backend connection.');
    }
  };

  const handleEdit = (e, p) => {
    e.stopPropagation();
    onEditProduct(p);
  };

  const confirmDelete = (e, p) => {
    e.stopPropagation();
    setProductToDelete(p);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    try {
      await API.delete(`/products/delete/${productToDelete._id}`);
      setShowDeleteModal(false);
      setProductToDelete(null);
      fetchProducts();
    } catch (err) {
      console.error('Error deleting product:', err);
      alert('Failed to delete product.');
    }
  };

  const toggleExpandProduct = (id) => {
    setExpandedProductId(expandedProductId === id ? null : id);
  };

  const getTotalStock = (colorsArray) => {
    if (!colorsArray) return 0;
    return colorsArray.reduce((total, colorObj) => {
      const colorStock = Object.values(colorObj.sizes || {}).reduce((a, b) => a + Number(b || 0), 0);
      return total + colorStock;
    }, 0);
  };

  const checkIfStillNew = (createdAtString) => {
    if (!createdAtString) return false;
    const createdDate = new Date(createdAtString);
    const currentDate = new Date();
    const diffTime = Math.abs(currentDate - createdDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 60;
  };

  const availableCatalogProducts = useMemo(
    () => products.filter((p) => getTotalStock(p.colors) > 0),
    [products]
  );

  const outOfStockProducts = useMemo(
    () => products.filter((p) => getTotalStock(p.colors) === 0),
    [products]
  );

  const baseTabProducts =
    catalogSubTab === 'out-of-stock' ? outOfStockProducts : availableCatalogProducts;

  const filteredCatalogProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return baseTabProducts.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const nameMatch = String(p.name || '').toLowerCase().includes(q);
      const catMatch = String(p.category || '').toLowerCase().includes(q);
      const subMatch = String(p.subCategory || '').toLowerCase().includes(q);
      const colorMatch = (p.colors || []).some((c) =>
        String(c.colorName || '').toLowerCase().includes(q)
      );
      return nameMatch || catMatch || subMatch || colorMatch;
    });
  }, [baseTabProducts, catalogSearch, categoryFilter]);

  useEffect(() => {
    setCurrentPage(1);
    setExpandedProductId(null);
  }, [catalogSubTab, catalogSearch, categoryFilter, rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredCatalogProducts.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    const startIdx = (safePage - 1) * rowsPerPage;
    return filteredCatalogProducts.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredCatalogProducts, safePage, rowsPerPage]);

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '6px',
    border: '1px solid #D1D5DB',
    fontSize: '14px',
    backgroundColor: '#FFFFFF',
    color: '#000000',
    boxSizing: 'border-box',
    outline: 'none',
  };

  const sizeInputStyle = {
    width: '60px',
    padding: '6px',
    borderRadius: '4px',
    border: '1px solid #D1D5DB',
    fontSize: '14px',
    backgroundColor: '#FFFFFF',
    color: '#000000',
    textAlign: 'center',
    fontWeight: '600',
    outline: 'none'
  };

  const fileInputStyle = {
    fontSize: '13px',
    color: '#374151',
    cursor: 'pointer'
  };

  const errorTextStyle = {
    color: '#DC2626',
    fontSize: '12px',
    marginTop: '4px',
    fontWeight: '600'
  };

  const pillFilterStyle = {
    padding: '8px 14px',
    border: '1px solid #D1D5DB',
    borderRadius: '999px',
    fontSize: '13px',
    backgroundColor: '#FFFFFF',
    color: '#111827',
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif', color: '#111827' }}>

      {/* ================= ADD / EDIT PRODUCT FORM VIEW ================= */}
      {activeTab === 'add-product' && (
        <>
          {successMessage && (
            <div style={{ backgroundColor: '#DCFCE7', border: '1px solid #86EFAC', color: '#166534', padding: '12px 18px', borderRadius: '8px', marginBottom: '20px', fontWeight: '700', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span>✅</span> {successMessage}
            </div>
          )}

          <div style={{ backgroundColor: '#FFFFFF', padding: '28px', borderRadius: '10px', border: '1px solid #E5E7EB', marginBottom: '36px' }}>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '24px', fontWeight: '800', margin: '0 0 6px', color: '#111827' }}>
                {editingId ? 'Edit Product Details' : 'Add New Clothing Product'}
              </h2>
              <p style={{ margin: 0, fontSize: '13.5px', color: '#6B7280' }}>
                Configure product info, pricing, size guide, color variants, and size-wise stock.
              </p>
            </div>

            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

              {/* SECTION 1: Basic Information */}
              <div>
                <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  1. Basic Information
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#374151' }}>Product Name *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Classic Silk Shirt"
                      style={{ ...inputStyle, borderColor: formErrors.name ? '#DC2626' : '#D1D5DB' }}
                    />
                    {formErrors.name && <div style={errorTextStyle}>{formErrors.name}</div>}
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#374151' }}>Category (Website Menu) *</label>
                    <select value={category} onChange={handleCategoryChange} style={inputStyle}>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#374151' }}>Sub-Category (Dropdown)</label>
                    <select
                      value={subCategory}
                      onChange={(e) => setSubCategory(e.target.value)}
                      disabled={!dropdownData[category]}
                      style={{
                        ...inputStyle,
                        backgroundColor: !dropdownData[category] ? '#F3F4F6' : '#FFFFFF',
                        color: !dropdownData[category] ? '#9CA3AF' : '#000000',
                      }}
                    >
                      {dropdownData[category] ? (
                        dropdownData[category].map((sub) => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))
                      ) : (
                        <option value="">No Sub-Category</option>
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#374151' }}>Description (Fabric, Fit, Care) *</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Premium quality fabric, regular fit, machine wash cold."
                    rows="2"
                    style={{ ...inputStyle, borderColor: formErrors.description ? '#DC2626' : '#D1D5DB' }}
                  />
                  {formErrors.description && <div style={errorTextStyle}>{formErrors.description}</div>}
                </div>
              </div>

              {/* SECTION 2: Pricing & Status Tags */}
              <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '20px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  2. Pricing & Status Tags
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', alignItems: 'flex-start' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#374151' }}>Regular Price (LKR) *</label>
                    <input
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="4500"
                      style={{ ...inputStyle, borderColor: formErrors.price ? '#DC2626' : '#D1D5DB' }}
                    />
                    {formErrors.price && <div style={errorTextStyle}>{formErrors.price}</div>}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '10px', border: '1px solid #E5E7EB' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#1F2937' }}>
                      <input
                        type="checkbox"
                        checked={isNewArrival}
                        onChange={(e) => setIsNewArrival(e.target.checked)}
                        style={{ width: '18px', height: '18px', accentColor: '#243447' }}
                      />
                      New Arrival (Automatically expires after 2 months)
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#1F2937' }}>
                      <input
                        type="checkbox"
                        checked={isOnSale}
                        onChange={(e) => setIsOnSale(e.target.checked)}
                        style={{ width: '18px', height: '18px', accentColor: '#243447' }}
                      />
                      On Sale (Display in Sale section with discount)
                    </label>

                    {isOnSale && (
                      <div style={{ marginTop: '6px', paddingLeft: '28px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px', color: '#DC2626' }}>
                          Discounted Sale Price (LKR) *
                        </label>
                        <input
                          type="number"
                          value={salePrice}
                          onChange={(e) => setSalePrice(e.target.value)}
                          placeholder="e.g. 3800"
                          style={{ ...inputStyle, maxWidth: '250px', border: '1px solid #DC2626' }}
                        />
                        {formErrors.salePrice && <div style={errorTextStyle}>{formErrors.salePrice}</div>}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 3: Size Guide Image Upload */}
              <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '20px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  3. Size Guide Image *
                </h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSizeGuideChange}
                    style={fileInputStyle}
                  />
                  {sizeGuideImage && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#F3F4F6', padding: '6px 12px', borderRadius: '8px', border: '1px solid #D1D5DB' }}>
                      <img
                        src={sizeGuideImage}
                        alt="Size Guide preview"
                        style={{ width: '45px', height: '45px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #D1D5DB', backgroundColor: '#FFF' }}
                      />
                      <button
                        type="button"
                        onClick={() => setSizeGuideImage('')}
                        style={{ backgroundColor: '#FEE2E2', color: '#991B1B', border: 'none', padding: '6px 10px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer', fontWeight: '700' }}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
                {formErrors.sizeGuideImage && <div style={errorTextStyle}>{formErrors.sizeGuideImage}</div>}
              </div>

              {/* SECTION 4 & 5: Multiple Color-wise Photos, Fixed Frame Adjuster & Size Stock Management */}
              <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', textTransform: 'uppercase', margin: 0, letterSpacing: '0.05em' }}>
                    4 & 5. Color-wise Photos (Multiple), Fixed Frame Adjuster & Size Stock Management *
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddColorVariant}
                    style={{ backgroundColor: '#243447', color: '#FFF', border: 'none', padding: '8px 14px', borderRadius: '8px', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}
                  >
                    + Add Another Color
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {colorVariants.map((colorVar, cIndex) => {
                    const photosList = Array.isArray(colorVar.images) ? colorVar.images : [];
                    const activeIdx = Math.min(colorVar.activePhotoIndex || 0, Math.max(0, photosList.length - 1));
                    const activePhotoObj = photosList[activeIdx] || null;
                    const displayPosX = activePhotoObj ? (activePhotoObj.posX ?? 50) : (colorVar.posX ?? 50);
                    const displayPosY = activePhotoObj ? (activePhotoObj.posY ?? 0) : (colorVar.posY ?? 0);

                    return (
                      <div key={cIndex} style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '20px' }}>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, maxWidth: '380px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '700', color: '#374151' }}>Color Name *:</span>
                            <input
                              type="text"
                              value={colorVar.colorName}
                              onChange={(e) => handleColorNameChange(cIndex, e.target.value)}
                              placeholder="e.g. Blue / Black"
                              style={{ ...inputStyle, padding: '8px 12px', borderColor: formErrors[`colorName_${cIndex}`] ? '#DC2626' : '#D1D5DB' }}
                            />
                          </div>
                          {colorVariants.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveColorVariant(cIndex)}
                              style={{ backgroundColor: '#FEE2E2', color: '#991B1B', border: 'none', padding: '6px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}
                            >
                              Remove Color
                            </button>
                          )}
                        </div>
                        {formErrors[`colorName_${cIndex}`] && <div style={errorTextStyle}>{formErrors[`colorName_${cIndex}`]}</div>}

                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '24px', marginBottom: '16px', marginTop: '12px', flexWrap: 'wrap', backgroundColor: '#FFF', padding: '16px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minWidth: '240px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <label style={{ fontSize: '12px', fontWeight: '600', color: '#374151' }}>
                                Photos for <span style={{ color: '#243447' }}>{colorVar.colorName || 'this color'}</span> * (Multiple allowed):
                              </label>
                              <span style={{ fontSize: '11px', fontWeight: '700', color: '#4B5563', backgroundColor: '#F3F4F6', padding: '2px 8px', borderRadius: '999px' }}>
                                {photosList.length} {photosList.length === 1 ? 'Photo' : 'Photos'}
                              </span>
                            </div>

                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={(e) => handleColorFilesChange(cIndex, e)}
                              style={fileInputStyle}
                            />

                            {photosList.length > 0 && (
                              <div style={{ marginTop: '6px' }}>
                                <div style={{ fontSize: '11px', fontWeight: '700', color: '#4B5563', marginBottom: '8px' }}>
                                  Uploaded Photos (Click a photo to adjust frame / remove):
                                </div>
                                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                  {photosList.map((photoObj, pIdx) => {
                                    const isSelectedPhoto = pIdx === activeIdx;
                                    return (
                                      <div
                                        key={pIdx}
                                        style={{
                                          position: 'relative',
                                          width: '66px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          alignItems: 'center',
                                          gap: '4px'
                                        }}
                                      >
                                        <div
                                          onClick={() => handleSelectPhotoIndex(cIndex, pIdx)}
                                          style={{
                                            width: '64px',
                                            height: '84px',
                                            borderRadius: '6px',
                                            overflow: 'hidden',
                                            border: isSelectedPhoto ? '2.5px solid #243447' : '1px solid #D1D5DB',
                                            cursor: 'pointer',
                                            backgroundColor: '#FAF8F5'
                                          }}
                                        >
                                          <img
                                            src={photoObj.url}
                                            alt={`${colorVar.colorName || 'Color'} photo ${pIdx + 1}`}
                                            style={{
                                              width: '100%',
                                              height: '100%',
                                              objectFit: 'cover',
                                              objectPosition: `${photoObj.posX ?? 50}% ${photoObj.posY ?? 0}%`,
                                              display: 'block'
                                            }}
                                          />
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() => handleRemovePhotoAtIndex(cIndex, pIdx)}
                                          title="Remove photo"
                                          style={{
                                            position: 'absolute',
                                            top: '-6px',
                                            right: '-4px',
                                            width: '18px',
                                            height: '18px',
                                            borderRadius: '50%',
                                            backgroundColor: '#DC2626',
                                            color: '#FFFFFF',
                                            border: 'none',
                                            fontSize: '10px',
                                            fontWeight: '800',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            lineHeight: 1
                                          }}
                                        >
                                          ✕
                                        </button>

                                        <span style={{ fontSize: '10px', fontWeight: isSelectedPhoto ? '800' : '600', color: isSelectedPhoto ? '#243447' : '#6B7280' }}>
                                          #{pIdx + 1}{pIdx === 0 ? ' (Main)' : ''}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {activePhotoObj && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px', backgroundColor: '#F9FAFB', padding: '10px', borderRadius: '6px', border: '1px solid #E5E7EB' }}>
                                <span style={{ fontSize: '11px', fontWeight: '700', color: '#374151' }}>
                                  Adjust Frame Position (Photo #{activeIdx + 1}):
                                </span>

                                <div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#6B7280', marginBottom: '2px' }}>
                                    <span>Left</span>
                                    <span>Horizontal ({displayPosX}%)</span>
                                    <span>Right</span>
                                  </div>
                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={displayPosX}
                                    onChange={(e) => handlePositionMove(cIndex, 'X', e.target.value)}
                                    style={{ width: '100%', accentColor: '#243447' }}
                                  />
                                </div>

                                <div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#6B7280', marginBottom: '2px' }}>
                                    <span>Top</span>
                                    <span>Vertical ({displayPosY}%)</span>
                                    <span>Bottom</span>
                                  </div>
                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={displayPosY}
                                    onChange={(e) => handlePositionMove(cIndex, 'Y', e.target.value)}
                                    style={{ width: '100%', accentColor: '#243447' }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          <div>
                            <span style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px', color: '#374151' }}>
                              Locked 3:4 Frame Preview {photosList.length > 0 ? `(#${activeIdx + 1})` : ''}:
                            </span>
                            <div style={{
                              width: '120px',
                              height: '160px',
                              backgroundColor: '#FAF8F5',
                              borderRadius: '8px',
                              overflow: 'hidden',
                              border: '2px solid #243447',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              position: 'relative'
                            }}>
                              {activePhotoObj ? (
                                <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
                                  <img
                                    src={activePhotoObj.url}
                                    alt="Locked Frame preview"
                                    style={{
                                      width: '100%',
                                      height: '100%',
                                      objectFit: 'cover',
                                      objectPosition: `${displayPosX}% ${displayPosY}%`
                                    }}
                                  />
                                </div>
                              ) : (
                                <span style={{ fontSize: '11px', color: '#9CA3AF', textAlign: 'center', padding: '10px' }}>No Image</span>
                              )}
                            </div>
                            <span style={{ display: 'block', fontSize: '10px', color: '#166534', marginTop: '4px', fontWeight: '700', textAlign: 'center' }}>
                              ✓ 3:4 Fixed Ratio
                            </span>
                          </div>

                        </div>
                        {formErrors[`colorImage_${cIndex}`] && <div style={errorTextStyle}>{formErrors[`colorImage_${cIndex}`]}</div>}

                        <div>
                          <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '8px', color: '#4B5563' }}>
                            Stock quantities for each size in <span style={{ color: '#243447' }}>{colorVar.colorName || 'this color'}</span> (0 is allowed) *:
                          </label>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
                            {activeSizeKeys.map((size) => {
                              const rawVal = colorVar.sizes?.[size] ?? '';
                              const isSizeZero = rawVal !== '' && Number(rawVal) === 0;
                              const isSizeLow = rawVal !== '' && Number(rawVal) > 0 && Number(rawVal) <= 5;

                              return (
                                <div key={size} style={{ display: 'flex', flexDirection: 'column', gap: '4px', backgroundColor: '#FFFFFF', padding: '10px 12px', borderRadius: '8px', border: isSizeZero ? '1px solid #FCA5A5' : '1px solid #D1D5DB' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                                    <span style={{ fontWeight: '700', fontSize: '13px', color: '#374151' }}>{size}:</span>
                                    <input
                                      type="number"
                                      min="0"
                                      value={rawVal}
                                      onChange={(e) => handleColorSizeChange(cIndex, size, e.target.value)}
                                      placeholder="0"
                                      style={sizeInputStyle}
                                    />
                                  </div>
                                  {isSizeZero && (
                                    <span style={{ backgroundColor: '#FEE2E2', color: '#991B1B', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: '800', textAlign: 'center', marginTop: '2px' }}>
                                      Out of Stock
                                    </span>
                                  )}
                                  {isSizeLow && (
                                    <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: '800', textAlign: 'center', marginTop: '2px' }}>
                                      Low Stock ({rawVal})
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          {formErrors[`colorStock_${cIndex}`] && <div style={errorTextStyle}>{formErrors[`colorStock_${cIndex}`]}</div>}
                        </div>

                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '8px' }}>
                <button
                  type="submit"
                  style={{ backgroundColor: '#243447', color: '#FFF', padding: '12px 24px', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', fontSize: '14px' }}
                >
                  {editingId ? 'Update Product & Inventory' : 'Add Product to Database'}
                </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      resetFormFields();
                      onClearEditing();
                    }}
                    style={{ backgroundColor: '#E5E7EB', color: '#374151', padding: '12px 18px', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', fontSize: '13.5px' }}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>
        </>
      )}

      {/* ================= DATABASE PRODUCTS CATALOG VIEW ================= */}
      {activeTab === 'products' && (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '10px',
            border: '1px solid #E5E7EB',
            padding: '24px',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '22px' }}>
            <h2 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: '800', color: '#111827' }}>
              {catalogSubTab === 'out-of-stock' ? 'Out of Stock Products' : 'Products Catalog'}
            </h2>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#6B7280' }}>
              In Stock ({availableCatalogProducts.length}) • Out of Stock ({outOfStockProducts.length}) • Click any row to view color-wise stock, edit or delete.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setCatalogSubTab('catalog')}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: catalogSubTab === 'catalog' ? '1px solid #243447' : '1px solid #D1D5DB',
                backgroundColor: catalogSubTab === 'catalog' ? '#243447' : '#FFFFFF',
                color: catalogSubTab === 'catalog' ? '#FFFFFF' : '#374151',
                fontWeight: '700',
                fontSize: '12.5px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>In Stock Catalog</span>
              <span
                style={{
                  backgroundColor: catalogSubTab === 'catalog' ? '#374151' : '#F3F4F6',
                  color: catalogSubTab === 'catalog' ? '#FFFFFF' : '#111827',
                  padding: '2px 7px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: '800',
                }}
              >
                {availableCatalogProducts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCatalogSubTab('out-of-stock')}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: catalogSubTab === 'out-of-stock' ? '1px solid #DC2626' : '1px solid #D1D5DB',
                backgroundColor: catalogSubTab === 'out-of-stock' ? '#DC2626' : '#FFFFFF',
                color: catalogSubTab === 'out-of-stock' ? '#FFFFFF' : '#991B1B',
                fontWeight: '700',
                fontSize: '12.5px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>Out of Stock</span>
              <span
                style={{
                  backgroundColor: catalogSubTab === 'out-of-stock' ? '#991B1B' : '#FEE2E2',
                  color: catalogSubTab === 'out-of-stock' ? '#FFFFFF' : '#991B1B',
                  padding: '2px 7px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: '800',
                }}
              >
                {outOfStockProducts.length}
              </span>
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '18px',
            }}
          >
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: '1 1 320px' }}>
              <input
                type="text"
                placeholder="🔍 Search by product name, category, or color..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                style={{
                  ...pillFilterStyle,
                  minWidth: '220px',
                  flex: '1 1 240px',
                }}
              />

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                style={{
                  ...pillFilterStyle,
                  color: '#374151',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                <option value="ALL">Category: All</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={fetchProducts}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: '1px solid #D1D5DB',
                backgroundColor: '#FFFFFF',
                color: '#111827',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              ↻ Refresh
            </button>
          </div>

          {loadingProducts ? (
            <ProductsTableSkeleton />
          ) : paginatedProducts.length === 0 ? (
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
              {catalogSubTab === 'out-of-stock'
                ? 'No out-of-stock products found.'
                : 'No matching products found in Catalog.'}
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
                      <th style={{ padding: '12px 14px', fontWeight: '700' }}>Product</th>
                      <th style={{ padding: '12px 14px', fontWeight: '700' }}>Category</th>
                      <th style={{ padding: '12px 14px', fontWeight: '700' }}>Price</th>
                      <th style={{ padding: '12px 14px', fontWeight: '700' }}>Stock Status</th>
                      <th style={{ padding: '12px 14px', fontWeight: '700', textAlign: 'right' }}>
                        Details
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {paginatedProducts.map((p) => {
                      const totalStock = getTotalStock(p.colors);
                      const isOutOfStock = totalStock === 0;
                      const isActuallyNew = p.isNewArrival && checkIfStillNew(p.createdAt);
                      const isExpanded = expandedProductId === p._id;
                      const firstColor = p.colors && p.colors.length > 0 ? p.colors[0] : null;
                      const prodSizeKeys = getSizeSetForProduct(
                        p.category,
                        p.subCategory,
                        p.name,
                        firstColor?.sizes
                      );
                      const firstColorNorm = firstColor ? normalizeColorVariant(firstColor, prodSizeKeys) : null;
                      const firstPhoto = firstColorNorm?.images?.[0];
                      const firstImage = firstPhoto?.url || firstColor?.image || 'https://via.placeholder.com/150';

                      return (
                        <React.Fragment key={p._id}>
                          <tr
                            onClick={() => toggleExpandProduct(p._id)}
                            style={{
                              borderBottom: isExpanded ? 'none' : '1px solid #E5E7EB',
                              backgroundColor: isExpanded ? '#F8FAFC' : '#FFFFFF',
                              cursor: 'pointer',
                              verticalAlign: 'middle',
                            }}
                          >
                            <td style={{ padding: '12px 14px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '40px', height: '54px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #E5E7EB', backgroundColor: '#FAF8F5', flexShrink: 0 }}>
                                  <img
                                    src={firstImage}
                                    alt={p.name}
                                    style={{
                                      width: '100%',
                                      height: '100%',
                                      objectFit: 'cover',
                                      objectPosition: `${firstPhoto?.posX ?? firstColor?.posX ?? 50}% ${firstPhoto?.posY ?? firstColor?.posY ?? 0}%`
                                    }}
                                  />
                                </div>
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                    <span style={{ fontWeight: '700', color: '#111827' }}>{p.name}</span>
                                    {isActuallyNew && (
                                      <span style={{ backgroundColor: '#DBEAFE', color: '#1D4ED8', padding: '1px 7px', borderRadius: '4px', fontSize: '10px', fontWeight: '800' }}>NEW</span>
                                    )}
                                    {p.isOnSale && (
                                      <span style={{ backgroundColor: '#FEE2E2', color: '#DC2626', padding: '1px 7px', borderRadius: '4px', fontSize: '10px', fontWeight: '800' }}>SALE</span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: '11.5px', color: '#6B7280', marginTop: '2px' }}>
                                    Colors: {p.colors ? p.colors.length : 0}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td style={{ padding: '12px 14px', color: '#374151' }}>
                              <div style={{ fontWeight: '600', color: '#111827' }}>{p.category}</div>
                              {p.subCategory && p.subCategory !== 'General' && (
                                <div style={{ fontSize: '12px', color: '#6B7280' }}>{p.subCategory}</div>
                              )}
                            </td>

                            <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                              {p.isOnSale ? (
                                <div>
                                  <div style={{ textDecoration: 'line-through', color: '#9CA3AF', fontSize: '11.5px' }}>
                                    LKR {p.price}
                                  </div>
                                  <div style={{ fontWeight: '700', color: '#DC2626' }}>
                                    LKR {p.salePrice}
                                  </div>
                                </div>
                              ) : (
                                <div style={{ fontWeight: '700', color: '#111827' }}>LKR {p.price}</div>
                              )}
                            </td>

                            <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                              {isOutOfStock ? (
                                <span style={{ backgroundColor: '#FEE2E2', color: '#991B1B', padding: '4px 10px', borderRadius: '6px', fontSize: '11.5px', fontWeight: '700' }}>
                                  Out of Stock
                                </span>
                              ) : totalStock <= 5 ? (
                                <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', padding: '4px 10px', borderRadius: '6px', fontSize: '11.5px', fontWeight: '700' }}>
                                  Low Stock ({totalStock})
                                </span>
                              ) : (
                                <span style={{ backgroundColor: '#DCFCE7', color: '#166534', padding: '4px 10px', borderRadius: '6px', fontSize: '11.5px', fontWeight: '700' }}>
                                  In Stock ({totalStock})
                                </span>
                              )}
                            </td>

                            <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleExpandProduct(p._id);
                                }}
                                style={{
                                  padding: '6px 11px',
                                  borderRadius: '6px',
                                  border: isExpanded ? '1px solid #243447' : '1px solid #D1D5DB',
                                  backgroundColor: isExpanded ? '#243447' : '#FFFFFF',
                                  color: isExpanded ? '#FFFFFF' : '#111827',
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                }}
                              >
                                {isExpanded ? 'Hide' : 'Details'}
                              </button>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr style={{ borderBottom: '1px solid #E5E7EB', backgroundColor: '#F8FAFC' }}>
                              <td colSpan={5} style={{ padding: '16px 18px 20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', flexWrap: 'wrap', gap: '20px' }}>
                                  <div style={{ flex: 1, minWidth: '280px' }}>
                                    <div style={{ fontSize: '12.5px', fontWeight: '800', color: '#243447', marginBottom: '10px', textTransform: 'uppercase' }}>
                                      Color-wise Photos & Size-wise Stock Breakdown
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '12px' }}>
                                      {p.colors && p.colors.map((col, idx) => {
                                        const colNorm = normalizeColorVariant(col, prodSizeKeys);
                                        return (
                                          <div key={idx} style={{ backgroundColor: '#FFFFFF', padding: '12px', borderRadius: '8px', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                              <div style={{ width: '42px', height: '56px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #D1D5DB', backgroundColor: '#FAF8F5', flexShrink: 0 }}>
                                                <img
                                                  src={colNorm.images[0]?.url || col.image}
                                                  alt={col.colorName}
                                                  style={{
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover',
                                                    objectPosition: `${colNorm.images[0]?.posX ?? col.posX ?? 50}% ${colNorm.images[0]?.posY ?? col.posY ?? 0}%`
                                                  }}
                                                />
                                              </div>
                                              <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: '13px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>
                                                  {col.colorName} ({colNorm.images.length} {colNorm.images.length === 1 ? 'photo' : 'photos'})
                                                </div>
                                                <div style={{ fontSize: '11.5px', color: '#4B5563', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px' }}>
                                                  {prodSizeKeys.map((s) => {
                                                    const qty = col.sizes?.[s] ?? 0;
                                                    return (
                                                      <div key={s}>
                                                        {s}: <strong>{qty}</strong>
                                                        {Number(qty) === 0 && (
                                                          <span style={{ color: '#DC2626', fontWeight: '800', fontSize: '9.5px', marginLeft: '4px' }}>(Out)</span>
                                                        )}
                                                      </div>
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            </div>

                                            {colNorm.images.length > 1 && (
                                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', paddingTop: '6px', borderTop: '1px solid #F3F4F6' }}>
                                                {colNorm.images.map((ph, phIdx) => (
                                                  <img
                                                    key={phIdx}
                                                    src={ph.url}
                                                    alt={`${col.colorName} ${phIdx + 1}`}
                                                    style={{
                                                      width: '30px',
                                                      height: '40px',
                                                      objectFit: 'cover',
                                                      objectPosition: `${ph.posX ?? 50}% ${ph.posY ?? 0}%`,
                                                      borderRadius: '4px',
                                                      border: '1px solid #E5E7EB'
                                                    }}
                                                  />
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {p.sizeGuideImage && (
                                    <div style={{ textAlign: 'center' }}>
                                      <div style={{ fontSize: '12px', fontWeight: '700', color: '#374151', marginBottom: '6px', textTransform: 'uppercase' }}>
                                        Size Guide Chart
                                      </div>
                                      <img
                                        src={p.sizeGuideImage}
                                        alt="Size Guide"
                                        style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: '#FFF' }}
                                      />
                                    </div>
                                  )}
                                </div>

                                <div style={{ fontSize: '13px', color: '#4B5563', marginBottom: '14px' }}>
                                  <strong>Description:</strong> {p.description || 'No description provided.'}
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid #E5E7EB', paddingTop: '12px' }}>
                                  <button
                                    type="button"
                                    onClick={(e) => handleEdit(e, p)}
                                    style={{ backgroundColor: '#243447', color: '#FFFFFF', border: 'none', padding: '7px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '12.5px' }}
                                  >
                                    Edit Product
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => confirmDelete(e, p)}
                                    style={{ backgroundColor: '#FEE2E2', color: '#991B1B', border: '1px solid #FCA5A5', padding: '7px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '12.5px' }}
                                  >
                                    Delete Product
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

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
                  <span>of {filteredCatalogProducts.length} rows</span>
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
        </div>
      )}

      {/* ================= DELETE MODAL ================= */}
      {showDeleteModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(17,24,39,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ backgroundColor: '#FFF', padding: '24px', borderRadius: '10px', maxWidth: '400px', width: '100%', border: '1px solid #E5E7EB', boxShadow: '0 14px 32px rgba(0,0,0,0.18)', boxSizing: 'border-box' }}>
            <h3 style={{ fontSize: '17px', fontWeight: '700', margin: '0 0 8px', color: '#111827' }}>Confirm Delete</h3>
            <p style={{ fontSize: '13.5px', color: '#4B5563', margin: '0 0 20px', lineHeight: '1.5' }}>
              Are you sure you want to delete <strong>{productToDelete?.name}</strong> from Database?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                style={{ backgroundColor: '#FFFFFF', color: '#374151', padding: '8px 14px', border: '1px solid #D1D5DB', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                style={{ backgroundColor: '#DC2626', color: '#FFF', padding: '8px 14px', border: 'none', borderRadius: '6px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}