import React, { useState, useEffect, useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import CountUpModule from 'react-countup';
const CountUp = CountUpModule.default || CountUpModule;
import Header from '../../components/Header';
import { AuthContext } from '../../context/AuthContext';

const AdminUsers = () => {
  const { token } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Get role from URL query param if present
  const queryParams = new URLSearchParams(location.search);
  const initialRole = queryParams.get('role');
  const [activeTab, setActiveTab] = useState(initialRole || 'all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const [newUser, setNewUser] = useState({ name: '', role: 'admin', email: '', phone: '', dept: '', password: '', confirmPassword: '', status: 'Active' });
  const [editUserData, setEditUserData] = useState({ name: '', role: 'admin', email: '', phone: '', dept: '', status: 'Active' });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Always fetch all users so the stats and tabs work correctly
      const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data);
    } catch (err) {
      console.error('Failed to fetch users', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchUsers();
  }, [token]);

  // Sync tab with URL if it changes
  useEffect(() => {
    if (initialRole) setActiveTab(initialRole);
  }, [initialRole]);

  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!newUser.name || !newUser.email || !newUser.password) return toast.warn("Fill required fields");
    if (newUser.password !== newUser.confirmPassword) return toast.error('Passwords do not match!');
    
    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/users', {
        name: newUser.name,
        email: newUser.email,
        password: newUser.password,
        role: newUser.role,
        phone: newUser.phone,
        department: newUser.role === 'doctor' ? newUser.dept : undefined
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchUsers();
      setShowAddModal(false);
      setNewUser({ name: '', role: 'admin', email: '', phone: '', dept: '', password: '', confirmPassword: '', status: 'Active' });
      toast.success("User added successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add user");
    }
  };

  const handleEditClick = (user) => {
    setSelectedUser(user);
    setEditUserData({
      name: user.name,
      role: user.role,
      email: user.email,
      phone: user.phone || '',
      dept: user.department || '',
      status: 'Active'
    });
    setShowEditModal(true);
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/users/${selectedUser._id}`, {
        name: editUserData.name,
        email: editUserData.email,
        role: editUserData.role,
        phone: editUserData.phone,
        department: editUserData.role === 'doctor' ? editUserData.dept : ''
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchUsers();
      setShowEditModal(false);
      toast.success("User updated successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update user");
    }
  };

  const handleDelete = async (id) => {
    if(window.confirm('Are you sure you want to delete this user?')) {
      try {
        await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/users/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("User deleted successfully!");
        fetchUsers();
      } catch (err) {
        toast.error("Failed to delete user");
      }
    }
  };

  const [searchTerm, setSearchTerm] = useState('');

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          u.role.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = activeTab === 'all' || u.role === activeTab;
    return matchesSearch && matchesTab;
  });

  const statsCount = {
    total: users.length,
    admins: users.filter(u => u.role === 'admin').length,
    doctors: users.filter(u => u.role === 'doctor').length,
    patients: users.filter(u => u.role === 'patient').length
  };

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Identity & Access" breadcrumb="Admin / User Management" />
        
        <div className="page-body">
          {/* Stats Summary Row */}
          <div className="row g-3 mb-4">
            {[
              { label: 'All Users', role: 'all', count: statsCount.total, icon: 'bi-people', col: 'var(--primary)' },
              { label: 'Administrators', role: 'admin', count: statsCount.admins, icon: 'bi-shield-check', col: '#9b59b6' },
              { label: 'Medical Staff', role: 'doctor', count: statsCount.doctors, icon: 'bi-person-badge', col: '#1a73e8' },
              { label: 'Registered Patients', role: 'patient', count: statsCount.patients, icon: 'bi-person-heart', col: '#06d6a0' },
            ].map((s, idx) => (
              <div 
                key={idx} 
                className="col-lg-3 col-sm-6" 
                onClick={() => setActiveTab(s.role)}
                style={{ cursor: 'pointer' }}
              >
                <div 
                  className="card-panel p-3 d-flex align-items-center gap-3"
                  style={{
                    border: activeTab === s.role ? `2px solid ${s.col}` : '2px solid transparent',
                    transition: 'all 0.2s',
                    transform: activeTab === s.role ? 'translateY(-2px)' : 'none',
                    boxShadow: activeTab === s.role ? `0 4px 12px ${s.col}20` : ''
                  }}
                >
                  <div className="doc-avatar" style={{width: 48, height: 48, background: `${s.col}15`, color: s.col, borderRadius: 12}}>
                    <i className={`bi ${s.icon}`}></i>
                  </div>
                  <div>
                    <div className="text-sub" style={{fontSize: '.75rem', fontWeight: 600}}>{s.label}</div>
                    <div className="h4 m-0" style={{fontWeight: 800}}>
                      {loading ? '...' : <CountUp end={s.count} duration={2} />}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card-panel">
            {/* Toolbar */}
            <div className="p-4 border-bottom d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div>
                <h5 className="font-heading mb-1" style={{fontWeight: 700}}>
                  User Directory
                </h5>
                <div className="text-sub" style={{fontSize: '.82rem'}}>Manage system access, roles, and profile information</div>
              </div>
              
              <div className="d-flex gap-2 flex-wrap flex-md-nowrap align-items-center">
                <div className="position-relative">
                  <i className="bi bi-search position-absolute text-sub" style={{left: 12, top: '50%', transform: 'translateY(-50%)'}}></i>
                  <input 
                    type="text" 
                    className="form-control-custom" 
                    style={{paddingLeft: 35, width: '240px'}} 
                    placeholder="Search name, email..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                  />
                </div>
                <button className="btn-primary-custom" onClick={() => setShowAddModal(true)}>
                  <i className="bi bi-person-plus-fill"></i> Add Staff
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="border-bottom px-4 pt-3 d-flex gap-4" style={{ overflowX: 'auto', whiteSpace: 'nowrap' }}>
              {['all', 'admin', 'doctor', 'patient'].map(role => (
                <div 
                  key={role}
                  onClick={() => setActiveTab(role)}
                  style={{
                    paddingBottom: 12,
                    cursor: 'pointer',
                    fontWeight: activeTab === role ? 700 : 500,
                    color: activeTab === role ? 'var(--primary)' : 'var(--text-mid)',
                    borderBottom: activeTab === role ? '3px solid var(--primary)' : '3px solid transparent',
                    textTransform: 'capitalize',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  {role === 'all' ? 'All Users' : role === 'admin' ? 'Administrators' : role === 'doctor' ? 'Doctors' : 'Patients'}
                  <span className="badge rounded-pill" style={{ 
                    background: activeTab === role ? 'rgba(26,115,232,0.1)' : '#f1f5f9', 
                    color: activeTab === role ? 'var(--primary)' : '#64748b',
                    fontSize: '0.7rem'
                  }}>
                    {role === 'all' ? statsCount.total : role === 'admin' ? statsCount.admins : role === 'doctor' ? statsCount.doctors : statsCount.patients}
                  </span>
                </div>
              ))}
            </div>
            
            <div className="p-0" style={{overflowX: 'auto'}}>
              <table className="table-custom mb-0">
                <thead style={{background: 'var(--bg-app)'}}>
                  <tr>
                    <th className="ps-4">User Details</th>
                    <th>Role & Dept</th>
                    <th>Contact Info</th>
                    <th>Status</th>
                    <th className="pe-4 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="5" className="text-center py-5"><div className="spinner-border text-primary spinner-border-sm"></div></td></tr>
                  ) : filteredUsers.map((u) => (
                    <tr key={u._id} onMouseOver={e => e.currentTarget.style.background = 'rgba(26,115,232,0.02)'} onMouseOut={e => e.currentTarget.style.background = 'transparent'}>
                      <td className="ps-4">
                        <div className="d-flex align-items-center gap-3">
                          <div className="doc-avatar" style={{
                            width: 42, height: 42, borderRadius: 12, fontSize: '1rem',
                            background: u.role === 'admin' ? '#f3e5f5' : u.role === 'doctor' ? '#e8f0fe' : '#d1fae5',
                            color: u.role === 'admin' ? '#9b59b6' : u.role === 'doctor' ? '#1a73e8' : '#06d6a0'
                          }}>
                            {u.name.substring(0,1).toUpperCase()}
                          </div>
                          <div>
                            <div className="fw-700" style={{color: 'var(--text-dark)'}}>{u.role === 'doctor' ? `Dr. ${u.name}` : u.name}</div>
                            <div className="text-sub" style={{fontSize: '.75rem'}}>ID: #{u._id.substring(u._id.length - 6).toUpperCase()}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className={`pill-tag mb-1 ${u.role === 'doctor' ? 'pill-blue' : u.role === 'admin' ? 'pill-orange' : 'pill-green'}`} style={{textTransform: 'capitalize'}}>
                          {u.role}
                        </div>
                        <div className="text-sub" style={{fontSize: '.78rem'}}>{u.department || 'General'}</div>
                      </td>
                      <td>
                        <div style={{fontSize: '.88rem', fontWeight: 500}}>{u.email}</div>
                        <div className="text-sub" style={{fontSize: '.78rem'}}>{u.phone || 'No phone added'}</div>
                      </td>
                      <td>
                        <span className="badge-status badge-confirmed" style={{fontSize: '.7rem', padding: '4px 10px'}}>
                          <i className="bi bi-circle-fill me-1" style={{fontSize: '.4rem'}}></i> Active
                        </span>
                      </td>
                      <td className="pe-4 text-end">
                        <div className="d-flex gap-2 justify-content-end">
                          <button className="btn-sm-icon edit" title="Edit Profile" onClick={() => handleEditClick(u)}><i className="bi bi-pencil-square"></i></button>
                          <button className="btn-sm-icon del" title="Revoke Access" onClick={() => handleDelete(u._id)}><i className="bi bi-trash3"></i></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && filteredUsers.length === 0 && (
                    <tr><td colSpan="5" className="text-center py-5 text-muted">No users matching your search</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="p-3 border-top text-center text-sub" style={{fontSize: '.8rem'}}>
              Showing {filteredUsers.length} total system users
            </div>
          </div>
        </div>
      </div>

      {/* Modern Add Modal */}
      {showAddModal && (
        <div className="modal-custom-overlay">
          <div className="modal-custom-content fade-up" style={{maxWidth: 500}}>
            <div className="modal-custom-header">
              <h5 className="m-0 fw-800">New Staff Onboarding</h5>
              <button className="btn-close-custom" onClick={() => setShowAddModal(false)}><i className="bi bi-x-lg"></i></button>
            </div>
            <form onSubmit={handleAddUser} className="p-4">
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label-custom">Full Name</label>
                  <input type="text" className="form-control-custom w-100" required value={newUser.name} onChange={e=>setNewUser({...newUser, name: e.target.value})} placeholder="e.g. Rahul Sharma" />
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Email Address</label>
                  <input type="email" className="form-control-custom w-100" required value={newUser.email} onChange={e=>setNewUser({...newUser, email: e.target.value})} placeholder="email@hopes.com" />
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Phone Number</label>
                  <input 
                    type="text" 
                    className="form-control-custom w-100" 
                    value={newUser.phone} 
                    maxLength="10"
                    onChange={e=>{
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setNewUser({...newUser, phone: val});
                    }} 
                    placeholder="Enter 10-digit number" 
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Set Password</label>
                  <input type="password" className="form-control-custom w-100" required value={newUser.password} onChange={e=>setNewUser({...newUser, password: e.target.value})} />
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Confirm Password</label>
                  <input type="password" className="form-control-custom w-100" required value={newUser.confirmPassword} onChange={e=>setNewUser({...newUser, confirmPassword: e.target.value})} />
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Assign Role</label>
                  <select className="form-control-custom w-100" value={newUser.role} onChange={e=>setNewUser({...newUser, role: e.target.value})}>
                    <option value="admin">Administrator</option>
                    <option value="doctor">Medical Doctor</option>
                  </select>
                </div>
                {newUser.role === 'doctor' && (
                  <div className="col-md-6">
                    <label className="form-label-custom">Department</label>
                    <select className="form-control-custom w-100" value={newUser.dept} onChange={e=>setNewUser({...newUser, dept: e.target.value})}>
                      <option value="">Select Dept</option>
                      {['Cardiology','Neurology','Orthopedics','Pediatrics','Dermatology'].map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="mt-4 d-flex gap-2">
                <button type="button" className="btn-outline-custom flex-grow-1" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}}>Register Staff Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modern Edit Modal */}
      {showEditModal && (
        <div className="modal-custom-overlay">
          <div className="modal-custom-content fade-up" style={{maxWidth: 500}}>
            <div className="modal-custom-header">
              <h5 className="m-0 fw-800">Edit User Profile</h5>
              <button className="btn-close-custom" onClick={() => setShowEditModal(false)}><i className="bi bi-x-lg"></i></button>
            </div>
            <form onSubmit={handleUpdateUser} className="p-4">
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label-custom">Full Name</label>
                  <input type="text" className="form-control-custom w-100" required value={editUserData.name} onChange={e=>setEditUserData({...editUserData, name: e.target.value})} />
                </div>
                <div className="col-md-12">
                  <label className="form-label-custom">Email</label>
                  <input type="email" className="form-control-custom w-100" required value={editUserData.email} onChange={e=>setEditUserData({...editUserData, email: e.target.value})} />
                </div>
                <div className="col-md-12">
                  <label className="form-label-custom">Phone</label>
                  <input 
                    type="text" 
                    className="form-control-custom w-100" 
                    value={editUserData.phone} 
                    maxLength="10"
                    onChange={e=>{
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditUserData({...editUserData, phone: val});
                    }} 
                    placeholder="Enter 10-digit number"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label-custom">Role</label>
                  <select className="form-control-custom w-100" value={editUserData.role} onChange={e=>setEditUserData({...editUserData, role: e.target.value})}>
                    <option value="admin">Admin</option><option value="doctor">Doctor</option><option value="patient">Patient</option>
                  </select>
                </div>
                {editUserData.role === 'doctor' && (
                  <div className="col-md-6">
                    <label className="form-label-custom">Department</label>
                    <select className="form-control-custom w-100" value={editUserData.dept} onChange={e=>setEditUserData({...editUserData, dept: e.target.value})}>
                      <option value="">Select Dept</option>
                      {['Cardiology','Neurology','Orthopedics','Pediatrics','Dermatology'].map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="mt-4 d-flex gap-2">
                <button type="button" className="btn-outline-custom flex-grow-1" onClick={() => setShowEditModal(false)}>Discard</button>
                <button type="submit" className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
