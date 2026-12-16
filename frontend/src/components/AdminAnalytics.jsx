import React, { useState, useEffect, useMemo } from 'react';
import API from '../services/api';

const ORDER_STATUSES = [
  'Placed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const STATUS_COLORS = {
  Placed: '#D97706',
  Shipped: '#2563EB',
  'Out for Delivery': '#7C3AED',
  Delivered: '#16A34A',
  Cancelled: '#DC2626',
};

function AnalyticsSkeleton() {
  const boxStyle = (width, height, radius = 8) => ({
    width,
    height,
    borderRadius: radius,
    backgroundColor: '#E5E7EB',
    animation: 'analyticsPulse 1.3s ease-in-out infinite',
  });

  return (
    <div>
      <style>{`
        @keyframes analyticsPulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }
      `}</style>

      <div
        className="analytics-four-cards-grid"
        style={{
          marginBottom: '20px',
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              padding: '16px',
              borderRadius: '10px',
              border: '1px solid #E5E7EB',
              backgroundColor: '#FFFFFF',
            }}
          >
            <div style={{ ...boxStyle('95px', 12, 5), marginBottom: '10px' }} />
            <div style={boxStyle('125px', 22, 6)} />
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '18px',
          marginBottom: '20px',
        }}
      >
        {[0, 1].map((i) => (
          <div
            key={i}
            style={{
              padding: '20px',
              borderRadius: '10px',
              border: '1px solid #E5E7EB',
              backgroundColor: '#FFFFFF',
            }}
          >
            <div style={{ ...boxStyle('160px', 16, 5), marginBottom: '16px' }} />
            <div style={boxStyle('100%', 200, 8)} />
          </div>
        ))}
      </div>

      <div
        style={{
          padding: '20px',
          borderRadius: '10px',
          border: '1px solid #E5E7EB',
          backgroundColor: '#FFFFFF',
        }}
      >
        <div style={{ ...boxStyle('190px', 16, 5), marginBottom: '14px' }} />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ ...boxStyle('100%', 44, 6), marginBottom: '10px' }} />
        ))}
      </div>
    </div>
  );
}

export default function AdminAnalytics() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [rangeFilter, setRangeFilter] = useState('ALL'); // 'ALL' | '7D' | '30D'
  const [selectedDate, setSelectedDate] = useState('');
  const [topLimit, setTopLimit] = useState(5); // 5 | 10
  const [itemSearch, setItemSearch] = useState('');

  const getAuthHeaders = () => {
    const token =
      localStorage.getItem('adminToken') ||
      localStorage.getItem('token') ||
      sessionStorage.getItem('adminToken') ||
      sessionStorage.getItem('token');

    const isAdminAuth =
      localStorage.getItem('isAdminAuthenticated') === 'true' ||
      sessionStorage.getItem('isAdminAuthenticated') === 'true';

    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (isAdminAuth) {
      headers['x-admin-auth'] = 'true';
    }
    return headers;
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await API.get('/orders', {
        headers: getAuthHeaders(),
      });
      const list = Array.isArray(res.data?.orders) ? res.data.orders : [];
      setOrders(list);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to load analytics data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const toLocalDateKey = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const formatMoney = (amount) =>
    `LKR ${Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatCompactMoney = (amount) => {
    const num = Number(amount || 0);
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return String(Math.round(num));
  };

  const handleQuickRangeSelect = (range) => {
    setRangeFilter(range);
    setSelectedDate('');
  };

  const handleDateChange = (val) => {
    setSelectedDate(val);
    if (val) {
      setRangeFilter('CUSTOM');
    } else if (rangeFilter === 'CUSTOM') {
      setRangeFilter('ALL');
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      if (selectedDate) {
        return toLocalDateKey(ord.createdAt) === selectedDate;
      }

      if (rangeFilter === 'ALL' || rangeFilter === 'CUSTOM') return true;
      const days = rangeFilter === '7D' ? 7 : 30;
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
      const ts = ord.createdAt ? new Date(ord.createdAt).getTime() : 0;
      return !Number.isNaN(ts) && ts >= cutoff;
    });
  }, [orders, rangeFilter, selectedDate]);

  const analytics = useMemo(() => {
    let totalRevenue = 0;
    let validOrderCount = 0;
    let cancelledCount = 0;

    let codRevenue = 0;
    let codOrders = 0;
    let cardRevenue = 0;
    let cardOrders = 0;

    const statusCounts = {};
    ORDER_STATUSES.forEach((st) => {
      statusCounts[st] = 0;
    });

    const dateBucketMap = new Map();
    const productMap = new Map();

    filteredOrders.forEach((ord) => {
      const status = ord.orderStatus || 'Placed';
      statusCounts[status] = (statusCounts[status] || 0) + 1;

      const isCancelled = String(status).toLowerCase() === 'cancelled';
      if (isCancelled) {
        cancelledCount += 1;
        return;
      }

      const rawTotal = Number(ord.total);
      const orderTotal = Number.isFinite(rawTotal) && rawTotal > 0 ? rawTotal : 0;
      totalRevenue += orderTotal;
      validOrderCount += 1;

      const method = String(ord.paymentMethod || 'COD').toUpperCase();
      if (method === 'CARD') {
        cardRevenue += orderTotal;
        cardOrders += 1;
      } else {
        codRevenue += orderTotal;
        codOrders += 1;
      }

      const dateObj = ord.createdAt ? new Date(ord.createdAt) : new Date();
      const validDate = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj;
      const dateKey = `${validDate.getFullYear()}-${String(validDate.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(validDate.getDate()).padStart(2, '0')}`;
      const label = validDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });

      const currentBucket = dateBucketMap.get(dateKey) || {
        dateKey,
        label,
        revenue: 0,
        orders: 0,
      };
      currentBucket.revenue += orderTotal;
      currentBucket.orders += 1;
      dateBucketMap.set(dateKey, currentBucket);

      (Array.isArray(ord.items) ? ord.items : []).forEach((item) => {
        const rawQty = Number(item.quantity);
        const qty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;
        const rawPrice = Number(item.price);
        const unitPrice = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
        const lineTotal = qty * unitPrice;
        const itemName = String(item.name || 'Clothing Item').trim();
        const itemKey = String(item.productId || item._id || itemName || 'Item').trim();

        const existingProd = productMap.get(itemKey) || {
          key: itemKey,
          name: itemName || 'Clothing Item',
          image: item.image || '',
          unitsSold: 0,
          revenue: 0,
        };
        existingProd.unitsSold += qty;
        existingProd.revenue += lineTotal;
        if (!existingProd.image && item.image) {
          existingProd.image = item.image;
        }
        productMap.set(itemKey, existingProd);
      });
    });

    const totalAllOrders = filteredOrders.length;

    const timelineSeries = Array.from(dateBucketMap.values())
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
      .slice(-7);

    const allRankedProducts = Array.from(productMap.values())
      .map((p) => ({
        ...p,
        avgUnitPrice: p.unitsSold > 0 ? p.revenue / p.unitsSold : 0,
      }))
      .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue);

    return {
      totalRevenue,
      totalAllOrders,
      validOrderCount,
      cancelledCount,
      codRevenue,
      codOrders,
      cardRevenue,
      cardOrders,
      statusCounts,
      timelineSeries,
      allRankedProducts,
    };
  }, [filteredOrders]);

  const visibleTopProducts = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    const searched = q
      ? analytics.allRankedProducts.filter((p) => p.name.toLowerCase().includes(q))
      : analytics.allRankedProducts;
    return searched.slice(0, topLimit);
  }, [analytics.allRankedProducts, itemSearch, topLimit]);

  const maxRevenueInChart = Math.max(
    1,
    ...analytics.timelineSeries.map((d) => Number(d.revenue || 0))
  );

  const maxOrdersInChart = Math.max(
    1,
    ...analytics.timelineSeries.map((d) => Number(d.orders || 0))
  );

  const maxStatusCount = Math.max(
    1,
    ...ORDER_STATUSES.map((st) => Number(analytics.statusCounts[st] || 0))
  );

  const pillBtnStyle = (active) => ({
    padding: '7px 14px',
    borderRadius: '999px',
    border: active ? '1px solid #243447' : '1px solid #D1D5DB',
    backgroundColor: active ? '#243447' : '#FFFFFF',
    color: active ? '#FFFFFF' : '#374151',
    fontSize: '12.5px',
    fontWeight: '700',
    cursor: 'pointer',
  });

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '10px',
        border: '1px solid #E5E7EB',
        padding: '24px',
        fontFamily: 'sans-serif',
        color: '#111827',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        .analytics-date-input::-webkit-calendar-picker-indicator {
          opacity: 1 !important;
          display: block !important;
          cursor: pointer;
          filter: invert(0.15);
        }

        .analytics-four-cards-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }

        @media (max-width: 1180px) {
          .analytics-four-cards-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .analytics-four-cards-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div style={{ textAlign: 'center', marginBottom: '22px' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: '800', color: '#111827' }}>
          Dashboard Analytics
        </h2>
        <p style={{ margin: 0, fontSize: '13.5px', color: '#6B7280' }}>
          Sales revenue, payment breakdown, order counts, and top-selling clothing items.
        </p>
      </div>

      {/* Filter & Refresh Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => handleQuickRangeSelect('ALL')}
            style={pillBtnStyle(rangeFilter === 'ALL' && !selectedDate)}
          >
            All Time
          </button>
          <button
            type="button"
            onClick={() => handleQuickRangeSelect('30D')}
            style={pillBtnStyle(rangeFilter === '30D' && !selectedDate)}
          >
            Last 30 Days
          </button>
          <button
            type="button"
            onClick={() => handleQuickRangeSelect('7D')}
            style={pillBtnStyle(rangeFilter === '7D' && !selectedDate)}
          >
            Last 7 Days
          </button>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className="analytics-date-input"
            aria-label="Filter analytics by specific date"
            style={{
              padding: '6px 12px',
              borderRadius: '999px',
              border: selectedDate ? '1px solid #243447' : '1px solid #D1D5DB',
              backgroundColor: '#FFFFFF',
              color: '#111827',
              fontSize: '12.5px',
              fontWeight: '600',
              colorScheme: 'light',
            }}
          />

          {(selectedDate || rangeFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSelectedDate('');
                setRangeFilter('ALL');
                setItemSearch('');
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid #D1D5DB',
                backgroundColor: '#F9FAFB',
                color: '#374151',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Reset
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={fetchOrders}
          style={{
            backgroundColor: '#FFFFFF',
            color: '#111827',
            border: '1px solid #D1D5DB',
            borderRadius: '8px',
            padding: '8px 14px',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          ↻ Refresh
        </button>
      </div>

      {errorMsg && (
        <div
          style={{
            marginBottom: '16px',
            padding: '11px 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            backgroundColor: '#FEE2E2',
            color: '#B91C1C',
            border: '1px solid #FCA5A5',
          }}
        >
          {errorMsg}
        </div>
      )}

      {loading ? (
        <AnalyticsSkeleton />
      ) : filteredOrders.length === 0 ? (
        <div
          style={{
            padding: '32px 16px',
            textAlign: 'center',
            border: '1px dashed #D1D5DB',
            borderRadius: '8px',
            fontSize: '14px',
            color: '#6B7280',
          }}
        >
          No orders available for analytics in the selected filter.
        </div>
      ) : (
        <>
          {/* ALL 4 SUMMARY CARDS IN ONE ROW */}
          <div
            className="analytics-four-cards-grid"
            style={{
              marginBottom: '22px',
            }}
          >
            <div
              style={{
                padding: '15px 16px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#F9FAFB',
                minWidth: 0,
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: '700', color: '#6B7280', marginBottom: '5px' }}>
                TOTAL REVENUE
              </div>
              <div style={{ fontSize: '18px', fontWeight: '800', color: '#111827', whiteSpace: 'nowrap' }}>
                {formatMoney(analytics.totalRevenue)}
              </div>
              <div style={{ fontSize: '11px', color: '#166534', marginTop: '4px', fontWeight: '600' }}>
                Excludes {analytics.cancelledCount} cancelled
              </div>
            </div>

            <div
              style={{
                padding: '15px 16px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#F9FAFB',
                minWidth: 0,
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: '700', color: '#6B7280', marginBottom: '5px' }}>
                TOTAL ORDERS
              </div>
              <div style={{ fontSize: '18px', fontWeight: '800', color: '#111827' }}>
                {analytics.totalAllOrders}
              </div>
              <div style={{ fontSize: '11px', color: '#4B5563', marginTop: '4px' }}>
                Active: {analytics.validOrderCount} • Cancelled: {analytics.cancelledCount}
              </div>
            </div>

            <div
              style={{
                padding: '15px 16px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '5px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#6B7280' }}>
                  COD REVENUE
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    color: '#374151',
                    backgroundColor: '#F3F4F6',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {analytics.codOrders} orders
                </span>
              </div>
              <div style={{ fontSize: '18px', fontWeight: '800', color: '#111827', whiteSpace: 'nowrap' }}>
                {formatMoney(analytics.codRevenue)}
              </div>
              <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '4px' }}>
                Cash on Delivery
              </div>
            </div>

            <div
              style={{
                padding: '15px 16px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '5px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#6B7280' }}>
                  CARD REVENUE
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    color: '#374151',
                    backgroundColor: '#F3F4F6',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {analytics.cardOrders} orders
                </span>
              </div>
              <div style={{ fontSize: '18px', fontWeight: '800', color: '#111827', whiteSpace: 'nowrap' }}>
                {formatMoney(analytics.cardRevenue)}
              </div>
              <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '4px' }}>
                Online Card Payments
              </div>
            </div>
          </div>

          {/* CHARTS: TOTAL REVENUE & ORDER COUNTS */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '18px',
              marginBottom: '22px',
            }}
          >
            <div
              style={{
                padding: '20px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
              }}
            >
              <div style={{ marginBottom: '14px' }}>
                <h3 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: '700', color: '#111827' }}>
                  Total Revenue Chart
                </h3>
                <p style={{ margin: 0, fontSize: '12px', color: '#6B7280' }}>
                  Recent order dates revenue (LKR)
                </p>
              </div>

              {analytics.timelineSeries.length === 0 ? (
                <div style={{ padding: '40px 12px', textAlign: 'center', fontSize: '13px', color: '#6B7280' }}>
                  No revenue data to display.
                </div>
              ) : (
                <div
                  style={{
                    height: '190px',
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: '12px',
                    padding: '12px 8px 6px',
                    borderBottom: '1px solid #E5E7EB',
                  }}
                >
                  {analytics.timelineSeries.map((pt) => {
                    const heightPct = Math.max(
                      6,
                      Math.round((Number(pt.revenue || 0) / maxRevenueInChart) * 100)
                    );
                    return (
                      <div
                        key={pt.dateKey}
                        style={{
                          flex: 1,
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-end',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#374151', whiteSpace: 'nowrap' }}>
                          {formatCompactMoney(pt.revenue)}
                        </span>
                        <div
                          title={`${pt.label}: ${formatMoney(pt.revenue)}`}
                          style={{
                            width: '100%',
                            maxWidth: '38px',
                            height: `${heightPct}%`,
                            backgroundColor: '#243447',
                            borderRadius: '6px 6px 0 0',
                            transition: 'height 0.25s ease',
                          }}
                        />
                        <span style={{ fontSize: '11px', color: '#6B7280', whiteSpace: 'nowrap' }}>
                          {pt.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              style={{
                padding: '20px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
              }}
            >
              <div style={{ marginBottom: '14px' }}>
                <h3 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: '700', color: '#111827' }}>
                  Order Counts Chart
                </h3>
                <p style={{ margin: 0, fontSize: '12px', color: '#6B7280' }}>
                  Orders count by date & current order status
                </p>
              </div>

              <div
                style={{
                  height: '110px',
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: '10px',
                  padding: '8px 6px 4px',
                  borderBottom: '1px solid #E5E7EB',
                  marginBottom: '12px',
                }}
              >
                {analytics.timelineSeries.map((pt) => {
                  const pct = Math.max(
                    10,
                    Math.round((Number(pt.orders || 0) / maxOrdersInChart) * 100)
                  );
                  return (
                    <div
                      key={pt.dateKey}
                      style={{
                        flex: 1,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#111827' }}>
                        {pt.orders}
                      </span>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: '32px',
                          height: `${pct}%`,
                          backgroundColor: '#3B82F6',
                          borderRadius: '5px 5px 0 0',
                        }}
                      />
                      <span style={{ fontSize: '10.5px', color: '#6B7280', whiteSpace: 'nowrap' }}>
                        {pt.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {ORDER_STATUSES.map((st) => {
                  const cnt = analytics.statusCounts[st] || 0;
                  const barPct = Math.round((cnt / maxStatusCount) * 100);
                  return (
                    <div key={st} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                      <span style={{ width: '115px', color: '#374151', fontWeight: '600', flexShrink: 0 }}>
                        {st}
                      </span>
                      <div
                        style={{
                          flex: 1,
                          height: '8px',
                          backgroundColor: '#F3F4F6',
                          borderRadius: '999px',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${barPct}%`,
                            height: '100%',
                            backgroundColor: STATUS_COLORS[st] || '#243447',
                            borderRadius: '999px',
                          }}
                        />
                      </div>
                      <span style={{ width: '28px', textAlign: 'right', fontWeight: '700', color: '#111827' }}>
                        {cnt}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* TOP-SELLING CLOTHING ITEMS */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '12px',
              }}
            >
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: '700', color: '#111827' }}>
                  Top-Selling Clothing Items
                </h3>
                <p style={{ margin: 0, fontSize: '12.5px', color: '#6B7280' }}>
                  Ranked by units sold across non-cancelled orders
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  type="text"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder="🔍 Search item..."
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    border: '1px solid #D1D5DB',
                    fontSize: '12.5px',
                    color: '#111827',
                    backgroundColor: '#FFFFFF',
                  }}
                />

                <button
                  type="button"
                  onClick={() => setTopLimit((prev) => (prev === 5 ? 10 : 5))}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    border: '1px solid #D1D5DB',
                    backgroundColor: '#FFFFFF',
                    color: '#111827',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  Showing Top {topLimit} (Switch to Top {topLimit === 5 ? 10 : 5})
                </button>
              </div>
            </div>

            {visibleTopProducts.length === 0 ? (
              <div
                style={{
                  padding: '24px',
                  textAlign: 'center',
                  border: '1px dashed #D1D5DB',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  color: '#6B7280',
                }}
              >
                No matching clothing item sales data found.
              </div>
            ) : (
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
                      <th style={{ padding: '12px 14px', fontWeight: '700' }}>#</th>
                      <th style={{ padding: '12px 14px', fontWeight: '700' }}>Clothing Item</th>
                      <th style={{ padding: '12px 14px', fontWeight: '700' }}>Units Sold</th>
                      <th style={{ padding: '12px 14px', fontWeight: '700' }}>Avg Price</th>
                      <th style={{ padding: '12px 14px', fontWeight: '700', textAlign: 'right' }}>
                        Generated Revenue
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleTopProducts.map((prod, index) => (
                      <tr
                        key={prod.key}
                        style={{
                          borderBottom: '1px solid #E5E7EB',
                          backgroundColor: '#FFFFFF',
                        }}
                      >
                        <td style={{ padding: '12px 14px', fontWeight: '700', color: '#4B5563' }}>
                          {index + 1}
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {prod.image ? (
                              <img
                                src={prod.image}
                                alt={prod.name}
                                style={{
                                  width: '38px',
                                  height: '48px',
                                  objectFit: 'cover',
                                  borderRadius: '6px',
                                  border: '1px solid #E5E7EB',
                                  flexShrink: 0,
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: '38px',
                                  height: '48px',
                                  borderRadius: '6px',
                                  backgroundColor: '#F3F4F6',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '10px',
                                  color: '#9CA3AF',
                                  flexShrink: 0,
                                }}
                              >
                                Item
                              </div>
                            )}
                            <span style={{ fontWeight: '700', color: '#111827' }}>{prod.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: '12px 14px', fontWeight: '700', color: '#111827' }}>
                          {prod.unitsSold} pcs
                        </td>
                        <td style={{ padding: '12px 14px', color: '#374151', whiteSpace: 'nowrap' }}>
                          {formatMoney(prod.avgUnitPrice)}
                        </td>
                        <td
                          style={{
                            padding: '12px 14px',
                            fontWeight: '700',
                            color: '#111827',
                            textAlign: 'right',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatMoney(prod.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}