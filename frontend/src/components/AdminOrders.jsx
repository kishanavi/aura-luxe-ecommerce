import React, { useState, useEffect, useRef, useMemo } from 'react';
import API from '../services/api';

const ORDER_STATUS_OPTIONS = [
  'Placed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const ALLOWED_NEXT_STATUSES = {
  Placed: ['Placed', 'Shipped', 'Cancelled'],
  Shipped: ['Shipped', 'Out for Delivery', 'Cancelled'],
  'Out for Delivery': ['Out for Delivery', 'Delivered', 'Cancelled'],
  Delivered: ['Delivered'],
  Cancelled: ['Cancelled'],
};

const STATUS_BADGE_STYLES = {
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
  Cancelled: {
    bg: '#FEE2E2',
    color: '#991B1B',
    border: '#FCA5A5',
    dot: '#DC2626',
  },
};

const DEFAULT_ROWS_PER_PAGE = 10;

const getPaginationItems = (current, total) => {
  if (total <= 6) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  if (current <= 5) {
    return [1, 2, 3, 4, 5, '...', total];
  }

  if (current >= total - 4) {
    return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  }

  return [1, '...', current - 1, current, current + 1, '...', total];
};

function OrderStatusBadge({ status }) {
  const style = STATUS_BADGE_STYLES[status] || STATUS_BADGE_STYLES.Placed;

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
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          backgroundColor: style.dot,
        }}
      />
      {status || 'Placed'}
    </span>
  );
}

function OrdersTableSkeleton() {
  const shimmerBox = (width, height = 14, radius = 6) => ({
    width,
    height,
    borderRadius: radius,
    backgroundColor: '#E5E7EB',
    animation: 'orderSkeletonPulse 1.3s ease-in-out infinite',
  });

  return (
    <div>
      <style>{`
        @keyframes orderSkeletonPulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }
      `}</style>
      <div
        style={{
          width: '100%',
          overflowX: 'auto',
          border: '1px solid #E5E7EB',
          borderRadius: '8px',
          backgroundColor: '#FFFFFF',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ backgroundColor: '#243447', color: '#FFFFFF' }}>
              <th style={{ padding: '12px 14px', textAlign: 'left' }}>Order ID</th>
              <th style={{ padding: '12px 14px', textAlign: 'left' }}>Date & Time</th>
              <th style={{ padding: '12px 14px', textAlign: 'left' }}>Customer</th>
              <th style={{ padding: '12px 14px', textAlign: 'left' }}>Total</th>
              <th style={{ padding: '12px 14px', textAlign: 'left' }}>Payment</th>
              <th style={{ padding: '12px 14px', textAlign: 'left' }}>Status</th>
              <th style={{ padding: '12px 14px', textAlign: 'left' }}>Change Status</th>
              <th style={{ padding: '12px 14px', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3, 4].map((rowIdx) => (
              <tr key={rowIdx} style={{ borderBottom: '1px solid #E5E7EB' }}>
                <td style={{ padding: '14px' }}>
                  <div style={shimmerBox('145px', 14)} />
                </td>
                <td style={{ padding: '14px' }}>
                  <div style={{ ...shimmerBox('95px', 13), marginBottom: '6px' }} />
                  <div style={shimmerBox('65px', 11)} />
                </td>
                <td style={{ padding: '14px' }}>
                  <div style={{ ...shimmerBox('115px', 13), marginBottom: '6px' }} />
                  <div style={shimmerBox('150px', 11)} />
                </td>
                <td style={{ padding: '14px' }}>
                  <div style={shimmerBox('85px', 14)} />
                </td>
                <td style={{ padding: '14px' }}>
                  <div style={{ ...shimmerBox('55px', 13), marginBottom: '5px' }} />
                  <div style={shimmerBox('45px', 11)} />
                </td>
                <td style={{ padding: '14px' }}>
                  <div style={shimmerBox('75px', 22, 999)} />
                </td>
                <td style={{ padding: '14px' }}>
                  <div style={shimmerBox('110px', 30, 6)} />
                </td>
                <td style={{ padding: '14px', textAlign: 'right' }}>
                  <div style={{ ...shimmerBox('54px', 28, 6), marginLeft: 'auto' }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_ROWS_PER_PAGE);
  const [currentPage, setCurrentPage] = useState(1);

  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const showTimedSuccess = (msg) => {
    setErrorMsg('');
    setSuccessMsg(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setSuccessMsg('');
    }, 3000);
  };

  const showTimedError = (msg) => {
    setSuccessMsg('');
    setErrorMsg(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setErrorMsg('');
    }, 3500);
  };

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

  const fetchAllOrders = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await API.get('/orders', {
        headers: getAuthHeaders(),
      });
      const list = Array.isArray(res.data?.orders) ? res.data.orders : [];
      setOrders(list);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllOrders();
  }, []);

  const getDisplayPaymentStatus = (ord) => {
    const method = String(ord.paymentMethod || 'COD').toUpperCase();
    const status = ord.orderStatus || 'Placed';
    if (method === 'CARD') return 'Paid';
    if (status === 'Delivered') return 'Paid';
    return ord.paymentStatus === 'Paid' ? 'Paid' : 'Pending';
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      setUpdatingId(orderId);
      const res = await API.patch(
        `/orders/${orderId}/status`,
        { orderStatus: newStatus },
        { headers: getAuthHeaders() }
      );

      const updated = res.data?.order;
      setOrders((prev) =>
        prev.map((ord) => {
          if (ord._id !== orderId) return ord;
          if (updated) return updated;
          const isCodDelivered =
            newStatus === 'Delivered' &&
            String(ord.paymentMethod || 'COD').toUpperCase() === 'COD';
          return {
            ...ord,
            orderStatus: newStatus,
            paymentStatus: isCodDelivered ? 'Paid' : ord.paymentStatus,
          };
        })
      );

      if (selectedOrder?._id === orderId) {
        if (updated) {
          setSelectedOrder(updated);
        } else {
          const isCodDelivered =
            newStatus === 'Delivered' &&
            String(selectedOrder.paymentMethod || 'COD').toUpperCase() === 'COD';
          setSelectedOrder({
            ...selectedOrder,
            orderStatus: newStatus,
            paymentStatus: isCodDelivered ? 'Paid' : selectedOrder.paymentStatus,
          });
        }
      }

      showTimedSuccess(`Order status updated to "${newStatus}".`);
    } catch (err) {
      showTimedError(err?.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdatingId('');
    }
  };

  const formatMoney = (amount) =>
    `LKR ${Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const toLocalDateKey = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const getInitials = (name = '') => {
    const parts = String(name || 'C').trim().split(/\s+/);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (parts[0]?.[0] || 'C').toUpperCase();
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      const currentStatus = ord.orderStatus || 'Placed';

      if (statusFilter !== 'ALL' && currentStatus !== statusFilter) {
        return false;
      }

      if (selectedDate && toLocalDateKey(ord.createdAt) !== selectedDate) {
        return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const addr = ord.shippingAddress || {};
      const fullName = `${addr.firstName || ''} ${addr.lastName || ''}`.toLowerCase();
      return (
        String(ord.orderNumber || '').toLowerCase().includes(q) ||
        String(ord.customerEmail || '').toLowerCase().includes(q) ||
        fullName.includes(q)
      );
    });
  }, [orders, statusFilter, selectedDate, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, selectedDate, searchQuery, rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / rowsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredOrders.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredOrders, currentPage, rowsPerPage]);

  const startItemNumber =
    filteredOrders.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endItemNumber = Math.min(currentPage * rowsPerPage, filteredOrders.length);

  const handleDownloadDatePdf = async () => {
    const targetOrders = selectedDate
      ? orders.filter((o) => toLocalDateKey(o.createdAt) === selectedDate)
      : filteredOrders;

    if (targetOrders.length === 0) {
      showTimedError(
        selectedDate
          ? `No orders found for ${selectedDate} to export.`
          : 'No orders available to export.'
      );
      return;
    }

    const reportLabel = selectedDate
      ? new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      : 'All Filtered Orders';

    const codTotal = targetOrders
      .filter((o) => String(o.paymentMethod || 'COD').toUpperCase() === 'COD')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const cardTotal = targetOrders
      .filter((o) => String(o.paymentMethod || '').toUpperCase() === 'CARD')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const grandTotal = targetOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);

    try {
      const jsPdfModule = await import('jspdf');
      const autoTableModule = await import('jspdf-autotable');
      const jsPDF = jsPdfModule.jsPDF || jsPdfModule.default;
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('AURA LUXE - CUSTOMER ORDERS REPORT', 40, 42);

      doc.setFontSize(10.5);
      doc.setFont(undefined, 'normal');
      doc.text(`Date: ${reportLabel}   |   Total Orders: ${targetOrders.length}`, 40, 60);

      const tableRows = targetOrders.map((ord, idx) => {
        const addr = ord.shippingAddress || {};
        const name = `${addr.firstName || ''} ${addr.lastName || ''}`.trim() || 'Customer';
        const phone = addr.phone || '—';
        const fullAddr = [addr.street || addr.address, addr.apartment, addr.city, addr.postalCode]
          .filter(Boolean)
          .join(', ');

        const itemsLines = (ord.items || [])
          .map((it) => {
            const meta = [it.size, it.color].filter(Boolean).join(' / ');
            return `${it.name}${meta ? ` (${meta})` : ''} x ${it.quantity || 1} — ${formatMoney(
              (Number(it.price) || 0) * (Number(it.quantity) || 1)
            )}`;
          })
          .join('\n');

        const sub = Number(ord.subtotal || 0);
        const deliv = Number(ord.shippingFee || 0);
        const tot = Number(ord.total || 0);
        const method = String(ord.paymentMethod || 'COD').toUpperCase();
        const payState = getDisplayPaymentStatus(ord);

        return [
          String(idx + 1),
          `${ord.orderNumber || ord._id}\n${formatDate(ord.createdAt)} ${formatTime(
            ord.createdAt
          )}\nStatus: ${ord.orderStatus || 'Placed'}`,
          `${name}\nPhone: ${phone}\n${fullAddr}`,
          itemsLines,
          `Sub: ${formatMoney(sub)}\nDel: ${
            deliv > 0 ? formatMoney(deliv) : 'Free'
          }\nTotal: ${formatMoney(tot)}\n${method} (${payState})`,
        ];
      });

      autoTable(doc, {
        startY: 74,
        head: [['#', 'Order & Time', 'Customer & Address', 'Ordered Items', 'Amount']],
        body: tableRows,
        styles: {
          fontSize: 8.5,
          cellPadding: 6,
          valign: 'top',
          lineColor: [209, 213, 219],
          lineWidth: 0.6,
        },
        headStyles: {
          fillColor: [36, 52, 71],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [249, 250, 251],
        },
        columnStyles: {
          0: { cellWidth: 28 },
          1: { cellWidth: 165 },
          2: { cellWidth: 215 },
          3: { cellWidth: 'auto' },
          4: { cellWidth: 150 },
        },
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let finalY = (doc.lastAutoTable?.finalY || 140) + 18;

      if (finalY + 70 > pageHeight - 30) {
        doc.addPage();
        finalY = 46;
      }

      const boxWidth = 260;
      const boxHeight = 64;
      const boxX = pageWidth - 40 - boxWidth;

      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(209, 213, 219);
      doc.roundedRect(boxX, finalY, boxWidth, boxHeight, 6, 6, 'FD');

      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(31, 41, 55);
      doc.text(`COD Total: ${formatMoney(codTotal)}`, boxX + boxWidth - 14, finalY + 18, {
        align: 'right',
      });
      doc.text(`CARD Total: ${formatMoney(cardTotal)}`, boxX + boxWidth - 14, finalY + 34, {
        align: 'right',
      });

      doc.setDrawColor(156, 163, 175);
      doc.line(boxX + 14, finalY + 41, boxX + boxWidth - 14, finalY + 41);

      doc.setFontSize(11.5);
      doc.setTextColor(17, 24, 39);
      doc.text(`Grand Total: ${formatMoney(grandTotal)}`, boxX + boxWidth - 14, finalY + 55, {
        align: 'right',
      });

      const fileSlug = selectedDate ? selectedDate : 'orders-report';
      doc.save(`Aura-Luxe-Orders-${fileSlug}.pdf`);
      showTimedSuccess(`PDF downloaded (${`Aura-Luxe-Orders-${fileSlug}.pdf`}).`);
    } catch (err) {
      console.error('PDF generation failed:', err);
      showTimedError(
        'Please run "npm install jspdf jspdf-autotable" in frontend folder to download PDF.'
      );
    }
  };

  const pillInputStyle = {
    padding: '8px 14px',
    border: '1px solid #D1D5DB',
    borderRadius: '999px',
    fontSize: '13px',
    color: '#111827',
    backgroundColor: '#FFFFFF',
    colorScheme: 'light',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const modalSubtotal = Number(
    selectedOrder?.subtotal ??
      (selectedOrder?.items || []).reduce(
        (sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1),
        0
      )
  );
  const modalDiscount = Number(selectedOrder?.discount || 0);
  const modalTotal = Number(selectedOrder?.total || 0);
  const modalDelivery =
    selectedOrder?.shippingFee !== undefined && selectedOrder?.shippingFee !== null
      ? Number(selectedOrder.shippingFee)
      : Math.max(0, modalTotal - (modalSubtotal - modalDiscount));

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
        .admin-date-input::-webkit-calendar-picker-indicator {
          opacity: 1 !important;
          display: block !important;
          cursor: pointer;
          filter: invert(0.15);
        }
      `}</style>

      {/* Centered Heading matching User Management & Feedbacks */}
      <div style={{ textAlign: 'center', marginBottom: '22px' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: '800', color: '#111827' }}>
          Orders Management
        </h2>
        <p style={{ margin: 0, fontSize: '13.5px', color: '#6B7280' }}>
          Total Orders ({orders.length})
          {selectedDate ? ` • Showing Date: ${selectedDate}` : ''} • Track order progress, update
          status, and export date reports.
        </p>
      </div>

      {/* Filter, Search & Actions Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '18px',
        }}
      >
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', flex: '1 1 380px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 Search Order #, customer, or email..."
            style={{
              ...pillInputStyle,
              minWidth: '210px',
              flex: '1 1 220px',
            }}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              ...pillInputStyle,
              color: '#374151',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">Status: All ({orders.length})</option>
            {ORDER_STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="admin-date-input"
              aria-label="Filter or export by date"
              style={{
                ...pillInputStyle,
                color: '#374151',
                fontWeight: '600',
              }}
            />
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate('')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '999px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#F9FAFB',
                  color: '#374151',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleDownloadDatePdf}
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
            📄 Export PDF
          </button>

          <button
            type="button"
            onClick={fetchAllOrders}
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

      {successMsg && (
        <div
          style={{
            marginBottom: '16px',
            padding: '11px 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            backgroundColor: '#DCFCE7',
            color: '#166534',
            border: '1px solid #86EFAC',
          }}
        >
          {successMsg}
        </div>
      )}

      {loading ? (
        <OrdersTableSkeleton />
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
          No orders found for the selected filter.
        </div>
      ) : (
        <>
          <div
            style={{
              width: '100%',
              overflowX: 'auto',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px',
                backgroundColor: '#FFFFFF',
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
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Order ID</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Date & Time</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Customer</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Total</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Payment</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Status</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Change Status</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700', textAlign: 'right' }}>
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {paginatedOrders.map((ord) => {
                  const addr = ord.shippingAddress || {};
                  const customerName =
                    `${addr.firstName || ''} ${addr.lastName || ''}`.trim() || 'Customer';
                  const currentStatus = ord.orderStatus || 'Placed';
                  const isLocked = currentStatus === 'Delivered' || currentStatus === 'Cancelled';
                  const isBusy = updatingId === ord._id || isLocked;
                  const payMethod = String(ord.paymentMethod || 'COD').toUpperCase();
                  const payDisplay = getDisplayPaymentStatus(ord);
                  const dropdownOptions = ALLOWED_NEXT_STATUSES[currentStatus] || [currentStatus];

                  return (
                    <tr
                      key={ord._id}
                      style={{
                        borderBottom: '1px solid #E5E7EB',
                        backgroundColor: '#FFFFFF',
                        verticalAlign: 'middle',
                      }}
                    >
                      <td style={{ padding: '12px 14px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                        {ord.orderNumber || ord._id}
                      </td>
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: '600', color: '#111827' }}>
                          {formatDate(ord.createdAt)}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#6B7280', marginTop: '2px' }}>
                          {formatTime(ord.createdAt)}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span
                            style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '50%',
                              backgroundColor: '#EEF2FF',
                              color: '#3730A3',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(customerName)}
                          </span>
                          <div>
                            <div style={{ fontWeight: '700', color: '#111827' }}>{customerName}</div>
                            <div style={{ fontSize: '12px', color: '#6B7280' }}>
                              {ord.customerEmail || addr.phone || ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                        {formatMoney(ord.total)}
                      </td>
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: '600', color: '#111827' }}>{payMethod}</div>
                        <div style={{ fontSize: '11.5px', color: '#6B7280' }}>{payDisplay}</div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <OrderStatusBadge status={currentStatus} />
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <select
                          value={currentStatus}
                          disabled={isBusy}
                          onChange={(e) => handleStatusChange(ord._id, e.target.value)}
                          style={{
                            padding: '6px 10px',
                            border: '1px solid #D1D5DB',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: '#111827',
                            backgroundColor: isLocked ? '#F3F4F6' : '#FFFFFF',
                            cursor: isLocked ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {dropdownOptions.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: '1px solid #D1D5DB',
                            backgroundColor: '#FFFFFF',
                            color: '#111827',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer',
                          }}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* BOTTOM PAGINATION & ROWS PER PAGE BAR */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginTop: '14px',
              fontSize: '13px',
              color: '#4B5563',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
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
              <span>
                ({startItemNumber}–{endItemNumber} of <strong>{filteredOrders.length}</strong> rows)
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: currentPage === 1 ? '#F3F4F6' : '#FFFFFF',
                  color: currentPage === 1 ? '#9CA3AF' : '#111827',
                  fontSize: '12.5px',
                  fontWeight: '600',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                ‹
              </button>

              {getPaginationItems(currentPage, totalPages).map((item, idx) => {
                if (item === '...') {
                  return (
                    <span
                      key={`dots-${idx}`}
                      style={{
                        padding: '5px 6px',
                        color: '#6B7280',
                        fontWeight: '700',
                        userSelect: 'none',
                      }}
                    >
                      ...
                    </span>
                  );
                }

                const isActive = item === currentPage;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCurrentPage(item)}
                    style={{
                      minWidth: '32px',
                      padding: '5px 9px',
                      borderRadius: '6px',
                      border: '1px solid',
                      borderColor: isActive ? '#243447' : '#D1D5DB',
                      backgroundColor: isActive ? '#243447' : '#FFFFFF',
                      color: isActive ? '#FFFFFF' : '#111827',
                      fontSize: '12.5px',
                      fontWeight: '700',
                      cursor: 'pointer',
                    }}
                  >
                    {item}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: currentPage === totalPages ? '#F3F4F6' : '#FFFFFF',
                  color: currentPage === totalPages ? '#9CA3AF' : '#111827',
                  fontSize: '12.5px',
                  fontWeight: '600',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                ›
              </button>
            </div>
          </div>
        </>
      )}

      {/* ORDER DETAIL MODAL */}
      {selectedOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(17, 24, 39, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '580px',
              maxHeight: '85vh',
              overflowY: 'auto',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '10px',
              padding: '24px',
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.18)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
                marginBottom: '12px',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#111827' }}>
                  Order {selectedOrder.orderNumber || selectedOrder._id}
                </h3>
                <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '4px' }}>
                  Placed on {formatDate(selectedOrder.createdAt)} at{' '}
                  {formatTime(selectedOrder.createdAt)}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#111827',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <OrderStatusBadge status={selectedOrder.orderStatus || 'Placed'} />
            </div>

            <div
              style={{
                fontSize: '13.5px',
                lineHeight: '1.65',
                color: '#1F2937',
                marginBottom: '16px',
                padding: '12px 14px',
                backgroundColor: '#F9FAFB',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
              }}
            >
              <div>
                <strong>Customer:</strong> {selectedOrder.shippingAddress?.firstName}{' '}
                {selectedOrder.shippingAddress?.lastName} ({selectedOrder.customerEmail})
              </div>
              <div>
                <strong>Phone:</strong> {selectedOrder.shippingAddress?.phone || '—'}
              </div>
              <div>
                <strong>Address:</strong>{' '}
                {selectedOrder.shippingAddress?.street || selectedOrder.shippingAddress?.address},{' '}
                {selectedOrder.shippingAddress?.city} {selectedOrder.shippingAddress?.postalCode}
              </div>
              <div>
                <strong>Payment:</strong>{' '}
                {String(selectedOrder.paymentMethod || 'COD').toUpperCase()} (
                {getDisplayPaymentStatus(selectedOrder)})
              </div>
            </div>

            <div
              style={{
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                backgroundColor: '#FFFFFF',
                marginBottom: '16px',
                overflow: 'hidden',
              }}
            >
              {(selectedOrder.items || []).map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '10px 14px',
                    borderBottom:
                      idx < (selectedOrder.items || []).length - 1
                        ? '1px solid #E5E7EB'
                        : 'none',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{
                          width: '48px',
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
                          width: '48px',
                          height: '48px',
                          borderRadius: '6px',
                          border: '1px solid #E5E7EB',
                          backgroundColor: '#F3F4F6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '11px',
                          color: '#9CA3AF',
                          flexShrink: 0,
                        }}
                      >
                        No Img
                      </div>
                    )}

                    <div>
                      <div style={{ fontWeight: '600', color: '#111827' }}>{item.name}</div>
                      <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '2px' }}>
                        {item.size ? `Size: ${item.size}` : ''}
                        {item.size && item.color ? ' | ' : ''}
                        {item.color ? `Color: ${item.color}` : ''}
                        {item.size || item.color ? ' | ' : ''}
                        Qty: {item.quantity || 1}
                      </div>
                    </div>
                  </div>

                  <strong style={{ whiteSpace: 'nowrap', color: '#111827' }}>
                    {formatMoney((Number(item.price) || 0) * (Number(item.quantity) || 1))}
                  </strong>
                </div>
              ))}
            </div>

            <div
              style={{
                borderTop: '1px solid #E5E7EB',
                paddingTop: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                fontSize: '13.5px',
                color: '#374151',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Items Subtotal</span>
                <span>{formatMoney(modalSubtotal)}</span>
              </div>

              {modalDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669' }}>
                  <span>Discount</span>
                  <span>- {formatMoney(modalDiscount)}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Delivery Charge</span>
                <span>{modalDelivery > 0 ? formatMoney(modalDelivery) : 'Free'}</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '15.5px',
                  fontWeight: '700',
                  color: '#111827',
                  borderTop: '1px solid #E5E7EB',
                  paddingTop: '8px',
                  marginTop: '4px',
                }}
              >
                <span>Total</span>
                <span>{formatMoney(modalTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}