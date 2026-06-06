import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../../context/AuthContext';
import Header from '../../components/Header';

const PatientPrescriptions = () => {
  const { token } = useContext(AuthContext);

  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [searchQuery, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null); // expanded prescription id

  useEffect(() => {
    axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/prescriptions', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => {
        setPrescriptions(res.data);
        
        // Handle deep linking via ID
        const queryParams = new URLSearchParams(window.location.search);
        const highlightId = queryParams.get('id');
        if (highlightId) {
          setExpanded(highlightId);
          setTimeout(() => {
            const el = document.getElementById(`rx-${highlightId}`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 500);
        }
      })
      .catch(() => setError('Failed to load prescriptions.'))
      .finally(() => setLoading(false));
  }, [token, window.location.search]);

  const filtered = prescriptions.filter(rx => {
    const q = searchQuery.toLowerCase();
    return (
      rx.diagnosis?.toLowerCase().includes(q) ||
      rx.symptoms?.toLowerCase().includes(q) ||
      rx.doctor?.name?.toLowerCase().includes(q) ||
      rx.medicines?.some(m => m.name.toLowerCase().includes(q))
    );
  });

  const toggle = (id) => setExpanded(prev => (prev === id ? null : id));

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="My Prescriptions" breadcrumb="Patient / Prescriptions" />

        <div className="page-body">

          {/* ── Stats row ── */}
          <div className="row g-3 mb-4 no-print">
             <div className="col-6 col-md-3">
               <div className="stat-card" style={{ '--c': 'var(--primary)', '--ib': 'var(--primary-light)', padding: '14px 18px', cursor: 'pointer' }} onClick={() => setSearch('')}>
                 <div className="d-flex justify-content-between align-items-center">
                   <div>
                     <div className="value" style={{ fontSize: '1.6rem' }}>{prescriptions.length}</div>
                     <div className="label">Total Rx</div>
                   </div>
                   <div className="icon-wrap" style={{ margin: 0 }}><i className="bi bi-file-medical-fill"></i></div>
                 </div>
               </div>
             </div>
             <div className="col-6 col-md-3">
               <div className="stat-card" style={{ '--c': '#06d6a0', '--ib': '#d1fae5', padding: '14px 18px', cursor: 'pointer' }} onClick={() => setSearch('')}>
                 <div className="d-flex justify-content-between align-items-center">
                   <div>
                     <div className="value" style={{ fontSize: '1.6rem' }}>
                       {prescriptions.reduce((acc, rx) => acc + (rx.medicines?.length || 0), 0)}
                     </div>
                     <div className="label">Medicines</div>
                   </div>
                   <div className="icon-wrap" style={{ margin: 0, background: '#d1fae5', color: '#06d6a0' }}><i className="bi bi-capsule"></i></div>
                 </div>
               </div>
             </div>
             <div className="col-6 col-md-3">
               <div className="stat-card" style={{ '--c': '#f39c12', '--ib': '#fff7ed', padding: '14px 18px', cursor: 'pointer' }} onClick={() => setSearch('')}>
                 <div className="d-flex justify-content-between align-items-center">
                   <div>
                     <div className="value" style={{ fontSize: '1.6rem' }}>
                       {new Set(prescriptions.map(rx => rx.doctor?._id)).size}
                     </div>
                     <div className="label">Doctors</div>
                   </div>
                   <div className="icon-wrap" style={{ margin: 0, background: '#fff7ed', color: '#f39c12' }}><i className="bi bi-person-badge-fill"></i></div>
                 </div>
               </div>
             </div>
             <div className="col-6 col-md-3">
               <div className="stat-card" style={{ '--c': '#7c3aed', '--ib': '#f3e8ff', padding: '14px 18px', cursor: 'pointer' }} onClick={() => {
                 if (prescriptions[0]) setExpanded(prescriptions[0]._id);
                 window.scrollTo({ top: 400, behavior: 'smooth' });
               }}>
                 <div className="d-flex justify-content-between align-items-center">
                   <div>
                     <div className="value" style={{ fontSize: '1.6rem' }}>
                       {prescriptions[0]
                         ? new Date(prescriptions[0].createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
                         : '—'}
                     </div>
                     <div className="label">Latest Rx</div>
                   </div>
                   <div className="icon-wrap" style={{ margin: 0, background: '#f3e8ff', color: '#7c3aed' }}><i className="bi bi-clock-history"></i></div>
                 </div>
               </div>
             </div>
          </div>

          {/* ── Search ── */}
          <div className="d-flex gap-2 mb-3 no-print">
            <div className="header-search" style={{ flex: 1, minWidth: 200 }}>
              <i className="bi bi-search"></i>
              <input
                type="text"
                placeholder="Search by diagnosis, medicine, doctor…"
                style={{ width: '100%', paddingLeft: 36, border: '1.5px solid var(--border)', borderRadius: 9, padding: '9px 9px 9px 36px', fontSize: '.84rem', outline: 'none', background: '#fff' }}
                value={searchQuery}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* ── Content ── */}
          {loading ? (
            <div className="card-panel text-center py-5">
              <div className="spinner-border" style={{ color: 'var(--primary)', width: 32, height: 32, borderWidth: 3 }} role="status"></div>
              <div style={{ marginTop: 10, color: 'var(--text-mid)', fontSize: '.85rem' }}>Loading prescriptions…</div>
            </div>
          ) : error ? (
            <div className="card-panel text-center py-4" style={{ color: 'var(--danger)', fontSize: '.88rem' }}>
              <i className="bi bi-exclamation-triangle-fill me-2"></i>{error}
            </div>
          ) : filtered.length === 0 ? (
            <div className="card-panel text-center py-5">
              <div style={{ fontSize: '3.5rem', color: 'var(--border)' }}><i className="bi bi-folder-x"></i></div>
              <div style={{ marginTop: 12, color: 'var(--text-mid)', fontSize: '.9rem' }}>
                {searchQuery ? 'No prescriptions match your search.' : 'No prescriptions found yet.'}
              </div>
            </div>
          ) : (
            <div className="row g-3">
              {filtered.map(rx => {
                const isOpen = expanded === rx._id;
                const date   = new Date(rx.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
                const docInit = (rx.doctor?.name || 'D').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

                return (
                  <div key={rx._id} id={`rx-${rx._id}`} className={`col-12 ${isOpen ? 'print-this' : 'no-print'}`}>
                    <div className="card-panel" style={{ border: isOpen ? '1.5px solid var(--primary)' : '1px solid var(--border)', transition: 'border .2s' }}>

                      {/* Card Header — always visible */}
                      <div
                        className="d-flex align-items-center justify-content-between p-3 pb-3"
                        style={{ cursor: 'pointer' }}
                        onClick={() => toggle(rx._id)}
                      >
                        <div className="d-flex align-items-center gap-3">
                          <div className="doc-avatar" style={{ background: 'linear-gradient(135deg,#06d6a0,#1a73e8)', width: 44, height: 44, fontSize: '1rem' }}>
                            {docInit}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '.95rem' }}>{rx.diagnosis}</div>
                            <div className="text-sub">
                              Dr. {rx.doctor?.name || '—'} &nbsp;·&nbsp; {date}
                            </div>
                          </div>
                        </div>

                        <div className="d-flex align-items-center gap-3">
                          <span className="pill-tag pill-blue" style={{ whiteSpace: 'nowrap' }}>
                            <i className="bi bi-capsule me-1"></i>
                            {rx.medicines?.length || 0} medicine{rx.medicines?.length !== 1 ? 's' : ''}
                          </span>
                          <button
                            className="btn-sm-icon no-print"
                            style={{ background: 'var(--primary-light)', color: 'var(--primary)', border: 'none', transform: isOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform .2s' }}
                            onClick={(e) => { e.stopPropagation(); toggle(rx._id); }}
                          >
                            <i className="bi bi-chevron-down"></i>
                          </button>
                        </div>
                      </div>

                      {/* Expanded Details */}
                      {isOpen && (
                        <div className="px-3 pb-4 fade-in">
                          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>

                            {/* Symptoms */}
                            {rx.symptoms && (
                              <div className="mb-3">
                                <div style={{ fontSize: '.72rem', fontWeight: 700, color: 'var(--text-mid)', textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 6 }}>
                                  Chief Complaints / Symptoms
                                </div>
                                <div style={{ fontSize: '.9rem', fontWeight: 500, color: 'var(--text-main)', background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border)', whiteSpace: 'pre-wrap' }}>
                                  {rx.symptoms}
                                </div>
                              </div>
                            )}

                            {/* Medicines Table */}
                            <div className="mb-3">
                              <div style={{ fontSize: '.72rem', fontWeight: 700, color: 'var(--text-mid)', textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 10 }}>
                                Prescribed Medicines
                              </div>
                              <table className="table-custom">
                                <thead>
                                  <tr>
                                    <th>Medicine</th>
                                    <th>Dosage</th>
                                    <th>Frequency</th>
                                    <th>Timing</th>
                                    <th>Duration</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {rx.medicines?.map((m, i) => (
                                    <tr key={i}>
                                      <td>
                                        <div className="d-flex align-items-center gap-2">
                                          <div className="btn-sm-icon" style={{ background: 'var(--primary-light)', color: 'var(--primary)', border: 'none', pointerEvents: 'none' }}>
                                            <i className="bi bi-capsule"></i>
                                          </div>
                                          <span style={{ fontWeight: 600 }}>{m.name}</span>
                                        </div>
                                      </td>
                                      <td>{m.dosage}</td>
                                      <td>
                                        <span className="pill-tag pill-blue" style={{ fontSize: '.72rem' }}>{m.freq}</span>
                                      </td>
                                      <td>
                                        <span className={`pill-tag ${m.timing === 'Before Food' ? 'pill-orange' : 'pill-green'}`} style={{ fontSize: '.72rem' }}>{m.timing}</span>
                                      </td>
                                      <td>{m.duration}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            {/* Recommended Tests */}
                            {rx.tests && rx.tests.length > 0 && (
                              <div className="mb-3">
                                <div style={{ fontSize: '.72rem', fontWeight: 700, color: 'var(--text-mid)', textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 10 }}>
                                  Recommended Tests / Investigations
                                </div>
                                <div className="d-flex flex-wrap gap-2">
                                  {rx.tests.map((t, i) => (
                                    <div key={i} className="pill-tag pill-blue" style={{ padding: '8px 14px', fontSize: '.85rem' }}>
                                      <i className="bi bi-microscope me-2"></i>
                                      <span style={{ fontWeight: 600 }}>{t.name}</span>
                                      {t.instructions && <span className="ms-2 opacity-75" style={{ fontSize: '.75rem', borderLeft: '1px solid rgba(0,0,0,0.1)', paddingLeft: 8 }}>{t.instructions}</span>}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Doctor's Notes */}
                            {rx.notes && (
                              <div style={{
                                background: 'var(--primary-light)', borderRadius: 9,
                                borderLeft: '3px solid var(--primary)',
                                padding: '12px 16px', fontSize: '.85rem'
                              }}>
                                <div style={{ fontWeight: 700, marginBottom: 4, color: 'var(--primary)' }}>
                                  <i className="bi bi-chat-left-text-fill me-2"></i>Doctor's Notes
                                </div>
                                {rx.notes}
                              </div>
                            )}

                            {/* Print */}
                            <div className="d-flex justify-content-end mt-3 no-print">
                              <button className="btn-outline-custom" style={{ fontSize: '.8rem', padding: '6px 14px' }} onClick={() => window.print()}>
                                <i className="bi bi-printer"></i> Print Prescription
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PatientPrescriptions;
