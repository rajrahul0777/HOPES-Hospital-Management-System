import React, { useState, useEffect, useContext } from 'react';
import Header from '../../components/Header';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../../context/AuthContext';
import { toast } from 'react-toastify';

/* ── Star Rating Component ── */
const StarRating = ({ value, onChange, readonly = false }) => {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {[1, 2, 3, 4, 5].map(star => (
        <i
          key={star}
          className={`bi ${(hover || value) >= star ? 'bi-star-fill' : 'bi-star'}`}
          style={{
            fontSize: readonly ? '1rem' : '1.4rem',
            color: (hover || value) >= star ? 'var(--warning)' : 'var(--border)',
            cursor: readonly ? 'default' : 'pointer',
            transition: 'color .15s',
          }}
          onMouseEnter={() => !readonly && setHover(star)}
          onMouseLeave={() => !readonly && setHover(0)}
          onClick={() => !readonly && onChange && onChange(star)}
        />
      ))}
    </div>
  );
};

const DEPT_COLORS = {
  'Cardiologist':     { bg: '#e8f0fe', color: '#1a73e8' },
  'Neurologist':      { bg: '#fff7ed', color: '#f39c12' },
  'Orthopedist':      { bg: '#d1fae5', color: '#065f46' },
  'Dermatologist':    { bg: '#f3e8ff', color: '#7c3aed' },
  'Pediatrician':     { bg: '#d1fae5', color: '#065f46' },
  'General Physician':{ bg: '#e8f0fe', color: '#1a73e8' },
};

const PatientDashboard = () => {
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  // ── Feedback state ──────────────────────────────────────
  const [doctors, setDoctors]         = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [rating, setRating]           = useState(0);
  const [comment, setComment]         = useState('');
  const [submitting, setSubmitting]   = useState(false);

  // ── Top doctors state ───────────────────────────────────
  const [topDoctors, setTopDoctors]   = useState([]);
  const [myFeedback, setMyFeedback]   = useState([]);

  // ── Notifications state ──────────────────────────────────
  const [notifications, setNotifications] = useState([]);

  // ── Dashboard state ───────────────────────────────────
  const [appointments, setAppointments] = useState([]);
  const [apptStats, setApptStats]       = useState({ upcoming: 0, past: 0, nextAppt: null });
  const [prescCount, setPrescCount]     = useState(0);

  const fetchData = async () => {
    // Helper to fetch individual resources and set their state immediately
    const fetchResource = async (url, setter, mapper = (d) => d) => {
      try {
        const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
        setter(mapper(res.data));
        return res.data;
      } catch (err) {
        console.error(`Error fetching ${url}:`, err);
      }
    };

    // Parallel fetch but individual state updates for faster UI populating
    fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/doctors', (data) => {
      setDoctors(data);
      if (data.length > 0) setSelectedDoctor(data[0]._id);
    });
    fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/feedback/top-doctors', setTopDoctors);
    fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/feedback/my-feedback', setMyFeedback);
    fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/notifications', setNotifications);
    fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/appointments', (data) => setAppointments(data.slice(0, 5)));
    fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/appointments/stats/my', setApptStats);
    fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/prescriptions', (data) => setPrescCount(data.length));
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDoctor) { toast.warn('Please select a doctor.'); return; }
    if (!rating) { toast.warn('Please select a star rating.'); return; }
    
    setSubmitting(true);
    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/feedback',
        { doctor: selectedDoctor, rating, comment },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Thank you! Your feedback has been submitted.');
      
      // Clear form
      setRating(0);
      setComment('');
      
      // Small delay to ensure DB aggregation reflects changes
      setTimeout(async () => {
        await fetchData();
        // Also explicitly refresh top-doctors and my-feedback just in case
        const [myRes, topRes] = await Promise.all([
          axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/feedback/my-feedback', { headers: { Authorization: `Bearer ${token}` } }),
          axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/feedback/top-doctors', { headers: { Authorization: `Bearer ${token}` } })
        ]);
        if (myRes.data) setMyFeedback(myRes.data);
        if (topRes.data) setTopDoctors(topRes.data);
      }, 500);
      
    } catch (err) {
      console.error('Feedback Error:', err);
      toast.error(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Support Modal state ──────────────────────────────────
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [supportData, setSupportData]           = useState({ subject: 'General Query', message: '' });
  const [supportLoading, setSupportLoading]     = useState(false);

  const handleSupportSubmit = async (e) => {
    e.preventDefault();
    setSupportLoading(true);
    try {
      // Simulate success for now
      toast.success('Your request has been sent to our Helpdesk.');
      setSupportData({ subject: 'General Query', message: '' });
      setShowSupportModal(false);
    } catch (err) {
      toast.error('Failed to send request. Please try again.');
    } finally {
      setSupportLoading(false);
    }
  };

  const alreadyRated = (doctorId) => myFeedback.find(f => f.doctor?._id === doctorId);

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Patient Dashboard" breadcrumb="Patient / Home" />
        
        <div className="page-body">
          {/* Wellness Greeting Row */}
          <div className="row g-4 mb-4">
            <div className="col-lg-7">
              <div className="card-panel h-100 p-4 d-flex flex-column justify-content-center" style={{
                background: 'linear-gradient(135deg, #06d6a0 0%, #1a73e8 100%)',
                color: 'white',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div style={{position:'absolute', right:'-10px', bottom:'-10px', opacity:0.12, fontSize:'8rem'}}>
                  <i className="bi bi-heart-pulse"></i>
                </div>
                <div className="d-flex align-items-center gap-2 mb-2" style={{opacity: 0.9}}>
                  <i className="bi bi-shield-check"></i> 
                  <span style={{fontSize: '.85rem', fontWeight: 600, letterSpacing: '.5px'}}>SECURE MEDICAL PANEL</span>
                </div>
                <h2 className="font-heading mb-2" style={{fontWeight: 800}}>Welcome Back!</h2>
                <p style={{opacity: 0.9, maxWidth: '450px', fontSize: '.95rem'}}>Manage your medical records, book appointments, and stay in touch with your doctors easily.</p>
                <div className="d-flex gap-3 mt-3">
                  <button onClick={() => navigate('/patient/book-appointment')} className="btn-primary-custom" style={{background: 'white', color: '#1a73e8', border: 'none'}}>Book Appointment</button>
                  <button onClick={() => navigate('/patient/prescriptions')} className="btn-outline-custom" style={{borderColor: 'rgba(255,255,255,0.4)', color: 'white'}}>Check Records</button>
                </div>
              </div>
            </div>
            
            <div className="col-lg-5">
              <div className="card-panel h-100 p-4">
                <h5 className="font-heading mb-3" style={{fontWeight: 700}}>Your Next Visit</h5>
                {apptStats.nextAppt ? (
                  <div className="d-flex align-items-start gap-3 p-3 rounded-4" style={{background: 'var(--bg-app)', border: '1px solid var(--border)'}}>
                    <div className="doc-avatar" style={{width: 50, height: 50, borderRadius: 12, fontSize: '1.2rem', background: 'var(--primary-light)', color: 'var(--primary)'}}>
                      <i className="bi bi-calendar2-check"></i>
                    </div>
                    <div>
                      <div className="fw-800" style={{fontSize: '1.05rem', color: 'var(--text-dark)'}}>{new Date(apptStats.nextAppt.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</div>
                      <div className="text-sub fw-600 mb-1">{apptStats.nextAppt.time}</div>
                      <div className="pill-tag pill-blue" style={{fontSize: '.75rem'}}>Dr. {apptStats.nextAppt.doctor?.name}</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 border rounded-4 border-dashed">
                    <i className="bi bi-calendar-x text-sub mb-2" style={{fontSize: '1.5rem'}}></i>
                    <div className="text-sub" style={{fontSize: '.85rem'}}>No upcoming visits scheduled</div>
                    <Link to="/patient/book-appointment" className="text-primary fw-600 mt-2 d-inline-block" style={{fontSize: '.85rem', textDecoration: 'none'}}>Book a checkup</Link>
                  </div>
                )}
                <div className="mt-3 d-flex gap-2">
                  <div className="flex-grow-1 p-2 border rounded-3 text-center">
                    <div className="text-sub" style={{fontSize: '.7rem'}}>Prescriptions</div>
                    <div className="fw-800">{prescCount}</div>
                  </div>
                  <div className="flex-grow-1 p-2 border rounded-3 text-center">
                    <div className="text-sub" style={{fontSize: '.7rem'}}>Completed</div>
                    <div className="fw-800">{apptStats.past}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="row g-4">
            {/* Left Main Content */}
            <div className="col-xl-8">
              {/* Quick Actions Grid */}
              <div className="row g-3 mb-4">
                {[
                  { label: 'Book Visit', icon: 'bi-calendar-plus', path: '/patient/book-appointment', color: '#1a73e8' },
                  { label: 'My Records', icon: 'bi-folder2-open', path: '/patient/prescriptions', color: '#06d6a0' },
                  { label: 'Messages', icon: 'bi-chat-heart', path: '/patient/chat', color: '#7c3aed' },
                  { label: 'Support', icon: 'bi-headset', action: () => setShowSupportModal(true), color: '#f39c12' },
                ].map((act, i) => (
                  <div key={i} className="col-6 col-md-3">
                    <div 
                      onClick={() => act.path ? navigate(act.path) : act.action()}
                      className="card-panel p-3 text-center h-100 d-flex flex-column align-items-center justify-content-center gap-2"
                      style={{cursor: 'pointer', transition: 'all 0.2s', border: '1px solid var(--border)'}}
                      onMouseOver={e => e.currentTarget.style.borderColor = act.color}
                      onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border)'}
                    >
                      <div className="doc-avatar" style={{width: 44, height: 44, background: `${act.color}15`, color: act.color, fontSize: '1.2rem'}}>
                        <i className={`bi ${act.icon}`}></i>
                      </div>
                      <span className="fw-700" style={{fontSize: '.85rem'}}>{act.label}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent Appointments */}
              <div className="card-panel mb-4">
                <div className="d-flex align-items-center justify-content-between p-4 pb-0">
                  <h5 className="font-heading" style={{fontWeight: 700}}>Your Recent Activity</h5>
                  <Link to="/patient/appointments" className="btn-outline-custom" style={{fontSize: '.78rem', padding: '6px 14px'}}>See All <i className="bi bi-arrow-right"></i></Link>
                </div>
                <div className="p-4" style={{overflowX:'auto'}}>
                  <table className="table-custom">
                    <thead><tr><th>Doctor Name</th><th>Type</th><th>Visit Time</th><th>Status</th></tr></thead>
                    <tbody>
                      {appointments.length === 0 ? (
                        <tr><td colSpan="4" className="text-center py-5 text-muted">No visits found.</td></tr>
                      ) : appointments.map(app => (
                        <tr key={app._id}>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div className="doc-avatar" style={{width: 34, height: 34}}>{(app.doctor?.name || 'D').charAt(0)}</div>
                              <div>
                                <div className="fw-700" style={{fontSize: '.85rem'}}>Dr. {app.doctor?.name || 'Provider'}</div>
                                <div className="text-sub" style={{fontSize: '.72rem'}}>{app.department}</div>
                              </div>
                            </div>
                          </td>
                          <td><span className="pill-tag pill-blue" style={{fontSize: '.72rem'}}>{app.appointmentType || 'Regular'}</span></td>
                          <td>
                            <div style={{fontSize: '.85rem', fontWeight: 500}}>{new Date(app.date).toLocaleDateString()}</div>
                            <div className="text-sub" style={{fontSize: '.75rem'}}>{app.time}</div>
                          </td>
                          <td><span className={`badge-status badge-${app.status.toLowerCase()}`}>{app.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Top Rated Recommendations */}
              <div className="card-panel p-4 overflow-hidden" style={{position: 'relative'}}>
                <div className="section-header mb-4 d-flex justify-content-between align-items-center">
                  <div>
                    <h5 className="font-heading mb-1" style={{fontWeight: 700}}>Best Doctors for You</h5>
                    <div className="text-sub" style={{fontSize: '.82rem'}}>Recommended based on high ratings</div>
                  </div>
                  <div className="d-none d-md-block">
                    <span className="badge bg-light text-dark rounded-pill px-3 py-2" style={{fontSize: '0.7rem', fontWeight: 600}}>
                      <i className="bi bi-stars text-warning me-1"></i> TOP RATED
                    </span>
                  </div>
                </div>
                <div className="row g-3">
                  {topDoctors.length === 0 ? (
                    <div className="col-12 text-center py-4">
                      <div className="text-muted" style={{fontSize: '.85rem'}}>No recommendations available yet</div>
                    </div>
                  ) : topDoctors.slice(0, 6).map((doc, i) => (
                    <div key={doc._id} className="col-12 col-md-6 col-xl-4 fade-in-up" style={{animationDelay: `${i * 0.05}s`}}>
                      <div 
                        className="d-flex align-items-center gap-3 p-3 rounded-4 border hover-shadow-sm transition-all h-100" 
                        style={{background: 'white', cursor: 'pointer', border: '1px solid #edf2f7'}}
                        onClick={() => navigate('/patient/book-appointment')}
                      >
                        <div className="doc-avatar shadow-sm" style={{
                          width: 50, 
                          height: 50, 
                          borderRadius: 14, 
                          fontSize: '1.1rem',
                          background: 'linear-gradient(135deg, #1a73e8 0%, #06d6a0 100%)',
                          color: 'white',
                          flexShrink: 0
                        }}>
                          {doc.name.charAt(0)}
                        </div>
                        <div className="flex-grow-1 overflow-hidden">
                          <div className="fw-800 text-truncate" style={{fontSize: '.88rem', color: 'var(--text-dark)'}}>Dr. {doc.name}</div>
                          <div className="d-flex align-items-center gap-2 mt-1">
                            <StarRating value={Math.round(doc.avgRating)} readonly />
                            <span className="fw-700 text-dark" style={{fontSize: '.78rem'}}>{doc.avgRating}</span>
                          </div>
                        </div>
                        <div className="btn-sm-icon view-btn bg-light border-0 d-none d-sm-flex" style={{width: 32, height: 32}}>
                          <i className="bi bi-chevron-right" style={{fontSize: '0.8rem'}}></i>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="col-xl-4">
              {/* Notifications Hub */}
              <div className="card-panel p-4 mb-4">
                <div className="d-flex align-items-center justify-content-between mb-4">
                  <h5 className="font-heading m-0" style={{fontWeight: 700}}>New Alerts</h5>
                  {notifications.filter(n => !n.read).length > 0 && <span className="badge bg-danger rounded-pill">{notifications.filter(n => !n.read).length} New</span>}
                </div>
                <div className="notif-scroll" style={{maxHeight: 300, overflowY: 'auto'}}>
                  {notifications.length === 0 ? (
                    <div className="text-center py-4 text-sub">No new alerts</div>
                  ) : notifications.slice(0, 4).map(n => (
                    <div key={n._id} className={`p-3 rounded-3 mb-2 ${n.read ? '' : 'bg-light border-start border-4 border-primary'}`} style={{cursor: 'pointer'}} onClick={() => navigate(n.link || '/patient')}>
                      <div className="fw-700" style={{fontSize: '.82rem', marginBottom: 2}}>{n.title}</div>
                      <div className="text-sub" style={{fontSize: '.78rem', lineHeight: 1.3}}>{n.message}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Patient Satisfaction - Feedback */}
              <div className="card-panel p-4">
                <h5 className="font-heading mb-4" style={{fontWeight: 700}}>Give Feedback</h5>
                <form onSubmit={handleFeedbackSubmit}>
                  <div className="mb-3">
                    <label className="form-label-custom">Select Doctor</label>
                    <select className="form-control-custom" value={selectedDoctor} onChange={e => setSelectedDoctor(e.target.value)}>
                      {doctors.map(d => <option key={d._id} value={d._id}>Dr. {d.name}</option>)}
                    </select>
                  </div>
                  <div className="mb-4">
                    <label className="form-label-custom text-center d-block">Your Experience</label>
                    <div className="d-flex justify-content-center mt-2">
                      <StarRating value={rating} onChange={setRating} />
                    </div>
                  </div>
                  <div className="mb-3">
                    <textarea className="form-control-custom" rows="3" placeholder="How was your visit?..." value={comment} onChange={e => setComment(e.target.value)}></textarea>
                  </div>
                  <button type="submit" className="btn-primary-custom w-100" style={{justifyContent: 'center'}} disabled={submitting}>
                    {submitting ? 'Sending...' : 'Submit Feedback'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* ── Support & Help Hub Modal ────────────────── */}
      {showSupportModal && (
        <div className="modal-custom-overlay">
          <div className="modal-custom-content" style={{maxWidth: '500px'}}>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h4 className="font-heading m-0" style={{fontWeight: 800}}>Help & Support Hub</h4>
              <button className="btn-close" onClick={() => setShowSupportModal(false)}></button>
            </div>

            <div className="row g-3 mb-4">
              <div className="col-6">
                <a href="tel:+919876543210" className="card-panel p-3 text-center d-block text-decoration-none" style={{background: '#e8f0fe'}}>
                  <i className="bi bi-telephone-fill text-primary" style={{fontSize: '1.5rem'}}></i>
                  <div className="fw-700 mt-2 text-dark">Call Helpline</div>
                  <div className="text-sub" style={{fontSize: '.7rem'}}>24/7 Available</div>
                </a>
              </div>
              <div className="col-6">
                <a href="https://wa.me/919876543210" target="_blank" rel="noreferrer" className="card-panel p-3 text-center d-block text-decoration-none" style={{background: '#d1fae5'}}>
                  <i className="bi bi-whatsapp text-success" style={{fontSize: '1.5rem'}}></i>
                  <div className="fw-700 mt-2 text-dark">WhatsApp</div>
                  <div className="text-sub" style={{fontSize: '.7rem'}}>Quick Chat</div>
                </a>
              </div>
            </div>

            <div className="card-panel p-3">
              <h6 className="fw-800 mb-3">Request Assistance</h6>
              <form onSubmit={handleSupportSubmit}>
                <div className="mb-3">
                  <label className="form-label-custom">Subject</label>
                  <select className="form-control-custom" value={supportData.subject} onChange={e => setSupportData({...supportData, subject: e.target.value})}>
                    <option>General Query</option>
                    <option>Technical Issue</option>
                    <option>Billing Question</option>
                    <option>Report a Bug</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label-custom">Message</label>
                  <textarea 
                    className="form-control-custom" 
                    rows="3" 
                    placeholder="Tell us how we can help..."
                    value={supportData.message}
                    onChange={e => setSupportData({...supportData, message: e.target.value})}
                    required
                  ></textarea>
                </div>


                <button type="submit" className="btn-primary-custom w-100 justify-content-center" disabled={supportLoading}>
                  {supportLoading ? 'Sending...' : 'Send Request'}
                </button>
              </form>
            </div>
            
            <div className="text-center mt-4">
              <div className="text-sub" style={{fontSize: '.75rem'}}>Hospital Support Email: support@hopes.com</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientDashboard;
