import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import Header from '../../components/Header';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

const DoctorDashboard = () => {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [patientList, setPatientList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('today');
  const [stats, setStats] = useState({
    today: 0,
    patients: 0,
    prescriptions: 0,
    unread: 0
  });

  useEffect(() => {
    const fetchData = async () => {
      // Helper to fetch individual resources and set their state immediately
      const fetchResource = async (url, callback) => {
        try {
          const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
          callback(res.data);
          return res.data;
        } catch (err) {
          console.error(`Error fetching ${url}:`, err);
        }
      };

      // Fetch appointments first as it's the main content
      fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/appointments', (apptsRes) => {
        const today = new Date().toDateString();
        const todayAppts = apptsRes.filter(a => new Date(a.date).toDateString() === today);
        setAppointments(todayAppts);
        
        // Count unique patients from appointments
        const validPatients = apptsRes.filter(a => a.patient && a.patient._id);
        const uniquePatientsMap = new Map(validPatients.map(a => [a.patient._id, a.patient]));
        setPatientList(Array.from(uniquePatientsMap.values()));

        setStats(prev => ({
          ...prev,
          today: todayAppts.length,
          patients: uniquePatientsMap.size,
        }));
      });

      // Fetch other stats independently
      fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/notifications', (notifRes) => {
        // Just for unread count if needed, or other notifications
      });

      fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/chat/contacts', (chatRes) => {
        setStats(prev => ({
          ...prev,
          unread: chatRes.reduce((s, c) => s + (c.unread || 0), 0)
        }));
      });

      fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/prescriptions/count', (prescRes) => {
        setStats(prev => ({
          ...prev,
          prescriptions: prescRes.count || 0
        }));
      });

      setLoading(false);
    };

    if (token) fetchData();
  }, [token]);

  const updateStatus = async (id, newStatus) => {
    try {
      await axios.patch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/appointments/${id}/status`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAppointments(prev => prev.map(a => a._id === id ? { ...a, status: newStatus } : a));
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!id) {
      alert('Error: Appointment ID is missing');
      return;
    }
    if (window.confirm('Are you sure you want to cancel this appointment?')) {
      try {
        await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/appointments/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAppointments(prev => prev.filter(a => a._id !== id));
      } catch (err) {
        alert('Failed to delete appointment');
      }
    }
  };

  const handleReschedule = (id, currentTime) => {
    // Basic implementation for now
    alert('Rescheduling feature coming soon. Please use the Appointments page.');
  };

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Doctor Dashboard" breadcrumb="Doctor / Dashboard" />
        
        <div className="page-body">
          <div className="row g-3 mb-4">
            <div className="col-xl-3 col-md-6" onClick={() => setActiveTab('today')} style={{cursor: 'pointer'}}>
              <div className="stat-card" style={{'--c':'#1a73e8','--ib':'#e8f0fe', border: activeTab === 'today' ? '2px solid #1a73e8' : '2px solid transparent', transform: activeTab === 'today' ? 'translateY(-2px)' : 'none'}}>
                <div className="icon-wrap"><i className="bi bi-calendar-check-fill"></i></div>
                <div className="value">{stats.today}</div>
                <div className="label">Today's Appointments</div>
                <div className="change up"><i className="bi bi-arrow-down-short"></i>View list below</div>
              </div>
            </div>
            
            <div className="col-xl-3 col-md-6" onClick={() => setActiveTab('patients')} style={{cursor: 'pointer'}}>
              <div className="stat-card" style={{'--c':'#06d6a0','--ib':'#d1fae5', border: activeTab === 'patients' ? '2px solid #06d6a0' : '2px solid transparent', transform: activeTab === 'patients' ? 'translateY(-2px)' : 'none'}}>
                <div className="icon-wrap"><i className="bi bi-people-fill"></i></div>
                <div className="value">{stats.patients}</div>
                <div className="label">Total Patients</div>
                <div className="change up"><i className="bi bi-arrow-down-short"></i>View list below</div>
              </div>
            </div>
            
            <div className="col-xl-3 col-md-6" onClick={() => navigate(`/${user?.role}/prescriptions?tab=history`)} style={{cursor: 'pointer'}}>
              <div className="stat-card" style={{'--c':'#f39c12','--ib':'#fff7ed'}}>
                <div className="icon-wrap"><i className="bi bi-file-medical-fill"></i></div>
                <div className="value">{stats.prescriptions}</div>
                <div className="label">Prescriptions Issued</div>
                <div className="change up"><i className="bi bi-arrow-up-short"></i>View history</div>
              </div>
            </div>
            
            <div className="col-xl-3 col-md-6" onClick={() => navigate(`/${user?.role}/chat`)} style={{cursor: 'pointer'}}>
              <div className="stat-card" style={{'--c':'#e74c3c','--ib':'#fee2e2'}}>
                <div className="icon-wrap"><i className="bi bi-chat-dots-fill"></i></div>
                <div className="value">{stats.unread}</div>
                <div className="label">Unread Messages</div>
                <div className="change down"><i className="bi bi-arrow-up-short"></i>View messages</div>
              </div>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-xl-12">
              <div className="card-panel">
                <div className="d-flex align-items-center justify-content-between p-3 pb-0">
                  <h5 className="font-heading" style={{fontSize:'1rem',fontWeight:700}}>
                    {activeTab === 'today' ? "Today's Appointments" : "My Patients"}
                  </h5>
                  {activeTab === 'today' ? (
                    <Link to={`/${user?.role}/appointments`} className="btn-primary-custom" style={{fontSize:'.78rem',padding:'6px 14px'}}><i className="bi bi-calendar3"></i> Full View</Link>
                  ) : (
                    <Link to={`/${user?.role}/prescriptions`} className="btn-primary-custom" style={{fontSize:'.78rem',padding:'6px 14px'}}><i className="bi bi-person-lines-fill"></i> Consult Patient</Link>
                  )}
                </div>
                
                {activeTab === 'today' && (
                  <div className="p-3 animation-fade-in" style={{overflowX:'auto'}}>
                    <table className="table-custom">
                      <thead><tr><th>Patient</th><th>Time</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
                      <tbody>
                        {loading ? <tr><td colSpan="5" className="text-center py-4">Loading...</td></tr> :
                         appointments.length === 0 ? <tr><td colSpan="5" className="text-center py-4 text-muted">No appointments for today.</td></tr> : appointments.map((r, i) => (
                          <tr key={r._id}>
                            <td>
                              <div className="d-flex align-items-center">
                                <div className="doc-avatar" style={{background: 'var(--primary)'}}>{(r.patient?.name || 'P').split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
                                <div>
                                  <div style={{fontWeight:600}}>{r.patient?.name || 'Unknown Patient'}</div>
                                  <div className="text-sub">{r.reason || 'General Checkup'}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{fontWeight: 600}}>{r.time}</td>
                            <td>
                              <div className="d-flex align-items-center gap-1">
                                <i className={r.appointmentType === 'Video Call' ? 'bi bi-camera-video text-primary' : 'bi bi-person-walking text-muted'}></i>
                                <span style={{fontSize: '.82rem'}}>{r.appointmentType || 'In-Person'}</span>
                              </div>
                            </td>
                            <td><span className={`badge-status badge-${r.status.toLowerCase()}`}>{r.status}</span></td>
                            <td>
                              {r.status === 'Pending' ? (
                                <div className="d-flex gap-1">
                                  <button className="btn-sm-icon" style={{background: '#d1fae5', color: '#059669', border: '1px solid #06d6a0'}} title="Confirm" onClick={() => updateStatus(r._id, 'Confirmed')}><i className="bi bi-check-lg"></i></button>
                                  <button className="btn-sm-icon edit" title="Reschedule" onClick={() => handleReschedule(r._id, r.time)}><i className="bi bi-arrow-repeat"></i></button>
                                  <button className="btn-sm-icon del" title="Cancel" onClick={() => handleDelete(r._id)}><i className="bi bi-x-lg"></i></button>
                                </div>
                              ) : (
                               <div className="d-flex gap-1">
                                  {r.appointmentType === 'Video Call' && r.status === 'Confirmed' && (
                                    <button className="btn-sm-icon" style={{background: '#7c3aed', color: '#fff', border: 'none'}} title="Join Video Call" onClick={() => navigate(`/video-call/${r._id}`)}><i className="bi bi-camera-video-fill"></i></button>
                                  )}
                                  <button className="btn-sm-icon" style={{background: 'var(--primary-light)', color: 'var(--primary)', border: 'none'}} title="Start Consultation" onClick={() => navigate(`/${user?.role}/prescriptions`)}><i className="bi bi-play-fill"></i></button>
                                  <button className="btn-sm-icon del" title="Cancel" onClick={() => handleDelete(r._id)}><i className="bi bi-x-lg"></i></button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeTab === 'patients' && (
                  <div className="p-3 animation-fade-in" style={{overflowX:'auto'}}>
                    <table className="table-custom">
                      <thead><tr><th>Patient Details</th><th>Gender & Age</th><th>Contact</th><th>Actions</th></tr></thead>
                      <tbody>
                        {loading ? <tr><td colSpan="4" className="text-center py-4">Loading...</td></tr> :
                         patientList.length === 0 ? <tr><td colSpan="4" className="text-center py-4 text-muted">No patients found.</td></tr> : patientList.map((p, i) => (
                          <tr key={p._id || i}>
                            <td>
                              <div className="d-flex align-items-center">
                                <div className="doc-avatar" style={{background: '#06d6a0'}}>{(p.name || 'P').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}</div>
                                <div>
                                  <div style={{fontWeight:600}}>{p.name || 'Unknown Patient'}</div>
                                  <div className="text-sub" style={{fontSize: '.8rem'}}>ID: {p._id ? `#${p._id.slice(-6).toUpperCase()}` : '—'}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div>{p.gender || 'N/A'}</div>
                              <div className="text-sub" style={{fontSize: '.8rem'}}>{p.age ? `${p.age} yrs` : '—'}</div>
                            </td>
                            <td>
                              <div>{p.email || '—'}</div>
                              <div className="text-sub" style={{fontSize: '.8rem'}}>{p.phone || '—'}</div>
                            </td>
                            <td>
                              <button className="btn-primary-custom" style={{padding: '5px 12px', fontSize: '.75rem'}} onClick={() => navigate(`/${user?.role}/prescriptions`)}>
                                <i className="bi bi-clipboard2-pulse"></i> Consult
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;
