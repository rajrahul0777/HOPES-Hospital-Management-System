import React, { useState, useEffect } from 'react';
import Header from '../../components/Header';
import Sidebar from '../../components/Sidebar';
import { useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';

const STATUS_COLORS = {
  New:         'badge-pending',
  'In Progress':'badge-completed',
  Resolved:    'badge-active',
  Contacted:   'badge-completed',
  Confirmed:   'badge-active',
  Cancelled:   'badge-cancelled',
};

const AdminEnquiries = () => {
  const location = useLocation();
  const params   = new URLSearchParams(location.search);
  // auto-switch tab based on notification link ?tab=walkin
  const [activeTab, setActiveTab] = useState(params.get('tab') === 'walkin' ? 'walkin' : 'enquiries');

  const [enquiries, setEnquiries]     = useState([]);
  const [bookings, setBookings]       = useState([]);
  const [loadingEnq, setLoadingEnq]   = useState(true);
  const [loadingBook, setLoadingBook] = useState(true);

  // ─── Fetch enquiries ───────────────────────────────────
  const fetchEnquiries = async () => {
    try {
      const res  = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/enquiries/all');
      const data = await res.json();
      setEnquiries(data);
    } catch (err) {
      console.error('Error fetching enquiries:', err);
    } finally {
      setLoadingEnq(false);
    }
  };

  // ─── Fetch walk-in bookings ────────────────────────────
  const fetchBookings = async () => {
    try {
      const res  = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/enquiries/public-bookings/all');
      const data = await res.json();
      setBookings(data);
    } catch (err) {
      console.error('Error fetching bookings:', err);
    } finally {
      setLoadingBook(false);
    }
  };

  useEffect(() => {
    fetchEnquiries();
    fetchBookings();
  }, []);

  // Re-read tab param when URL changes (e.g. notification click)
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get('tab') === 'walkin') setActiveTab('walkin');
  }, [location.search]);

  // ─── Update enquiry status ─────────────────────────────
  const updateEnqStatus = async (id, status) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/enquiries/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) { fetchEnquiries(); toast.success('Status updated'); }
    } catch (err) { console.error(err); }
  };

  // ─── Update walk-in booking status ────────────────────
  const updateBookStatus = async (id, status) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/enquiries/public-bookings/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) { fetchBookings(); toast.success('Booking status updated'); }
    } catch (err) { console.error(err); }
  };

  // ─── Delete walk-in booking ───────────────────────────
  const deleteBooking = async (id) => {
    if (!window.confirm('Delete this booking request?')) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/enquiries/public-bookings/${id}`, { method: 'DELETE' });
      if (res.ok) { fetchBookings(); toast.success('Booking deleted'); }
    } catch (err) { console.error(err); }
  };

  const newWalkinCount = bookings.filter(b => b.status === 'New').length;

  return (
    <div className="app-wrapper">
      <Sidebar />
      <div className="main-content">
        <Header title="Patient Enquiries" breadcrumb="Admin / Enquiries" />
        <div className="page-body fade-up">

          {/* ── Tab Switcher ── */}
          <div className="card-panel mb-4" style={{ overflow: 'hidden' }}>
            <div className="d-flex" style={{ borderBottom: '1px solid var(--border)' }}>
              <button
                onClick={() => setActiveTab('enquiries')}
                style={{
                  flex: 1, padding: '1rem 1.5rem', border: 'none', cursor: 'pointer',
                  background: activeTab === 'enquiries' ? '#fff' : 'var(--bg-app)',
                  fontWeight: activeTab === 'enquiries' ? 800 : 600,
                  color: activeTab === 'enquiries' ? 'var(--primary)' : 'var(--text-mid)',
                  borderBottom: activeTab === 'enquiries' ? '3px solid var(--primary)' : '3px solid transparent',
                  fontSize: '0.95rem', transition: 'all 0.2s',
                }}
              >
                <i className="bi bi-chat-square-text me-2"></i>Contact Enquiries
                <span style={{
                  background: '#e8f0fe', color: 'var(--primary)',
                  borderRadius: 99, padding: '2px 10px', fontSize: '0.75rem',
                  fontWeight: 700, marginLeft: 8,
                }}>{enquiries.length}</span>
              </button>

              <button
                onClick={() => setActiveTab('walkin')}
                style={{
                  flex: 1, padding: '1rem 1.5rem', border: 'none', cursor: 'pointer',
                  background: activeTab === 'walkin' ? '#fff' : 'var(--bg-app)',
                  fontWeight: activeTab === 'walkin' ? 800 : 600,
                  color: activeTab === 'walkin' ? 'var(--primary)' : 'var(--text-mid)',
                  borderBottom: activeTab === 'walkin' ? '3px solid var(--primary)' : '3px solid transparent',
                  fontSize: '0.95rem', transition: 'all 0.2s', position: 'relative',
                }}
              >
                <i className="bi bi-calendar-heart me-2"></i>Walk-in Appointment Requests
                {newWalkinCount > 0 && (
                  <span style={{
                    background: '#e74c3c', color: '#fff',
                    borderRadius: 99, padding: '2px 10px', fontSize: '0.75rem',
                    fontWeight: 700, marginLeft: 8,
                  }}>{newWalkinCount} New</span>
                )}
                {newWalkinCount === 0 && (
                  <span style={{
                    background: '#e8f0fe', color: 'var(--primary)',
                    borderRadius: 99, padding: '2px 10px', fontSize: '0.75rem',
                    fontWeight: 700, marginLeft: 8,
                  }}>{bookings.length}</span>
                )}
              </button>
            </div>

            {/* ── ENQUIRIES TAB ── */}
            {activeTab === 'enquiries' && (
              <>
                <div className="p-4 border-bottom d-flex justify-content-between align-items-center">
                  <div>
                    <h5 className="fw-bold mb-1">Contact Enquiries</h5>
                    <p className="text-muted small mb-0">Patient questions submitted from the landing page help desk.</p>
                  </div>
                  <span className="badge-status badge-confirmed px-3 py-2">{enquiries.length} Total</span>
                </div>
                <div className="table-responsive">
                  {loadingEnq ? (
                    <div className="text-center py-5">
                      <div className="spinner-border text-primary" role="status"></div>
                      <p className="mt-2 text-muted">Loading enquiries...</p>
                    </div>
                  ) : (
                    <table className="table-custom">
                      <thead>
                        <tr>
                          <th className="ps-4">Date</th>
                          <th>Patient Name</th>
                          <th>Contact Info</th>
                          <th style={{ minWidth: '300px' }}>Message</th>
                          <th>Status</th>
                          <th className="pe-4 text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {enquiries.length > 0 ? enquiries.map((enq) => (
                          <tr key={enq._id}>
                            <td className="ps-4 text-muted small">{new Date(enq.createdAt).toLocaleDateString()}</td>
                            <td>
                              <div className="fw-bold">{enq.name}</div>
                              <div className="text-sub" style={{ fontSize: '0.72rem' }}>#{enq._id.slice(-6).toUpperCase()}</div>
                            </td>
                            <td>
                              <div className="d-flex flex-column gap-1">
                                <span className="small"><i className="bi bi-envelope me-2"></i>{enq.email}</span>
                                <span className="small text-muted"><i className="bi bi-telephone me-2"></i>{enq.phone}</span>
                              </div>
                            </td>
                            <td style={{ minWidth: '300px' }}>
                              <div className="text-muted small" style={{ lineHeight: 1.5 }}>{enq.message}</div>
                            </td>
                            <td>
                              <span className={`badge-status ${STATUS_COLORS[enq.status] || 'badge-pending'}`}>{enq.status}</span>
                            </td>
                            <td className="pe-4 text-end">
                              <select
                                className="form-control-custom form-control-sm py-1"
                                style={{ width: 'auto', display: 'inline-block', fontSize: '0.75rem' }}
                                value={enq.status}
                                onChange={(e) => updateEnqStatus(enq._id, e.target.value)}
                              >
                                <option value="New">New</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Resolved">Resolved</option>
                              </select>
                            </td>
                          </tr>
                        )) : (
                          <tr><td colSpan="6" className="text-center py-5 text-muted">No enquiries found</td></tr>
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}

            {/* ── WALK-IN BOOKINGS TAB ── */}
            {activeTab === 'walkin' && (
              <>
                <div className="p-4 border-bottom d-flex justify-content-between align-items-center">
                  <div>
                    <h5 className="fw-bold mb-1">Walk-in Appointment Requests</h5>
                    <p className="text-muted small mb-0">Bookings submitted directly from the landing page. Contact patients to confirm their slot.</p>
                  </div>
                  <div className="d-flex gap-2 align-items-center">
                    {newWalkinCount > 0 && (
                      <span className="badge-status badge-pending px-3 py-2">{newWalkinCount} New</span>
                    )}
                    <span className="badge-status badge-confirmed px-3 py-2">{bookings.length} Total</span>
                  </div>
                </div>

                <div className="table-responsive">
                  {loadingBook ? (
                    <div className="text-center py-5">
                      <div className="spinner-border text-primary" role="status"></div>
                      <p className="mt-2 text-muted">Loading bookings...</p>
                    </div>
                  ) : bookings.length === 0 ? (
                    <div className="text-center py-5">
                      <i className="bi bi-calendar-x" style={{ fontSize: '3rem', color: 'var(--border)' }}></i>
                      <p className="mt-3 text-muted fw-600">No walk-in booking requests yet.</p>
                      <p className="text-sub small">When patients book via the landing page, their requests will appear here.</p>
                    </div>
                  ) : (
                    <table className="table-custom">
                      <thead>
                        <tr>
                          <th className="ps-4">Submitted</th>
                          <th>Patient Details</th>
                          <th>Contact Info</th>
                          <th>Department</th>
                          <th>Appointment</th>
                          <th>Reason</th>
                          <th>Status</th>
                          <th className="pe-4 text-end">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.map((b) => (
                          <tr key={b._id} style={{ background: b.status === 'New' ? 'rgba(26,115,232,0.03)' : '' }}>
                            <td className="ps-4">
                              <div className="small fw-600">{new Date(b.createdAt).toLocaleDateString()}</div>
                              <div className="text-sub" style={{ fontSize: '0.72rem' }}>
                                {new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </td>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                <div className="doc-avatar" style={{ width: 36, height: 36, background: 'var(--primary)', color: '#fff', fontSize: '0.9rem' }}>
                                  {b.patientName.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="fw-700" style={{ fontSize: '0.88rem' }}>{b.patientName}</div>
                                  <div className="text-sub" style={{ fontSize: '0.7rem' }}>#{b._id.slice(-6).toUpperCase()}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="d-flex flex-column gap-1">
                                <span className="small fw-600">
                                  <i className="bi bi-telephone-fill me-1" style={{ color: 'var(--primary)' }}></i>
                                  {b.phone}
                                </span>
                                {b.email && (
                                  <span className="small text-muted">
                                    <i className="bi bi-envelope me-1"></i>{b.email}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td>
                              <span className="pill-tag pill-blue" style={{ fontSize: '0.75rem' }}>{b.department}</span>
                            </td>
                            <td>
                              <div className="fw-600 small">{new Date(b.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                              <div className="text-sub" style={{ fontSize: '0.75rem' }}>
                                <i className="bi bi-clock me-1"></i>{b.time}
                              </div>
                            </td>
                            <td style={{ maxWidth: 200 }}>
                              <div className="text-muted small" style={{ lineHeight: 1.5 }}>
                                {b.reason || <span className="text-sub">—</span>}
                              </div>
                            </td>
                            <td>
                              <span className={`badge-status ${STATUS_COLORS[b.status] || 'badge-pending'}`}>{b.status}</span>
                            </td>
                            <td className="pe-4 text-end">
                              <div className="d-flex gap-2 justify-content-end align-items-center">
                                <select
                                  className="form-control-custom py-1"
                                  style={{ width: 'auto', display: 'inline-block', fontSize: '0.75rem' }}
                                  value={b.status}
                                  onChange={(e) => updateBookStatus(b._id, e.target.value)}
                                >
                                  <option value="New">New</option>
                                  <option value="Contacted">Contacted</option>
                                  <option value="Confirmed">Confirmed</option>
                                  <option value="Cancelled">Cancelled</option>
                                </select>
                                <button
                                  className="btn-sm-icon"
                                  style={{ background: '#fee2e2', color: '#ef4444', border: 'none', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                  title="Delete booking"
                                  onClick={() => deleteBooking(b._id)}
                                >
                                  <i className="bi bi-trash3"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminEnquiries;
