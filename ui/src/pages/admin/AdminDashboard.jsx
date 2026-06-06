import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import CountUpModule from 'react-countup';
const CountUp = CountUpModule.default || CountUpModule;
import Header from '../../components/Header';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

const AdminDashboard = () => {
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    doctors: 0,
    patients: 0,
    admins: 0,
    appointments: 0,
    departments: 0,
    revenue: 0,
    walkinRequests: 0,
    hospitalHealth: {
      overall: 0,
      satisfaction: '0.0',
      attendance: 0,
      trend: '+0%'
    }
  });
  const [recentAppts, setRecentAppts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      // Helper to fetch individual resources
      const fetchResource = async (url, callback) => {
        try {
          const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
          callback(res.data);
        } catch (err) {
          console.error(`Error fetching ${url}:`, err);
        }
      };

      // Fetch stats and recent appointments in parallel but update independently
      fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/stats', setStats);
      fetchResource((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/appointments', (data) => setRecentAppts(data.slice(0, 5)));
      // Fetch walk-in booking count
      fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/enquiries/public-bookings/all')
        .then(r => r.json())
        .then(data => {
          const newCount = Array.isArray(data) ? data.filter(b => b.status === 'New').length : 0;
          setStats(prev => ({ ...prev, walkinRequests: Array.isArray(data) ? data.length : 0, newWalkins: newCount }));
        })
        .catch(() => {});

      setLoading(false);
    };

    if (token) fetchData();
  }, [token]);

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Administrative Hub" breadcrumb="Admin / Dashboard" />
        
        <div className="page-body">
          {/* Welcome & Stats Row */}
          <div className="row g-4 mb-4">
            <div className="col-lg-8">
              <div className="card-panel h-100 p-4 d-flex flex-column justify-content-center" style={{
                background: 'linear-gradient(135deg, #1a73e8 0%, #0d47a1 100%)',
                color: 'white',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div style={{position:'absolute', right:'-20px', top:'-20px', opacity:0.1, fontSize:'10rem'}}>
                  <i className="bi bi-hospital"></i>
                </div>
                <h2 className="font-heading mb-2" style={{fontWeight: 800}}>Welcome back, Admin</h2>
                <p style={{opacity: 0.9, maxWidth: '500px'}}>Monitor your hospital's operations, manage staff schedules, and track patient appointments all from one professional dashboard.</p>
                <div className="d-flex gap-3 mt-3">
                  <button onClick={() => navigate('/admin/users')} className="btn-primary-custom" style={{background: 'white', color: '#1a73e8', border: 'none'}}>Manage Users</button>
                  <button onClick={() => navigate('/admin/appointments')} className="btn-outline-custom" style={{borderColor: 'rgba(255,255,255,0.5)', color: 'white'}}>Live Appointments</button>
                </div>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card-panel h-100 p-4">
                <h5 className="font-heading mb-3" style={{fontWeight: 700}}>Hospital Health</h5>
                {loading ? (
                  <div className="d-flex align-items-center justify-content-center h-100 pb-4">
                    <div className="spinner-border text-primary spinner-border-sm"></div>
                  </div>
                ) : (
                  <>
                    <div className="d-flex align-items-end gap-2 mb-2">
                      <div style={{fontSize: '2rem', fontWeight: 800, color: 'var(--primary)'}}>
                        <CountUp end={stats.hospitalHealth?.overall || 0} duration={2} />%
                      </div>
                      <div className="text-sub mb-2" style={{color: '#06d6a0'}}><i className="bi bi-graph-up-arrow"></i> {stats.hospitalHealth?.trend || '+0%'}</div>
                    </div>
                    <div className="progress-mini mb-3">
                      <div className="progress-mini-fill" style={{width: `${stats.hospitalHealth?.overall || 0}%`, transition: 'width 1s ease-in-out'}}></div>
                    </div>
                    <div className="d-flex flex-column gap-2">
                      <div className="d-flex justify-content-between align-items-center" style={{fontSize: '.85rem'}}>
                        <span className="text-sub">Patient Satisfaction</span>
                        <span className="fw-600"><CountUp end={parseFloat(stats.hospitalHealth?.satisfaction || '0.0')} decimals={1} duration={2} />/5.0</span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center" style={{fontSize: '.85rem'}}>
                        <span className="text-sub">Staff Attendance</span>
                        <span className="fw-600"><CountUp end={stats.hospitalHealth?.attendance || 0} duration={2} />%</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="row g-3 mb-4">
            {[
              { label: 'Total Doctors', val: stats.doctors, icon: 'bi-person-badge', col: '#1a73e8', bg: '#e8f0fe', path: '/admin/doctors' },
              { label: 'Active Patients', val: stats.patients, icon: 'bi-people', col: '#06d6a0', bg: '#d1fae5', path: '/admin/users?role=patient' },
              { label: 'Appointments', val: stats.appointments, icon: 'bi-calendar2-check', col: '#f39c12', bg: '#fff7ed', path: '/admin/appointments' },
              { label: 'Departments', val: stats.departments, icon: 'bi-building', col: '#e74c3c', bg: '#fee2e2', path: '/admin/departments' },
              { label: 'Revenue', val: stats.revenue || 0, prefix: '₹', icon: 'bi-wallet2', col: '#9b59b6', bg: '#f3e5f5', path: '/admin/billing' },
              { label: 'Walk-in Requests', val: stats.walkinRequests || 0, icon: 'bi-calendar-heart', col: '#0891b2', bg: '#e0f2fe', path: '/admin/enquiries?tab=walkin' },
            ].map((s, i) => (
              <div key={i} className="col-xl-2 col-md-4 col-sm-6" style={{flex: i >= 3 ? '1 0 20%' : ''}}>
                <div className="stat-card" onClick={() => navigate(s.path)} style={{'--c': s.col, '--ib': s.bg, cursor: 'pointer', height: '100%'}}>
                  <div className="icon-wrap"><i className={`bi ${s.icon}`}></i></div>
                  <div className="value">
                    {loading ? '...' : (
                      <CountUp 
                        end={typeof s.val === 'string' ? parseFloat(s.val) : s.val} 
                        prefix={s.prefix} 
                        separator="," 
                        duration={2} 
                      />
                    )}
                  </div>
                  <div className="label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="row g-4">
            {/* Quick Actions Panel */}
            <div className="col-xl-3">
              <div className="card-panel p-4 h-100">
                <h5 className="font-heading mb-4" style={{fontWeight: 700}}>Quick Actions</h5>
                <div className="d-grid gap-3">
                  {[
                    { label: 'View Schedules', icon: 'bi-calendar3', path: '/admin/schedule' },
                    { label: 'Walk-in Requests', icon: 'bi-calendar-heart', path: '/admin/enquiries?tab=walkin', badge: stats.newWalkins },
                    { label: 'Generate Billing', icon: 'bi-receipt', path: '/admin/billing' },
                    { label: 'Add New Staff', icon: 'bi-person-plus', path: '/admin/users' },
                    { label: 'System Settings', icon: 'bi-gear', path: '/admin' },
                  ].map((action, idx) => (
                    <div 
                      key={idx}
                      onClick={() => navigate(action.path)}
                      className="d-flex align-items-center gap-3 p-3 rounded-3"
                      style={{
                        background: 'var(--bg-app)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        border: '1px solid var(--border)'
                      }}
                      onMouseOver={e => e.currentTarget.style.borderColor = 'var(--primary)'}
                      onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border)'}
                    >
                      <div className="doc-avatar" style={{width: 40, height: 40, borderRadius: 10, fontSize: '1.1rem'}}>
                        <i className={`bi ${action.icon} text-primary`}></i>
                      </div>
                      <span className="fw-600" style={{fontSize: '.88rem'}}>{action.label}</span>
                      {action.badge > 0 && (
                        <span style={{ background: '#e74c3c', color: '#fff', borderRadius: 99, padding: '1px 8px', fontSize: '0.7rem', fontWeight: 700, marginLeft: 'auto' }}>{action.badge} New</span>
                      )}
                      {!action.badge && <i className="bi bi-chevron-right ms-auto text-sub" style={{fontSize: '.7rem'}}></i>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Appointments */}
            <div className="col-xl-9">
              <div className="card-panel h-100">
                <div className="d-flex align-items-center justify-content-between p-4 pb-0">
                  <div>
                    <h5 className="font-heading" style={{fontWeight: 700, marginBottom: 4}}>System Activities</h5>
                    <div className="text-sub" style={{fontSize: '.82rem'}}>Monitoring the latest 5 appointments across all departments</div>
                  </div>
                  <Link to="/admin/appointments" className="btn-outline-custom" style={{fontSize: '.78rem', padding: '6px 14px'}}>
                    View All Activity <i className="bi bi-arrow-right ms-1"></i>
                  </Link>
                </div>
                <div className="p-4" style={{overflowX: 'auto'}}>
                  <table className="table-custom">
                    <thead><tr><th>Patient</th><th>Doctor</th><th>Dept</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>
                      {loading ? <tr><td colSpan="6" className="text-center py-5"><div className="spinner-border text-primary spinner-border-sm"></div></td></tr> :
                       recentAppts.length === 0 ? <tr><td colSpan="6" className="text-center py-5 text-muted">No recent activities found.</td></tr> :
                       recentAppts.map((r) => (
                        <tr key={r._id}>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div className="doc-avatar" style={{width: 34, height: 34}}>{(r.patient?.name || 'P').charAt(0)}</div>
                              <div>
                                <div className="fw-600" style={{fontSize: '.85rem'}}>{r.patient?.name || 'Unknown'}</div>
                              </div>
                            </div>
                          </td>
                          <td><div className="fw-600" style={{fontSize: '.85rem'}}>Dr. {r.doctor?.name || 'Assigned'}</div></td>
                          <td><span className="pill-tag pill-blue" style={{fontSize: '.72rem'}}>{r.department || 'OPD'}</span></td>
                          <td>
                            <div style={{fontSize: '.82rem'}}>{new Date(r.date).toLocaleDateString()}</div>
                            <div className="text-sub" style={{fontSize: '.75rem'}}>{r.time}</div>
                          </td>
                          <td><span className={`badge-status badge-${r.status.toLowerCase()}`}>{r.status}</span></td>
                          <td>
                            <button className="btn-sm-icon view-btn" onClick={() => navigate('/admin/appointments')} title="Details"><i className="bi bi-eye"></i></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
