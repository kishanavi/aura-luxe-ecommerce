import React, { useState, useEffect, useMemo } from 'react';
import API from '../services/api';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // Expanded row ID + cached orders for that user
  const [expandedUserId, setExpandedUserId] = useState(null);
  const [userOrdersMap, setUserOrdersMap] = useState({});
  const [loadingOrdersId, setLoadingOrdersId] = useState(null);

  // Pagination states
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Block / Unblock Confirmation Pop-up
  const [blockModal, setBlockModal] = useState({
    open: false,
    user: null,
    reason: '',
    submitting: false,
  });

  const formatLKR = (val) =>
    `LKR ${Number(val || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (dateVal) => {
    if (!dateVal) return '—';
    return new Date(dateVal).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await API.get('/admin/users');
      setUsers(Array.isArray(res.data?.users) ? res.data.users : []);
    } catch (err) {
      console.error('Error loading registered users:', err);
      setStatusMsg({ type: 'error', text: 'Failed to load customer accounts.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, rowsPerPage]);

  const handleToggleDetails = async (userObj) => {
    const id = userObj._id;

    if (expandedUserId === id) {
      setExpandedUserId(null);
      return;
    }

    setExpandedUserId(id);

    if (userOrdersMap[id]) return;

    try {
      setLoadingOrdersId(id);
      const res = await API.get(`/admin/users/${id}/orders`);
      const fetchedOrders = Array.isArray(res.data?.orders) ? res.data.orders : [];
      const freshCustomer = res.data?.customer;

      if (freshCustomer) {
        setUsers((prev) =>
          prev.map((u) => (u._id === id ? { ...u, ...freshCustomer } : u))
        );
      }

      setUserOrdersMap((prev) => ({
        ...prev,
        [id]: fetchedOrders,
      }));
    } catch (err) {
      console.error('Error fetching order history:', err);
      setUserOrdersMap((prev) => ({
        ...prev,
        [id]: [],
      }));
    } finally {
      setLoadingOrdersId(null);
    }
  };

  const openBlockPopup = (userObj) => {
    setBlockModal({
      open: true,
      user: userObj,
      reason: userObj.blockedReason || '',
      submitting: false,
    });
  };

  const handleConfirmBlockToggle = async () => {
    const targetUser = blockModal.user;
    if (!targetUser) return;

    const nextBlocked = !targetUser.isBlocked;
    const cleanReason = nextBlocked ? blockModal.reason.trim() : '';

    try {
      setBlockModal((prev) => ({ ...prev, submitting: true }));
      const res = await API.patch(`/admin/users/${targetUser._id}/block`, {
        isBlocked: nextBlocked,
        blockedReason: cleanReason,
      });

      const updatedReason =
        res.data?.user?.blockedReason !== undefined
          ? res.data.user.blockedReason
          : cleanReason;

      setUsers((prev) =>
        prev.map((u) =>
          u._id === targetUser._id
            ? {
                ...u,
                isBlocked: nextBlocked,
                blockedReason: updatedReason,
              }
            : u
        )
      );

      setStatusMsg({
        type: 'success',
        text:
          res.data?.message ||
          (nextBlocked ? 'Account blocked.' : 'Account unblocked.'),
      });
      setBlockModal({ open: false, user: null, reason: '', submitting: false });
    } catch (err) {
      console.error('Error updating block status:', err);
      setStatusMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to update account status.',
      });
      setBlockModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === 'ACTIVE' && u.isBlocked) return false;
      if (statusFilter === 'BLOCKED' && !u.isBlocked) return false;
      if (!q) return true;

      const nameMatch = String(u.name || '').toLowerCase().includes(q);
      const emailMatch = String(u.email || '').toLowerCase().includes(q);
      const phoneMatch = String(u.resolvedPhone || '').toLowerCase().includes(q);
      const cityMatch = String(u.resolvedAddress?.city || '').toLowerCase().includes(q);
      const reasonMatch = String(u.blockedReason || '').toLowerCase().includes(q);
      return nameMatch || emailMatch || phoneMatch || cityMatch || reasonMatch;
    });
  }, [users, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedUsers = useMemo(() => {
    const startIdx = (safePage - 1) * rowsPerPage;
    return filteredUsers.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredUsers, safePage, rowsPerPage]);

  const getInitials = (name = '') => {
    const parts = String(name || 'U').trim().split(/\s+/);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (parts[0]?.[0] || 'U').toUpperCase();
  };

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
        .um-reason-input {
          width: 100%;
          padding: 10px 12px;
          border-radius: 6px;
          border: 1px solid #D1D5DB;
          background-color: #FFFFFF !important;
          color: #111827 !important;
          font-size: 13px;
          box-sizing: border-box;
          outline: none;
        }
        .um-reason-input::placeholder {
          color: #6B7280 !important;
        }
        .um-reason-input:focus {
          border-color: #1F2937;
        }
        .um-expand-grid {
          display: grid;
          grid-template-columns: 1.15fr 1fr;
          gap: 18px;
          align-items: start;
        }
        @media (max-width: 820px) {
          .um-expand-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Title Header */}
      <div style={{ textAlign: 'center', marginBottom: '22px' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: '800', color: '#111827' }}>
          User Management
        </h2>
        <p style={{ margin: 0, fontSize: '13.5px', color: '#6B7280' }}>
          View registered customers ({users.length}), inspect details & order history below each row, and manage access.
        </p>
      </div>

      {/* Filter Toolbar */}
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
            placeholder="🔍 Search by name, email, phone, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              minWidth: '230px',
              flex: '1 1 240px',
              padding: '8px 14px',
              border: '1px solid #D1D5DB',
              borderRadius: '999px',
              fontSize: '13px',
              backgroundColor: '#FFFFFF',
              color: '#111827',
              outline: 'none',
            }}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '8px 14px',
              border: '1px solid #D1D5DB',
              borderRadius: '999px',
              fontSize: '13px',
              backgroundColor: '#FFFFFF',
              color: '#374151',
              fontWeight: '600',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="ALL">Status: All</option>
            <option value="ACTIVE">Status: Active</option>
            <option value="BLOCKED">Status: Blocked</option>
          </select>
        </div>

        <button
          type="button"
          onClick={fetchUsers}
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

      {statusMsg.text && (
        <div
          style={{
            marginBottom: '16px',
            padding: '11px 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            backgroundColor: statusMsg.type === 'success' ? '#DCFCE7' : '#FEE2E2',
            color: statusMsg.type === 'success' ? '#166534' : '#B91C1C',
            border: `1px solid ${statusMsg.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
          }}
        >
          {statusMsg.text}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '28px 0', textAlign: 'center', color: '#6B7280', fontSize: '14px' }}>
          Loading registered customers...
        </div>
      ) : paginatedUsers.length === 0 ? (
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
          No customer accounts found.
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
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Full Name</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Email</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Phone & Address</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Status</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Orders</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Joined Date</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700', textAlign: 'right' }}>
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {paginatedUsers.map((u) => {
                  const addr = u.resolvedAddress;
                  const addrShort = addr
                    ? [addr.street, addr.city].filter(Boolean).join(', ')
                    : 'No address saved yet';
                  const isExpanded = expandedUserId === u._id;
                  const savedAddrs = Array.isArray(u.addresses) ? u.addresses : [];
                  const loadedOrders = userOrdersMap[u._id] || [];
                  const isLoadingOrders = loadingOrdersId === u._id;

                  return (
                    <React.Fragment key={u._id}>
                      <tr
                        style={{
                          borderBottom: isExpanded ? 'none' : '1px solid #E5E7EB',
                          backgroundColor: isExpanded ? '#F8FAFC' : '#FFFFFF',
                          verticalAlign: 'middle',
                        }}
                      >
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span
                              title={u.isBlocked ? 'Blocked' : 'Active'}
                              style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                backgroundColor: u.isBlocked ? '#DC2626' : '#16A34A',
                                flexShrink: 0,
                              }}
                            />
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
                              {getInitials(u.name)}
                            </span>
                            <div>
                              <div style={{ fontWeight: '700', color: '#111827' }}>{u.name}</div>
                              {u.isBlocked && u.blockedReason && (
                                <div
                                  style={{
                                    marginTop: '3px',
                                    fontSize: '11.5px',
                                    color: '#B91C1C',
                                    maxWidth: '210px',
                                    wordBreak: 'break-word',
                                  }}
                                >
                                  Reason: {u.blockedReason}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px', color: '#374151' }}>{u.email}</td>

                        <td style={{ padding: '12px 14px', color: '#374151', maxWidth: '220px' }}>
                          <div style={{ fontWeight: '600', color: '#111827', fontSize: '12.5px' }}>
                            {u.resolvedPhone || '—'}
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: '#6B7280',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={addrShort}
                          >
                            {addrShort}
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              backgroundColor: u.isBlocked ? '#DC2626' : '#16A34A',
                              color: '#FFFFFF',
                            }}
                          >
                            {u.isBlocked ? 'Blocked' : 'Active'}
                          </span>
                        </td>

                        <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: '700', color: '#111827' }}>
                            {u.orderCount || 0} {u.orderCount === 1 ? 'order' : 'orders'}
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#6B7280' }}>
                            {formatLKR(u.totalSpent)}
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', color: '#374151' }}>
                          {formatDate(u.createdAt)}
                        </td>

                        <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleDetails(u)}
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
                              {isExpanded ? 'Hide Details' : 'Details'}
                            </button>

                            <button
                              type="button"
                              onClick={() => openBlockPopup(u)}
                              style={{
                                padding: '6px 11px',
                                borderRadius: '6px',
                                border: u.isBlocked
                                  ? '1px solid #86EFAC'
                                  : '1px solid #FCA5A5',
                                backgroundColor: u.isBlocked ? '#DCFCE7' : '#FEF2F2',
                                color: u.isBlocked ? '#166534' : '#B91C1C',
                                fontSize: '12px',
                                fontWeight: '700',
                                cursor: 'pointer',
                              }}
                            >
                              {u.isBlocked ? 'Unblock' : 'Block'}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* ========== EXPANDABLE ROW BELOW CUSTOMER ========== */}
                      {isExpanded && (
                        <tr style={{ borderBottom: '1px solid #E5E7EB', backgroundColor: '#F8FAFC' }}>
                          <td colSpan={7} style={{ padding: '14px 18px 18px' }}>
                            <div className="um-expand-grid">
                              {/* LEFT SIDE: Name, Email, Phone, All Addresses */}
                              <div
                                style={{
                                  backgroundColor: '#FFFFFF',
                                  border: '1px solid #E5E7EB',
                                  borderRadius: '8px',
                                  padding: '14px 16px',
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: '12.5px',
                                    fontWeight: '800',
                                    color: '#243447',
                                    marginBottom: '10px',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.03em',
                                  }}
                                >
                                  Customer Details
                                </div>

                                <div style={{ fontSize: '13px', lineHeight: 1.6, color: '#1F2937' }}>
                                  <div>
                                    <strong>Name:</strong> {u.name}
                                  </div>
                                  <div>
                                    <strong>Email:</strong> {u.email}
                                  </div>
                                  <div>
                                    <strong>Phone:</strong> {u.resolvedPhone || 'Not provided'}
                                  </div>
                                  {u.isBlocked && u.blockedReason && (
                                    <div style={{ color: '#B91C1C', marginTop: '4px' }}>
                                      <strong>Blocked Reason:</strong> {u.blockedReason}
                                    </div>
                                  )}
                                </div>

                                <div style={{ marginTop: '12px' }}>
                                  <div
                                    style={{
                                      fontSize: '12.5px',
                                      fontWeight: '700',
                                      color: '#111827',
                                      marginBottom: '6px',
                                    }}
                                  >
                                    Addresses ({savedAddrs.length})
                                  </div>

                                  {savedAddrs.length > 0 ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                      {savedAddrs.map((a, idx) => (
                                        <div
                                          key={a._id || idx}
                                          style={{
                                            fontSize: '12px',
                                            color: '#374151',
                                            backgroundColor: '#F9FAFB',
                                            border: '1px solid #E5E7EB',
                                            borderRadius: '6px',
                                            padding: '7px 10px',
                                          }}
                                        >
                                          <strong>{idx + 1}. {a.label || 'Address'}:</strong>{' '}
                                          {[a.firstName, a.lastName].filter(Boolean).join(' ')},{' '}
                                          {[a.street, a.city, a.postalCode].filter(Boolean).join(', ')}{' '}
                                          {a.phone ? `• Tel: ${a.phone}` : ''}
                                        </div>
                                      ))}
                                    </div>
                                  ) : u.resolvedAddress ? (
                                    <div
                                      style={{
                                        fontSize: '12px',
                                        color: '#374151',
                                        backgroundColor: '#F9FAFB',
                                        border: '1px solid #E5E7EB',
                                        borderRadius: '6px',
                                        padding: '7px 10px',
                                      }}
                                    >
                                      <strong>1. {u.resolvedAddress.label || 'Order Address'}:</strong>{' '}
                                      {[
                                        u.resolvedAddress.street,
                                        u.resolvedAddress.city,
                                        u.resolvedAddress.postalCode,
                                      ]
                                        .filter(Boolean)
                                        .join(', ')}
                                    </div>
                                  ) : (
                                    <div style={{ fontSize: '12px', color: '#6B7280' }}>
                                      No address found.
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* RIGHT SIDE: Compact Orders List */}
                              <div
                                style={{
                                  backgroundColor: '#FFFFFF',
                                  border: '1px solid #E5E7EB',
                                  borderRadius: '8px',
                                  padding: '14px 16px',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: '10px',
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: '12.5px',
                                      fontWeight: '800',
                                      color: '#243447',
                                      textTransform: 'uppercase',
                                      letterSpacing: '0.03em',
                                    }}
                                  >
                                    Orders ({isLoadingOrders ? '...' : loadedOrders.length})
                                  </span>
                                </div>

                                {isLoadingOrders ? (
                                  <div style={{ fontSize: '12.5px', color: '#6B7280' }}>
                                    Loading orders...
                                  </div>
                                ) : loadedOrders.length === 0 ? (
                                  <div style={{ fontSize: '12.5px', color: '#6B7280' }}>
                                    No orders placed yet.
                                  </div>
                                ) : (
                                  <div
                                    style={{
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '8px',
                                      maxHeight: '220px',
                                      overflowY: 'auto',
                                    }}
                                  >
                                    {loadedOrders.map((ord) => (
                                      <div
                                        key={ord._id || ord.orderNumber}
                                        style={{
                                          border: '1px solid #E5E7EB',
                                          borderRadius: '6px',
                                          padding: '8px 10px',
                                          backgroundColor: '#FAFAFA',
                                          fontSize: '12px',
                                        }}
                                      >
                                        <div
                                          style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            gap: '8px',
                                          }}
                                        >
                                          <div>
                                            <strong style={{ color: '#111827' }}>
                                              #{ord.orderNumber}
                                            </strong>{' '}
                                            <span style={{ color: '#6B7280' }}>
                                              • {formatDate(ord.createdAt)}
                                            </span>
                                          </div>
                                          <span
                                            style={{
                                              fontSize: '11px',
                                              fontWeight: '700',
                                              color: '#374151',
                                            }}
                                          >
                                            {ord.orderStatus}
                                          </span>
                                        </div>

                                        <div style={{ color: '#374151', marginTop: '4px' }}>
                                          {(ord.items || [])
                                            .map((it) => `${it.name} ×${it.quantity}`)
                                            .join(', ')}
                                        </div>

                                        <div
                                          style={{
                                            marginTop: '4px',
                                            fontWeight: '700',
                                            color: '#111827',
                                          }}
                                        >
                                          Final Price: {formatLKR(ord.total)}
                                          {Number(ord.discount) > 0 && (
                                            <span
                                              style={{
                                                fontWeight: '500',
                                                color: '#166534',
                                                marginLeft: '6px',
                                              }}
                                            >
                                              (Disc: -{formatLKR(ord.discount)})
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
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

          {/* Bottom Pagination Bar */}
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
              <span>of {filteredUsers.length} rows</span>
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

      {/* ================= BLOCK / UNBLOCK CONFIRMATION POP-UP ================= */}
      {blockModal.open && blockModal.user && (
        <div
          onClick={() =>
            !blockModal.submitting &&
            setBlockModal({ open: false, user: null, reason: '', submitting: false })
          }
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(17, 24, 39, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '390px',
              backgroundColor: '#FFFFFF',
              color: '#111827',
              borderRadius: '10px',
              border: '1px solid #E5E7EB',
              boxShadow: '0 14px 32px rgba(0,0,0,0.18)',
              padding: '20px',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '6px' }}>
              {blockModal.user.isBlocked
                ? 'Unblock Customer Account?'
                : 'Block Customer Account?'}
            </div>
            <p style={{ margin: '0 0 12px', fontSize: '13.5px', color: '#4B5563', lineHeight: 1.5 }}>
              {blockModal.user.isBlocked
                ? `Restore login and order access for ${blockModal.user.name} (${blockModal.user.email})?`
                : `Prevent ${blockModal.user.name} (${blockModal.user.email}) from logging in or placing orders?`}
            </p>

            {!blockModal.user.isBlocked && (
              <div style={{ marginBottom: '14px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: '700',
                    marginBottom: '6px',
                    color: '#374151',
                  }}
                >
                  Reason (optional)
                </label>
                <input
                  type="text"
                  className="um-reason-input"
                  placeholder="e.g., Suspicious activity / repeated fake COD orders"
                  value={blockModal.reason}
                  onChange={(e) =>
                    setBlockModal((prev) => ({ ...prev, reason: e.target.value }))
                  }
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                disabled={blockModal.submitting}
                onClick={() =>
                  setBlockModal({ open: false, user: null, reason: '', submitting: false })
                }
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={blockModal.submitting}
                onClick={handleConfirmBlockToggle}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: blockModal.user.isBlocked ? '#16A34A' : '#DC2626',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                {blockModal.submitting
                  ? 'Saving...'
                  : blockModal.user.isBlocked
                  ? 'Unblock'
                  : 'Block'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}