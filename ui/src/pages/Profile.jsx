import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import Header from '../components/Header';

const Profile = () => {
  const { user, token, setUser } = useContext(AuthContext);
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    gender: 'N/A',
    age: '',
    bloodGroup: 'N/A',
    phone: '',
    address: '',
    role: '',
    department: ''
  });
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/users/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProfile(res.data);
      } catch (err) {
        setMessage({ type: 'danger', text: 'Failed to load profile' });
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchProfile();
  }, [token]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    try {
      const res = await axios.put((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/users/profile', profile, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfile(res.data);
      // Update context user if name changed
      setUser({ ...user, name: res.data.name });
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setIsEditing(false);
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      setMessage({ type: 'danger', text: 'Failed to update profile' });
    } finally {
      setSaveLoading(false);
    }
  };

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>;

  const initials = (profile.name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="My Profile" breadcrumb={`${profile.role?.charAt(0).toUpperCase() + profile.role?.slice(1)} / Profile`} />
        
        <div className="page-body">
          <div className="row g-4">
            <div className="col-lg-4">
              <div className="card-panel text-center p-4">
                <div className="doc-avatar mx-auto mb-3" style={{width: '100px', height: '100px', fontSize: '2.5rem', background: 'linear-gradient(135deg, var(--primary), #06d6a0)'}}>
                  {initials}
                </div>
                <h4 className="font-heading" style={{fontWeight: 700}}>{profile.name}</h4>
                <div className="pill-tag pill-blue mb-3">{profile.role?.toUpperCase()}</div>
                <div className="text-muted mb-4">{profile.email}</div>
                
                <div className="d-flex flex-column gap-2 text-start">
                  <div className="p-3 bg-light rounded-3">
                    <div className="text-muted small">Account Status</div>
                    <div className="fw-bold"><i className="bi bi-check-circle-fill text-success me-2"></i>Active</div>
                  </div>
                  {profile.department && (
                    <div className="p-3 bg-light rounded-3">
                      <div className="text-muted small">Department</div>
                      <div className="fw-bold">{profile.department}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-lg-8">
              <div className="card-panel p-4">
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <h5 className="font-heading m-0" style={{fontWeight: 700}}>Personal Information</h5>
                  {!isEditing && (
                    <button className="btn-outline-custom" onClick={() => setIsEditing(true)}>
                      <i className="bi bi-pencil-square me-1"></i> Edit Profile
                    </button>
                  )}
                </div>

                {message.text && (
                  <div className={`alert alert-${message.type} py-2 mb-4`}>{message.text}</div>
                )}

                <form onSubmit={handleUpdate}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label-custom">Full Name</label>
                      <input 
                        type="text" 
                        className="form-control-custom" 
                        value={profile.name} 
                        disabled={!isEditing}
                        onChange={e => setProfile({...profile, name: e.target.value})} 
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label-custom">Email Address</label>
                      <input 
                        type="email" 
                        className="form-control-custom" 
                        value={profile.email} 
                        disabled 
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label-custom">Gender</label>
                      <select 
                        className="form-control-custom" 
                        value={profile.gender} 
                        disabled={!isEditing}
                        onChange={e => setProfile({...profile, gender: e.target.value})}
                      >
                        <option>N/A</option><option>Male</option><option>Female</option><option>Other</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label-custom">Age</label>
                      <input 
                        type="number" 
                        className="form-control-custom" 
                        value={profile.age || ''} 
                        disabled={!isEditing}
                        onChange={e => setProfile({...profile, age: e.target.value})} 
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label-custom">Blood Group</label>
                      <select 
                        className="form-control-custom" 
                        value={profile.bloodGroup} 
                        disabled={!isEditing}
                        onChange={e => setProfile({...profile, bloodGroup: e.target.value})}
                      >
                        <option>N/A</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label-custom">Phone Number</label>
                      <input 
                        type="text" 
                        className="form-control-custom" 
                        value={profile.phone || ''} 
                        disabled={!isEditing}
                        placeholder="Enter 10-digit number"
                        maxLength="10"
                        onChange={e => {
                          const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setProfile({...profile, phone: val});
                        }} 
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label-custom">Address</label>
                      <textarea 
                        className="form-control-custom" 
                        rows="3"
                        value={profile.address || ''} 
                        disabled={!isEditing}
                        placeholder="Residential address..."
                        onChange={e => setProfile({...profile, address: e.target.value})} 
                      />
                    </div>
                  </div>

                  {isEditing && (
                    <div className="d-flex gap-2 mt-4">
                      <button type="button" className="btn-outline-custom flex-grow-1" onClick={() => setIsEditing(false)}>Cancel</button>
                      <button type="submit" className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}} disabled={saveLoading}>
                        {saveLoading ? <span className="spinner-border spinner-border-sm me-2"></span> : <i className="bi bi-check-lg me-2"></i>}
                        Save Changes
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
