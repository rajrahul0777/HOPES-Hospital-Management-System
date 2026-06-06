import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import Header from '../../components/Header';
import { AuthContext } from '../../context/AuthContext';

// Icon map per department name
const DEPT_ICONS = {
  Cardiology:      { icon: 'bi-heart-pulse-fill', color: '#e74c3c' },
  Neurology:       { icon: 'bi-lightning-charge-fill', color: '#f39c12' },
  Orthopedics:     { icon: 'bi-person-walking', color: '#1a73e8' },
  Pediatrics:      { icon: 'bi-emoji-smile-fill', color: '#06d6a0' },
  Dermatology:     { icon: 'bi-person-badge-fill', color: '#9b59b6' },
  'General Medicine': { icon: 'bi-clipboard2-pulse-fill', color: '#3498db' },
};
const DEFAULT_ICON = { icon: 'bi-building-fill', color: '#1a73e8' };

const AdminDepartments = () => {
  const { token } = useContext(AuthContext);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal]   = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDept, setSelectedDept]  = useState(null);
  const [newDept, setNewDept] = useState({ name: '', head: '', color: '#1a73e8', status: 'Active' });

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/departments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDepartments(res.data);
    } catch (err) {
      console.error('Failed to fetch departments', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchDepartments();
  }, [token]);

  const handleAddDept = (e) => {
    e.preventDefault();
    if (!newDept.name || !newDept.head) return toast.warn('Fill required fields');
    const newEntry = {
      id: `DEP-${String(departments.length + 1).padStart(2, '0')}`,
      name: newDept.name,
      head: newDept.head.startsWith('Dr.') ? newDept.head : `Dr. ${newDept.head}`,
      doctorsCount: 0,
      patientsCount: 0,
      status: newDept.status,
      color: newDept.color
    };
    setDepartments([...departments, newEntry]);
    setShowAddModal(false);
    setNewDept({ name: '', head: '', color: '#1a73e8', status: 'Active' });
    toast.success('Department added successfully!');
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to remove this department?')) {
      setDepartments(departments.filter(d => d.id !== id));
    }
  };

  const handleEditClick = (dept) => {
    setSelectedDept(dept);
    setNewDept({ name: dept.name, head: dept.head.replace('Dr. ', ''), color: dept.color || '#1a73e8', status: dept.status });
    setShowEditModal(true);
  };

  const handleUpdateDept = (e) => {
    e.preventDefault();
    setDepartments(departments.map(d => d.id === selectedDept.id ? {
      ...d,
      name: newDept.name,
      head: newDept.head.startsWith('Dr.') ? newDept.head : `Dr. ${newDept.head}`,
      color: newDept.color,
      status: newDept.status
    } : d));
    setShowEditModal(false);
    setNewDept({ name: '', head: '', color: '#1a73e8', status: 'Active' });
    toast.success('Department updated successfully!');
  };

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Departments" breadcrumb="Admin / Departments" />
        <div className="page-body">
          <div className="card-panel">
            <div className="d-flex align-items-center justify-content-between p-3 pb-0 mb-3 border-bottom pb-3">
              <h5 className="font-heading m-0" style={{fontWeight: 700}}>Hospital Departments</h5>
              <button className="btn-primary-custom" onClick={() => { setNewDept({ name: '', head: '', color: '#1a73e8', status: 'Active' }); setShowAddModal(true); }}>
                <i className="bi bi-plus-circle-fill"></i> Add Department
              </button>
            </div>

            <div className="p-3 pt-0" style={{overflowX: 'auto'}}>
              <table className="table-custom">
                <thead>
                  <tr><th>ID</th><th>Department</th><th>Head of Dept.</th><th>Doctors</th><th>Patients</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="7" className="text-center py-4">Loading departments...</td></tr>
                  ) : departments.map((d, i) => {
                    const meta = DEPT_ICONS[d.name] || DEFAULT_ICON;
                    const color = d.color || meta.color;
                    return (
                      <tr key={i}>
                        <td style={{fontWeight: 600, color: 'var(--primary)'}}>{d.id}</td>
                        <td>
                          <div className="d-flex align-items-center">
                            <div className="doc-avatar me-2" style={{width: '36px', height: '36px', background: `${color}20`, color}}>
                              <i className={`bi ${meta.icon}`}></i>
                            </div>
                            <div style={{fontWeight: 600}}>{d.name}</div>
                          </div>
                        </td>
                        <td><div style={{fontWeight: 600}}>{d.head}</div></td>
                        <td style={{fontWeight: 600}}>{d.doctorsCount}</td>
                        <td style={{fontWeight: 600}}>{d.patientsCount}</td>
                        <td><span className={`badge-status ${d.status === 'Active' ? 'badge-confirmed' : 'badge-cancelled'}`}>{d.status}</span></td>
                        <td>
                          <div className="d-flex gap-1">
                            <button className="btn-sm-icon edit" title="Edit" onClick={() => handleEditClick(d)}><i className="bi bi-pencil-fill"></i></button>
                            <button className="btn-sm-icon del" title="Delete" onClick={() => handleDelete(d.id)}><i className="bi bi-trash-fill"></i></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!loading && departments.length === 0 && <tr><td colSpan="7" className="text-center py-4 text-muted">No departments found</td></tr>}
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
                <h5 className="modal-title font-heading" style={{ fontWeight: 700 }}>Add New Department</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
              </div>
              <form onSubmit={handleAddDept}>
                <div className="modal-body px-4 pb-4 pt-3 row g-3">
                  <div className="col-md-12"><label className="form-label-custom">Department Name</label><input type="text" className="form-control-custom w-100" required value={newDept.name} onChange={e=>setNewDept({...newDept, name: e.target.value})} placeholder="e.g. Oncology" /></div>
                  <div className="col-md-12"><label className="form-label-custom">Head of Department (HOD)</label><input type="text" className="form-control-custom w-100" required value={newDept.head} onChange={e=>setNewDept({...newDept, head: e.target.value})} placeholder="e.g. Dr. Rajesh Kumar" /></div>
                  <div className="col-md-6"><label className="form-label-custom">Color Theme</label>
                    <input type="color" className="form-control form-control-color w-100" style={{height: '42px', padding: '5px'}} value={newDept.color} onChange={e=>setNewDept({...newDept, color: e.target.value})} />
                  </div>
                  <div className="col-md-6"><label className="form-label-custom">Status</label>
                    <select className="form-control-custom w-100" value={newDept.status} onChange={e=>setNewDept({...newDept, status: e.target.value})}>
                      <option>Active</option><option>Inactive</option>
                    </select>
                  </div>
                  <div className="col-md-12 d-flex gap-2 mt-4">
                    <button type="button" className="btn-outline-custom flex-grow-1" style={{justifyContent: 'center'}} onClick={() => setShowAddModal(false)}>Cancel</button>
                    <button type="submit" className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}}>Add Department</button>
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
                <h5 className="modal-title font-heading" style={{ fontWeight: 700 }}>Edit Department</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleUpdateDept}>
                <div className="modal-body px-4 pb-4 pt-3 row g-3">
                  <div className="col-md-12"><label className="form-label-custom">Department Name</label><input type="text" className="form-control-custom w-100" required value={newDept.name} onChange={e=>setNewDept({...newDept, name: e.target.value})} /></div>
                  <div className="col-md-12"><label className="form-label-custom">Head of Department (HOD)</label><input type="text" className="form-control-custom w-100" required value={newDept.head} onChange={e=>setNewDept({...newDept, head: e.target.value})} /></div>
                  <div className="col-md-6"><label className="form-label-custom">Color Theme</label>
                    <input type="color" className="form-control form-control-color w-100" style={{height: '42px', padding: '5px'}} value={newDept.color} onChange={e=>setNewDept({...newDept, color: e.target.value})} />
                  </div>
                  <div className="col-md-6"><label className="form-label-custom">Status</label>
                    <select className="form-control-custom w-100" value={newDept.status} onChange={e=>setNewDept({...newDept, status: e.target.value})}>
                      <option>Active</option><option>Inactive</option>
                    </select>
                  </div>
                  <div className="col-md-12 d-flex gap-2 mt-4">
                    <button type="button" className="btn-outline-custom flex-grow-1" style={{justifyContent: 'center'}} onClick={() => setShowEditModal(false)}>Cancel</button>
                    <button type="submit" className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}}>Update Department</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminDepartments;
