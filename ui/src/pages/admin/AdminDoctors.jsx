import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import CountUpModule from 'react-countup';
const CountUp = CountUpModule.default || CountUpModule;
import Header from '../../components/Header';
import { AuthContext } from '../../context/AuthContext';

const AdminDoctors = () => {
  const { token } = useContext(AuthContext);
  const [doctors, setDoctors] = useState([]);
  const [stats, setStats] = useState({ totalDoctors: 0, activeDoctors: 0, avgRating: '0.0' });
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'active'

  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  const [newDoctor, setNewDoctor] = useState({ name: '', dept: 'Cardiology', email: '', phone: '', password: '', confirmPassword: '', status: 'Active' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [doctorsResult, statsResult] = await Promise.allSettled([
        axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/doctors', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/doctors/stats', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      let fetchedDoctors = [];
      if (doctorsResult.status === 'fulfilled') {
        fetchedDoctors = doctorsResult.value.data;
        setDoctors(fetchedDoctors);
      }

      // Compute stats from fetched list for consistency, fallback to API stats
      if (statsResult.status === 'fulfilled') {
        const apiStats = statsResult.value.data;
        setStats({
          totalDoctors: fetchedDoctors.length || apiStats.totalDoctors || 0,
          activeDoctors: fetchedDoctors.filter(d => d.status === 'Active').length || apiStats.activeDoctors || 0,
          avgRating: apiStats.avgRating || '0.0'
        });
      } else {
        // Fallback: compute everything from fetched list
        setStats({
          totalDoctors: fetchedDoctors.length,
          activeDoctors: fetchedDoctors.filter(d => d.status === 'Active').length,
          avgRating: '0.0'
        });
      }
    } catch (err) {
      console.error('Failed to fetch doctor data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    if (newDoctor.password !== newDoctor.confirmPassword) return toast.error('Passwords do not match!');
    
    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/users', {
        name: newDoctor.name,
        email: newDoctor.email,
        password: newDoctor.password,
        role: 'doctor',
        department: newDoctor.dept,
        phone: newDoctor.phone
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
      setShowAddModal(false);
      setNewDoctor({ name: '', dept: 'Cardiology', email: '', password: '', confirmPassword: '', status: 'Active' });
      toast.success('Doctor added successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add doctor');
    }
  };

  const handleUpdateDoctor = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/users/${selectedDoctor._id}`, {
        name: newDoctor.name,
        email: newDoctor.email,
        department: newDoctor.dept,
        status: newDoctor.status,
        phone: newDoctor.phone
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
      setShowEditModal(false);
      toast.success("Doctor updated successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update doctor");
    }
  };

  const handleDelete = async (id) => {
    if(window.confirm('Are you sure you want to remove this doctor?')) {
      try {
        await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/users/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Doctor removed successfully!");
        fetchData();
      } catch (err) {
        toast.error("Failed to delete doctor");
      }
    }
  };

  const handleEditClick = (doc) => {
    setSelectedDoctor(doc);
    setNewDoctor({
      name: doc.name,
      dept: doc.department || 'Cardiology',
      email: doc.email,
      status: doc.status || 'Active',
      phone: doc.phone || ''
    });
    setShowEditModal(true);
  };

  const handleToggleAccess = async (id) => {
    try {
      const res = await axios.patch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/users/${id}/toggle-access`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
      toast.info(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to toggle access");
    }
  };

  const filteredDoctors = doctors.filter(d => {
    if (activeFilter === 'active') return d.status === 'Active';
    return true;
  });

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Doctor Management" breadcrumb="Admin / Doctors" />
        <div className="page-body">
          
          <div className="row g-3 mb-4">
            <div className="col-xl-4 col-md-6">
              <div 
                className={`stat-card ${activeFilter === 'all' ? 'active-tab' : ''}`} 
                style={{'--c':'#1a73e8','--ib':'#e8f0fe', cursor: 'pointer', border: activeFilter === 'all' ? '2px solid #1a73e8' : '2px solid transparent'}}
                onClick={() => setActiveFilter('all')}
              >
                <div className="icon-wrap"><i className="bi bi-heart-pulse-fill"></i></div>
                <div className="value">{loading ? '...' : <CountUp end={stats.totalDoctors} duration={2} />}</div><div className="label">Total Doctors</div>
              </div>
            </div>
            <div className="col-xl-4 col-md-6">
              <div 
                className={`stat-card ${activeFilter === 'active' ? 'active-tab' : ''}`} 
                style={{'--c':'#06d6a0','--ib':'#d1fae5', cursor: 'pointer', border: activeFilter === 'active' ? '2px solid #06d6a0' : '2px solid transparent'}}
                onClick={() => setActiveFilter('active')}
              >
                <div className="icon-wrap"><i className="bi bi-person-check-fill"></i></div>
                <div className="value">{loading ? '...' : <CountUp end={stats.activeDoctors} duration={2} />}</div><div className="label">Active Doctors</div>
              </div>
            </div>
            <div className="col-xl-4 col-md-6">
              <div className="stat-card" style={{'--c':'#f39c12','--ib':'#fff7ed'}}>
                <div className="icon-wrap"><i className="bi bi-star-fill"></i></div>
                <div className="value">{loading ? '...' : <CountUp end={parseFloat(stats.avgRating)} decimals={1} duration={2} />}</div><div className="label">Average Rating</div>
              </div>
            </div>
          </div>

          <div className="card-panel">
            <div className="d-flex align-items-center justify-content-between p-3 pb-0 mb-3 border-bottom pb-3">
              <h5 className="font-heading m-0" style={{fontWeight: 700}}>Hospital Doctors List</h5>
              <button className="btn-primary-custom" onClick={() => {
                setNewDoctor({ name: '', dept: 'Cardiology', email: '', password: '', confirmPassword: '', status: 'Active' });
                setShowAddModal(true);
              }}><i className="bi bi-plus-circle-fill"></i> Add New Doctor</button>
            </div>
            
            <div className="p-3 pt-0" style={{overflowX: 'auto'}}>
              <table className="table-custom">
                <thead>
                  <tr><th>#</th><th>Name</th><th>Department</th><th>Email</th><th>Phone</th><th>Status</th><th>Access</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {loading ? <tr><td colSpan="8" className="text-center py-4">Loading...</td></tr> :
                   filteredDoctors.map((d, index) => (
                    <tr key={d._id}>
                      <td>{index + 1}</td>
                      <td>
                        <div className="d-flex align-items-center">
                          <div className="doc-avatar me-2" style={{width: '36px', height: '36px'}}>{d.name.substring(0,2).toUpperCase()}</div>
                          <div style={{fontWeight: 600}}>Dr. {d.name}</div>
                        </div>
                      </td>
                      <td><span className="pill-tag pill-blue">{d.department || 'General'}</span></td>
                      <td>{d.email}</td>
                      <td>{d.phone || '—'}</td>
                      <td>
                        <span className={`badge-status ${d.status === 'Active' ? 'badge-confirmed' : d.status === 'On Leave' ? 'badge-pending' : 'badge-cancelled'}`}>
                          {d.status || 'Active'}
                        </span>
                      </td>
                      <td>
                        <span className={`pill-tag ${d.accessBlocked ? 'pill-orange' : 'pill-green'}`} style={{fontSize: '0.75rem', padding: '2px 8px'}}>
                          {d.accessBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex gap-1">
                          <button className="btn-sm-icon view-btn" title="View Profile" onClick={() => { setSelectedDoctor(d); setShowViewModal(true); }}><i className="bi bi-eye-fill"></i></button>
                          <button className={`btn-sm-icon ${d.accessBlocked ? 'edit' : 'del'}`} title={d.accessBlocked ? "Unlock Access" : "Lock Access"} onClick={() => handleToggleAccess(d._id)}>
                            <i className={`bi bi-${d.accessBlocked ? 'unlock-fill' : 'lock-fill'}`}></i>
                          </button>
                          <button className="btn-sm-icon edit" title="Edit" onClick={() => handleEditClick(d)}><i className="bi bi-pencil-fill"></i></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light pb-2 pt-4 px-4">
                <h5 className="modal-title font-heading" style={{ fontWeight: 700 }}>Add New Doctor</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
              </div>
              <form onSubmit={handleAddDoctor} autoComplete="off">
                <div className="modal-body px-4 pb-4 pt-3 row g-3">
                  <div className="col-md-12"><label className="form-label-custom">Full Name</label><input type="text" className="form-control-custom w-100" required value={newDoctor.name} onChange={e=>setNewDoctor({...newDoctor, name: e.target.value})} placeholder="e.g. Ramesh Kumar" autoComplete="off" /></div>
                  <div className="col-md-12"><label className="form-label-custom">Email</label><input type="email" className="form-control-custom w-100" required value={newDoctor.email} onChange={e=>setNewDoctor({...newDoctor, email: e.target.value})} autoComplete="off" /></div>
                  <div className="col-md-12">
                    <label className="form-label-custom">Phone Number</label>
                    <input 
                      type="text" 
                      className="form-control-custom w-100" 
                      value={newDoctor.phone} 
                      maxLength="10"
                      onChange={e=>{
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setNewDoctor({...newDoctor, phone: val});
                      }} 
                      placeholder="Enter 10-digit number" 
                      autoComplete="off" 
                    />
                  </div>
                  <div className="col-md-6"><label className="form-label-custom">Password</label><input type="password" className="form-control-custom w-100" required value={newDoctor.password} onChange={e=>setNewDoctor({...newDoctor, password: e.target.value})} autoComplete="new-password" /></div>
                  <div className="col-md-6"><label className="form-label-custom">Confirm Password</label><input type="password" className="form-control-custom w-100" required value={newDoctor.confirmPassword} onChange={e=>setNewDoctor({...newDoctor, confirmPassword: e.target.value})} autoComplete="new-password" /></div>
                  <div className="col-md-12"><label className="form-label-custom">Department</label>
                    <select className="form-control-custom w-100" value={newDoctor.dept} onChange={e=>setNewDoctor({...newDoctor, dept: e.target.value})}>
                      <option>Cardiology</option><option>Neurology</option><option>Orthopedics</option><option>Pediatrics</option><option>Dermatology</option>
                    </select>
                  </div>
                  <div className="col-md-12 d-flex gap-2 mt-4">
                    <button type="button" className="btn-outline-custom flex-grow-1" style={{justifyContent: 'center'}} onClick={() => setShowAddModal(false)}>Cancel</button>
                    <button type="submit" className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}}>Add Doctor</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light pb-2 pt-4 px-4">
                <h5 className="modal-title font-heading" style={{ fontWeight: 700 }}>Edit Doctor Details</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleUpdateDoctor}>
                <div className="modal-body px-4 pb-4 pt-3 row g-3">
                  <div className="col-md-12"><label className="form-label-custom">Full Name</label><input type="text" className="form-control-custom w-100" required value={newDoctor.name} onChange={e=>setNewDoctor({...newDoctor, name: e.target.value})} /></div>
                  <div className="col-md-12"><label className="form-label-custom">Email</label><input type="email" className="form-control-custom w-100" required value={newDoctor.email} onChange={e=>setNewDoctor({...newDoctor, email: e.target.value})} /></div>
                  <div className="col-md-12">
                    <label className="form-label-custom">Phone Number</label>
                    <input 
                      type="text" 
                      className="form-control-custom w-100" 
                      value={newDoctor.phone} 
                      maxLength="10"
                      onChange={e=>{
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setNewDoctor({...newDoctor, phone: val});
                      }} 
                      placeholder="Enter 10-digit number"
                    />
                  </div>
                  <div className="col-md-6"><label className="form-label-custom">Department</label>
                    <select className="form-control-custom w-100" value={newDoctor.dept} onChange={e=>setNewDoctor({...newDoctor, dept: e.target.value})}>
                      <option>Cardiology</option><option>Neurology</option><option>Orthopedics</option><option>Pediatrics</option><option>Dermatology</option>
                    </select>
                  </div>
                  <div className="col-md-6"><label className="form-label-custom">Status</label>
                    <select className="form-control-custom w-100" value={newDoctor.status} onChange={e=>setNewDoctor({...newDoctor, status: e.target.value})}>
                      <option>Active</option><option>On Leave</option><option>Inactive</option>
                    </select>
                  </div>
                  <div className="col-md-12 d-flex gap-2 mt-4">
                    <button type="button" className="btn-outline-custom flex-grow-1" style={{justifyContent: 'center'}} onClick={() => setShowEditModal(false)}>Cancel</button>
                    <button type="submit" className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}}>Update Details</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Profile Modal */}
      {showViewModal && selectedDoctor && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light pb-2 pt-4 px-4">
                <h5 className="modal-title font-heading" style={{ fontWeight: 700 }}>Doctor Profile</h5>
                <button type="button" className="btn-close" onClick={() => setShowViewModal(false)}></button>
              </div>
              <div className="modal-body px-4 pb-5 pt-4 text-center">
                <div className="doc-avatar mx-auto mb-3" style={{width: '80px', height: '80px', fontSize: '1.8rem'}}>{selectedDoctor.name.substring(0,2).toUpperCase()}</div>
                <h4 className="font-heading mb-1" style={{fontWeight: 700}}>Dr. {selectedDoctor.name}</h4>
                <div className="mb-3"><span className="pill-tag pill-blue">{selectedDoctor.department || 'General'}</span></div>
                
                 <div className="row g-3 text-start mt-4 bg-light p-3 rounded-4">
                    <div className="col-6"><small className="text-muted">Email</small><div style={{fontWeight: 600, fontSize: '0.9rem'}}>{selectedDoctor.email}</div></div>
                    <div className="col-6"><small className="text-muted">Phone</small><div style={{fontWeight: 600, fontSize: '0.9rem'}}>{selectedDoctor.phone || '—'}</div></div>
                    <div className="col-6"><small className="text-muted">Joined</small><div style={{fontWeight: 600, fontSize: '0.9rem'}}>{new Date(selectedDoctor.createdAt).toDateString()}</div></div>
                    <div className="col-6"><small className="text-muted">Status</small><div><span className="badge-status badge-confirmed">{selectedDoctor.status || 'Active'}</span></div></div>
                 </div>
                <button className="btn-primary-custom w-100 mt-4" style={{justifyContent: 'center'}} onClick={() => setShowViewModal(false)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminDoctors;
