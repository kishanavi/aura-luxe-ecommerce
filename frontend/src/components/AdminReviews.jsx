import React, { useState, useEffect, useMemo } from 'react';
import API from '../services/api';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState('');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [ratingFilter, setRatingFilter] = useState('ALL');

  // Pagination states (matching User Management)
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Custom Pop-up Modal state
  const [confirmModal, setConfirmModal] = useState({
    open: false,
    reviewId: '',
    customerName: '',
    comment: '',
  });

  const fetchAllReviews = async () => {
    try {
      setLoading(true);
      const res = await API.get('/reviews');
      setReviews(Array.isArray(res.data?.reviews) ? res.data.reviews : []);
    } catch (err) {
      console.error('Error loading reviews in admin:', err);
      setStatusMsg({
        type: 'error',
        text: 'Failed to load customer feedbacks.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllReviews();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, ratingFilter, rowsPerPage]);

  const openDeletePopup = (rev) => {
    setConfirmModal({
      open: true,
      reviewId: rev._id,
      customerName: rev.userName || 'Customer',
      comment: rev.comment || '',
    });
  };

  const closeDeletePopup = () => {
    if (deletingId) return;
    setConfirmModal({
      open: false,
      reviewId: '',
      customerName: '',
      comment: '',
    });
  };

  const handleConfirmDelete = async () => {
    const targetId = confirmModal.reviewId;
    if (!targetId) return;

    try {
      setDeletingId(targetId);
      setStatusMsg({ type: '', text: '' });
      await API.delete(`/reviews/${targetId}`);
      setReviews((prev) => prev.filter((r) => r._id !== targetId));
      setStatusMsg({
        type: 'success',
        text: 'Review deleted successfully.',
      });
      setConfirmModal({
        open: false,
        reviewId: '',
        customerName: '',
        comment: '',
      });
    } catch (err) {
      console.error('Error deleting review:', err);
      setStatusMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to delete review.',
      });
    } finally {
      setDeletingId('');
    }
  };

  const filteredReviews = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return reviews.filter((rev) => {
      const revRating = Number(rev.rating) || 0;
      if (ratingFilter !== 'ALL' && revRating !== Number(ratingFilter)) {
        return false;
      }
      if (!q) return true;

      const nameMatch = String(rev.userName || '').toLowerCase().includes(q);
      const emailMatch = String(rev.userEmail || '').toLowerCase().includes(q);
      const prodMatch = String(rev.productId?.name || rev.productName || '')
        .toLowerCase()
        .includes(q);
      const commentMatch = String(rev.comment || '').toLowerCase().includes(q);

      return nameMatch || emailMatch || prodMatch || commentMatch;
    });
  }, [reviews, searchTerm, ratingFilter]);

  const averageOverallRating = useMemo(() => {
    if (reviews.length === 0) return '0.0';
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedReviews = useMemo(() => {
    const startIdx = (safePage - 1) * rowsPerPage;
    return filteredReviews.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredReviews, safePage, rowsPerPage]);

  const getInitials = (name = '') => {
    const parts = String(name || 'C').trim().split(/\s+/);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (parts[0]?.[0] || 'C').toUpperCase();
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
      {/* Centered Heading matching User Management */}
      <div style={{ textAlign: 'center', marginBottom: '22px' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: '800', color: '#111827' }}>
          Customer Feedbacks & Ratings
        </h2>
        <p style={{ margin: 0, fontSize: '13.5px', color: '#6B7280' }}>
          Total reviews ({reviews.length}) • Average Rating:{' '}
          <strong style={{ color: '#111827' }}>★ {averageOverallRating} / 5.0</strong> • Inspect
          customer feedback or remove inappropriate comments.
        </p>
      </div>

      {/* Filter & Search Bar matching User Management */}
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
            placeholder="🔍 Search by name, email, product, or comment..."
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
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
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
            <option value="ALL">Rating: All</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
        </div>

        <button
          type="button"
          onClick={fetchAllReviews}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: '1px solid #D1D5DB',
            backgroundColor: '#FFFFFF',
            color: '#111827',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '13px',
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
          Loading customer feedbacks...
        </div>
      ) : paginatedReviews.length === 0 ? (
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
          No matching customer reviews found.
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
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Customer Name</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Email Address</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Product</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Rating</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Feedback Comment</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700' }}>Date</th>
                  <th style={{ padding: '12px 14px', fontWeight: '700', textAlign: 'right' }}>
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedReviews.map((rev) => {
                  const stars = Math.min(5, Math.max(1, Number(rev.rating) || 5));
                  const dateText = rev.createdAt
                    ? new Date(rev.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : '—';
                  const productName =
                    rev.productId?.name || rev.productName || String(rev.productId || 'Product');
                  const displayName = rev.userName || 'Verified Buyer';

                  return (
                    <tr
                      key={rev._id}
                      style={{
                        borderBottom: '1px solid #E5E7EB',
                        verticalAlign: 'middle',
                      }}
                    >
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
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
                            {getInitials(displayName)}
                          </span>
                          <span style={{ fontWeight: '700', color: '#111827' }}>
                            {displayName}
                          </span>
                        </div>
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          color: '#374151',
                          wordBreak: 'break-word',
                        }}
                      >
                        {rev.userEmail || '—'}
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          color: '#111827',
                          fontWeight: '600',
                        }}
                      >
                        {productName}
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <span style={{ color: '#F59E0B', fontSize: '14px' }}>
                          {'★'.repeat(stars)}
                          {'☆'.repeat(5 - stars)}
                        </span>{' '}
                        <strong style={{ fontSize: '12px', color: '#374151' }}>
                          ({stars}/5)
                        </strong>
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          color: '#1F2937',
                          maxWidth: '320px',
                          lineHeight: 1.5,
                          wordBreak: 'break-word',
                        }}
                      >
                        {rev.comment}
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          color: '#374151',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {dateText}
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          whiteSpace: 'nowrap',
                          textAlign: 'right',
                        }}
                      >
                        <button
                          type="button"
                          disabled={deletingId === rev._id}
                          onClick={() => openDeletePopup(rev)}
                          style={{
                            backgroundColor: '#FEF2F2',
                            color: '#B91C1C',
                            border: '1px solid #FCA5A5',
                            borderRadius: '6px',
                            padding: '6px 11px',
                            fontSize: '12px',
                            fontWeight: '700',
                            cursor: deletingId === rev._id ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {deletingId === rev._id ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bottom Pagination Bar matching User Management */}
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
              <span>of {filteredReviews.length} rows</span>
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

      {/* Custom Small Pop-up Confirmation Box */}
      {confirmModal.open && (
        <div
          onClick={closeDeletePopup}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(17, 24, 39, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '380px',
              backgroundColor: '#FFFFFF',
              color: '#111827',
              borderRadius: '10px',
              border: '1px solid #E5E7EB',
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.18)',
              padding: '20px',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '6px' }}>
              Delete Review?
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '13.5px', color: '#4B5563', lineHeight: 1.5 }}>
              Remove feedback from <strong>{confirmModal.customerName}</strong>?
            </p>
            {confirmModal.comment && (
              <div
                style={{
                  backgroundColor: '#F9FAFB',
                  border: '1px solid #E5E7EB',
                  borderRadius: '6px',
                  padding: '8px 10px',
                  fontSize: '12.5px',
                  color: '#374151',
                  marginBottom: '16px',
                  wordBreak: 'break-word',
                }}
              >
                "{confirmModal.comment}"
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={closeDeletePopup}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: deletingId ? 'not-allowed' : 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={handleConfirmDelete}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: deletingId ? 'not-allowed' : 'pointer',
                }}
              >
                {deletingId ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}