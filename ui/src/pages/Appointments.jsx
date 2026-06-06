import React, { useContext, useState, useEffect } from 'react';
import Header from '../components/Header';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import CountUpModule from 'react-countup';
const CountUp = CountUpModule.default || CountUpModule;
import axios from 'axios';

const STATUS_MAP = {
  Pending:   { cls: 'badge-pending',   lbl: 'Pending'   },
  Confirmed: { cls: 'badge-confirmed', lbl: 'Confirmed' },
  Completed: { cls: 'badge-completed', lbl: 'Completed' },
  Cancelled: { cls: 'badge-cancelled', lbl: 'Cancelled' },
};

const DEPT_PILL = {
  Cardiology: 'pill-blue', Neurology: 'pill-orange', Orthopedics: 'pill-green',
  Dermatology: 'pill-blue', Pediatrics: 'pill-purple', 'General Medicine': 'pill-green',
};

const Appointments = () => {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError]   = useState('');

  const [searchQuery,  setSearchQuery]  = useState('');
  const [deptFilter,   setDeptFilter]   = useState('All Departments');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [currentPage,  setCurrentPage]  = useState(1);
  const itemsPerPage = 5;
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // ── Fetch appointments ──────────────────────────────────────────────
  const fetchAppointments = async () => {
    setApiLoading(true);
    setApiError('');
    try {
      const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/appointments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAppointments(res.data);
    } catch (err) {
      console.error(err);
      setApiError('Failed to load appointments.');
    } finally {
      setApiLoading(false);
    }
  };

  useEffect(() => { 
    fetchAppointments(); 
  }, [token]);

  // ── Handle deep linking via ID ─────────────────────────────────────
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const highlightId = queryParams.get('id');
    if (highlightId && appointments.length > 0) {
      const found = appointments.find(a => a._id === highlightId);
      if (found) {
        setSelectedAppt(found);
        setShowModal(true);
        
        // If not on current page, find the page it belongs to
        const idx = filtered.findIndex(a => a._id === highlightId);
        if (idx !== -1) {
          const page = Math.floor(idx / itemsPerPage) + 1;
          setCurrentPage(page);
        }
      }
    }
  }, [appointments.length, window.location.search]);

  // ── Update status ───────────────────────────────────────────────────
  const updateStatus = async (id, newStatus) => {
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/appointments/${id}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAppointments(prev => prev.map(a => a._id === id ? res.data : a));
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error('Failed to update status.');
    }
  };

  // ── Delete ──────────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!id) {
      toast.error('Error: Appointment ID is missing');
      return;
    }

    // Use a two-step click for deletion instead of window.confirm
    if (deleteConfirmId !== id) {
      setDeleteConfirmId(id);
      // Reset after 3 seconds if not confirmed
      setTimeout(() => setDeleteConfirmId(null), 3000);
      return;
    }

    try {
      const url = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/appointments/${id}`;
      await axios.delete(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAppointments(prev => prev.filter(a => a._id !== id));
      setDeleteConfirmId(null);
      toast.success("Appointment deleted successfully");
    } catch (err) {
      console.error('Delete failed:', err);
      toast.error('Failed to delete appointment. ' + (err.response?.data?.message || ''));
    }
  };

  // ── Filter ──────────────────────────────────────────────────────────
  const filtered = appointments.filter(a => {
    const patientName = a.patient?.name || '';
    const doctorName  = a.doctor?.name  || '';
    const search = searchQuery.toLowerCase();
    const matchSearch = patientName.toLowerCase().includes(search) ||
                        doctorName.toLowerCase().includes(search);
    const matchDept   = deptFilter   === 'All Departments' || a.department === deptFilter;
    const matchStatus = statusFilter === 'All Status'      || a.status     === statusFilter;
    return matchSearch && matchDept && matchStatus;
  }).sort((a, b) => {
    // Primary: Date (Descending)
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    if (dateA !== dateB) return dateB - dateA;

    // Secondary: Time (Descending)
    // We can't easily parse "09:00 AM" for perfect sort without a helper, 
    // but we can at least use createdAt as a tie-breaker for now
    const createA = new Date(a.createdAt).getTime();
    const createB = new Date(b.createdAt).getTime();
    return createB - createA;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const pageData   = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => { setCurrentPage(1); }, [searchQuery, statusFilter, deptFilter]);

  const stats = {
    pending:   appointments.filter(a => a.status === 'Pending').length,
    confirmed: appointments.filter(a => a.status === 'Confirmed').length,
    completed: appointments.filter(a => a.status === 'Completed').length,
    cancelled: appointments.filter(a => a.status === 'Cancelled').length,
  };

  const isAdmin  = user?.role === 'admin';
  const isDoctor = user?.role === 'doctor';
  const isPatient = user?.role === 'patient';

  const getBreadcrumb = () =>
    user ? `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} / Appointments` : 'Appointments';

  // ── Modals ──────────────────────────────────────────────────────────
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [showModal,    setShowModal]    = useState(false);

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Appointments" breadcrumb={getBreadcrumb()} />

        <div className="page-body">

          {/* ── Stat Cards ─────────────────────────────── */}
          <div className="row g-3 mb-4">
            {[
              { label: 'All',       value: appointments.length, c: 'var(--primary)', ib: 'var(--primary-light)', icon: 'bi-collection',         filter: 'All Status' },
              { label: 'Pending',   value: stats.pending,       c: '#f39c12',        ib: '#fff7ed',              icon: 'bi-hourglass-split',    filter: 'Pending'    },
              { label: 'Confirmed', value: stats.confirmed,     c: '#1a73e8',        ib: '#e8f0fe',              icon: 'bi-calendar-check-fill', filter: 'Confirmed'  },
              { label: 'Completed', value: stats.completed,     c: '#06d6a0',        ib: '#d1fae5',              icon: 'bi-check-circle-fill',   filter: 'Completed'  },
              { label: 'Cancelled', value: stats.cancelled,     c: '#e74c3c',        ib: '#fee2e2',              icon: 'bi-x-circle-fill',       filter: 'Cancelled'  },
            ].map(s => (
              <div key={s.label} className="col-6 col-xl"
                onClick={() => setStatusFilter(s.filter === 'All Status' ? 'All Status' : s.filter)}
                style={{ cursor: 'pointer', opacity: statusFilter === 'All Status' || statusFilter === s.filter || s.filter === 'All Status' ? 1 : 0.55 }}
              >
                <div className="stat-card" style={{
                  '--c': s.c, '--ib': s.ib, padding: '14px 18px',
                  border: (statusFilter === s.filter || (s.filter === 'All Status' && statusFilter === 'All Status'))
                    ? `2px solid ${s.c}` : '2px solid transparent'
                }}>
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="value" style={{ fontSize: '1.6rem' }}>
                        <CountUp end={s.value} duration={1.5} />
                      </div>
                      <div className="label">{s.label}</div>
                    </div>
                    <div className="icon-wrap" style={{ margin: 0 }}><i className={`bi ${s.icon}`}></i></div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Filters ────────────────────────────────── */}
          <div className="d-flex flex-wrap gap-2 mb-3 align-items-center">
            <div className="header-search" style={{ flex: 1, minWidth: 200 }}>
              <i className="bi bi-search"></i>
              <input
                type="text"
                placeholder={isPatient ? 'Search by doctor, department…' : 'Search by patient, doctor…'}
                style={{ width: '100%', paddingLeft: 36, border: '1.5px solid var(--border)', borderRadius: 9, padding: '9px 9px 9px 36px', fontSize: '.84rem', outline: 'none', background: '#fff' }}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <select className="form-control-custom" style={{ width: 160 }} value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
              <option>All Departments</option>
              <option>Cardiology</option><option>Neurology</option>
              <option>Orthopedics</option><option>Dermatology</option>
              <option>Pediatrics</option><option>General Medicine</option>
            </select>
            <select className="form-control-custom" style={{ width: 140 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option>All Status</option>
              <option>Pending</option><option>Confirmed</option>
              <option>Completed</option><option>Cancelled</option>
            </select>
            {isAdmin && (
              <button className="btn-primary-custom border-0" onClick={() => navigate('/admin/book-appointment')}>
                <i className="bi bi-plus-lg"></i> New Appointment
              </button>
            )}
            {isPatient && (
              <button className="btn-primary-custom border-0" onClick={() => navigate('/patient/book-appointment')}>
                <i className="bi bi-plus-lg"></i> Book Appointment
              </button>
            )}
          </div>

          {/* ── Table ──────────────────────────────────── */}
          <div className="card-panel">
            <div className="d-flex align-items-center justify-content-between p-3 pb-0">
              <h5 className="font-heading m-0" style={{ fontWeight: 700 }}>
                {isPatient ? 'My Appointments' : 'All Appointments'}
              </h5>
              {(statusFilter !== 'All Status' || deptFilter !== 'All Departments' || searchQuery) && (
                <button
                  className="btn-outline-custom"
                  style={{ fontSize: '.76rem', padding: '5px 12px' }}
                  onClick={() => { setStatusFilter('All Status'); setDeptFilter('All Departments'); setSearchQuery(''); }}
                >
                  <i className="bi bi-x-circle me-1"></i>Clear Filters
                </button>
              )}
            </div>

            <div className="p-3" style={{ overflowX: 'auto' }}>
              {apiLoading ? (
                <div className="text-center py-5">
                  <div className="spinner-border" style={{ color: 'var(--primary)', width: 32, height: 32, borderWidth: 3 }} role="status"></div>
                  <div style={{ marginTop: 10, color: 'var(--text-mid)', fontSize: '.85rem' }}>Loading appointments…</div>
                </div>
              ) : apiError ? (
                <div className="text-center py-4" style={{ color: 'var(--danger)', fontSize: '.88rem' }}>
                  <i className="bi bi-exclamation-triangle-fill me-2"></i>{apiError}
                </div>
              ) : (
                <table className="table-custom">
                  <thead>
                    <tr>
                      {!isPatient && <th>Patient</th>}
                      {!isDoctor && <th>Doctor</th>}
                      <th>Department</th>
                      <th>Date &amp; Time</th>
                      <th>Mode</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageData.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-light)', fontSize: '.88rem' }}>
                          <i className="bi bi-calendar-x" style={{ fontSize: '1.8rem', display: 'block', marginBottom: 8 }}></i>
                          No appointments found.
                        </td>
                      </tr>
                    ) : pageData.map((r) => {
                      const statusObj = STATUS_MAP[r.status] || { cls: 'badge-pending', lbl: r.status };
                      const deptPill  = DEPT_PILL[r.department] || 'pill-blue';
                      const patientInit = (r.patient?.name || 'P').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
                      const docInit     = (r.doctor?.name  || 'D').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
                      const dateStr = r.date ? new Date(r.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

                      const isHighlighted = new URLSearchParams(window.location.search).get('id') === r._id;
                      return (
                        <tr key={r._id} style={isHighlighted ? { background: 'rgba(26,115,232,0.06)', borderLeft: '4px solid var(--primary)' } : {}}>
                          {/* Patient col — for Admin and Doctor */}
                          {!isPatient && (
                            <td onClick={() => { setSelectedAppt(r); setShowModal(true); }} style={{ cursor: 'pointer' }}>
                              <div className="d-flex align-items-center">
                                <div className="doc-avatar">{patientInit}</div>
                                <div>
                                  <div style={{ fontWeight: 600, color: 'var(--primary)' }}>{r.patient?.name || '—'}</div>
                                  <div className="text-sub">{r.patient?.email || ''}</div>
                                </div>
                              </div>
                            </td>
                          )}

                          {/* Doctor col — for Admin and Patient */}
                          {!isDoctor && (
                            <td>
                              <div className="d-flex align-items-center">
                                <div className="doc-avatar" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>{docInit}</div>
                                <div>
                                  <div style={{ fontWeight: 600 }}>Dr. {r.doctor?.name || '—'}</div>
                                  <div className="text-sub">{r.doctor?.email || ''}</div>
                                </div>
                              </div>
                            </td>
                          )}

                          <td><span className={`pill-tag ${deptPill}`}>{r.department}</span></td>

                          <td>
                            <div>{dateStr}</div>
                            <div className="text-sub">{r.time}</div>
                          </td>

                           <td>
                            <div className="d-flex align-items-center gap-1">
                              <i className={r.appointmentType === 'Video Call' ? 'bi bi-camera-video text-primary' : 'bi bi-person-walking text-muted'}></i>
                              <span style={{fontSize: '.82rem'}}>{r.appointmentType}</span>
                            </div>
                          </td>

                          <td><span className={`badge-status ${statusObj.cls}`}>{statusObj.lbl}</span></td>

                          {/* Actions — admin & doctor only */}
                           {/* Actions */}
                          <td>
                            <div className="d-flex gap-1">
                              {r.appointmentType === 'Video Call' && r.status === 'Confirmed' && (
                                <button 
                                  className="btn-primary-custom" 
                                  style={{padding: '5px 12px', fontSize: '.75rem', background: '#7c3aed', borderColor: '#7c3aed'}}
                                  onClick={() => navigate(`/video-call/${r._id}`)}
                                >
                                  <i className="bi bi-camera-video-fill me-1"></i> Join Call
                                </button>
                              )}
                              
                              {!isPatient && (
                                <>
                                  {r.status === 'Pending' && (
                                    <>
                                      <button className="btn-sm-icon" style={{ background: '#d1fae5', color: '#059669', border: '1px solid #06d6a0' }} title="Confirm" onClick={() => updateStatus(r._id, 'Confirmed')}><i className="bi bi-check-lg"></i></button>
                                      <button className="btn-sm-icon" style={{ background: '#fee2e2', color: '#dc2626', border: '1px solid #e74c3c' }} title="Cancel"  onClick={() => updateStatus(r._id, 'Cancelled')}><i className="bi bi-x-lg"></i></button>
                                    </>
                                  )}
                                  {r.status === 'Confirmed' && (
                                    <>
                                      <button className="btn-sm-icon" style={{ background: '#d1fae5', color: '#059669' }} title="Complete" onClick={() => updateStatus(r._id, 'Completed')}><i className="bi bi-check2-all"></i></button>
                                      <button className="btn-sm-icon edit" title="Edit" onClick={() => { setSelectedAppt(r); setShowModal(true); }}><i className="bi bi-pencil-fill"></i></button>
                                    </>
                                  )}
                                  <button 
                                    className={`btn-sm-icon ${deleteConfirmId === r._id ? 'btn-danger-custom' : 'del'}`} 
                                    style={deleteConfirmId === r._id ? { width: 'auto', padding: '0 8px', fontSize: '.7rem' } : {}}
                                    title={deleteConfirmId === r._id ? "Click again to confirm" : "Delete"} 
                                    onClick={() => handleDelete(r._id)}
                                  >
                                    {deleteConfirmId === r._id ? 'Confirm?' : <i className="bi bi-trash-fill"></i>}
                                  </button>
                                </>
                              )}
                              {isPatient && r.status === 'Pending' && (
                                <button className="btn-sm-icon del" title="Cancel Booking" onClick={() => updateStatus(r._id, 'Cancelled')}><i className="bi bi-x-lg"></i></button>
                              )}
                              <button className="btn-sm-icon edit" title="View Details" onClick={() => { setSelectedAppt(r); setShowModal(true); }}><i className="bi bi-info-circle"></i></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Pagination */}
            <div className="d-flex justify-content-between align-items-center px-3 pb-3">
              <span style={{ fontSize: '.8rem', color: 'var(--text-light)' }}>
                Showing {filtered.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}–{Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length}
              </span>
              <div className="d-flex gap-1">
                <button className="btn-sm-icon edit" style={{ borderRadius: 8, opacity: currentPage === 1 ? 0.4 : 1 }} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}><i className="bi bi-chevron-left"></i></button>
                {[...Array(totalPages)].map((_, idx) => (
                  <button key={idx} className="btn-sm-icon" style={{ borderRadius: 8, border: 'none', background: currentPage === idx + 1 ? 'var(--primary)' : 'var(--primary-light)', color: currentPage === idx + 1 ? '#fff' : 'var(--primary)' }} onClick={() => setCurrentPage(idx + 1)}>{idx + 1}</button>
                ))}
                <button className="btn-sm-icon edit" style={{ borderRadius: 8, opacity: currentPage === totalPages ? 0.4 : 1 }} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}><i className="bi bi-chevron-right"></i></button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Appointment Detail Modal ────────────────── */}
      {showModal && selectedAppt && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16, overflow: 'hidden' }}>
              <div className="modal-header border-0 bg-light pb-2 pt-4 px-4">
                <h5 className="modal-title font-heading" style={{ fontWeight: 700 }}>Appointment Details</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <div className="modal-body px-4 pb-4 pt-3">
                <div className="card bg-light border-0 mb-3" style={{ borderRadius: 12 }}>
                  <div className="card-body p-3">
                    <div className="row g-2">
                      {!isPatient && (
                        <div className="col-6">
                          <div className="text-muted" style={{ fontSize: '.8rem' }}>Patient</div>
                          <div style={{ fontWeight: 600 }}>{selectedAppt.patient?.name || '—'}</div>
                        </div>
                      )}
                      {!isDoctor && (
                        <div className="col-6">
                          <div className="text-muted" style={{ fontSize: '.8rem' }}>Doctor</div>
                          <div style={{ fontWeight: 600 }}>Dr. {selectedAppt.doctor?.name || '—'}</div>
                        </div>
                      )}
                      <div className="col-6">
                        <div className="text-muted" style={{ fontSize: '.8rem' }}>Department</div>
                        <span className={`pill-tag ${DEPT_PILL[selectedAppt.department] || 'pill-blue'}`}>{selectedAppt.department}</span>
                      </div>
                      <div className="col-6">
                        <div className="text-muted" style={{ fontSize: '.8rem' }}>Date &amp; Time</div>
                        <div style={{ fontWeight: 600 }}>
                          {new Date(selectedAppt.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                          <span className="text-muted" style={{ fontWeight: 400 }}> · {selectedAppt.time}</span>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="text-muted" style={{ fontSize: '.8rem' }}>Status</div>
                        <span className={`badge-status ${(STATUS_MAP[selectedAppt.status] || {}).cls}`}>{selectedAppt.status}</span>
                      </div>
                      {selectedAppt.reason && (
                        <div className="col-12">
                          <div className="text-muted" style={{ fontSize: '.8rem' }}>Reason</div>
                          <div>{selectedAppt.reason}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button className="btn-outline-custom flex-grow-1" style={{ justifyContent: 'center' }} onClick={() => setShowModal(false)}>Close</button>
                  {selectedAppt.status === 'Pending' && !isPatient && (
                    <button className="btn-primary-custom flex-grow-1" style={{ justifyContent: 'center' }} onClick={() => { updateStatus(selectedAppt._id, 'Confirmed'); setShowModal(false); }}>
                      <i className="bi bi-check-lg"></i> Confirm
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;
