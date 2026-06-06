import React, { useState, useEffect, useContext } from 'react';
import Header from '../../components/Header';
import axios from 'axios';
import { toast } from 'react-toastify';
import { AuthContext } from '../../context/AuthContext';

const DoctorPrescriptions = () => {
  const { token } = useContext(AuthContext);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  
  const [prescriptions, setPrescriptions] = useState([]);

  const queryParams = new URLSearchParams(window.location.search);
  const initialTab = queryParams.get('tab') || 'new';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [showEditInfo, setShowEditInfo] = useState(false);
  const [editData, setEditData] = useState({ gender: '', age: '', bloodGroup: '' });
  const [diagnosis, setDiagnosis] = useState('');
  const [symptoms, setSymptoms]   = useState('');
  const [notes, setNotes]         = useState('');
  const [medicines, setMedicines] = useState([]);
  const [currentMed, setCurrentMed] = useState({ name: '', dosage: '', freq: '1-0-1', duration: '', timing: 'After Food' });
  const [tests, setTests] = useState([]);
  const [currentTest, setCurrentTest] = useState({ name: '', instructions: '' });
  const [saving, setSaving] = useState(false);
  const [printingRxId, setPrintingRxId] = useState(null);

  // Fetch departmental patients and prescriptions
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [patientsRes, prescriptionsRes] = await Promise.all([
          axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/doctors/department-patients', { headers: { Authorization: `Bearer ${token}` } }),
          axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/prescriptions', { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setPatients(patientsRes.data);
        setPrescriptions(prescriptionsRes.data);
        if (patientsRes.data.length > 0) setSelectedPatient(patientsRes.data[0]);
      } catch (err) {
        console.error('Failed to load data', err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchData();
  }, [token]);

  const filteredPatients = patients.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()) || (p._id && p._id.toLowerCase().includes(searchQuery.toLowerCase())));

  const handleAddMedicine = () => {
    if (currentMed.name && currentMed.dosage && currentMed.duration) {
      setMedicines([...medicines, currentMed]);
      setCurrentMed({ name: '', dosage: '', freq: '1-0-1', duration: '', timing: 'After Food' });
    } else {
      toast.warn('Please fill all medicine details before adding.');
    }
  };

  const handleRemoveMedicine = (index) => {
    setMedicines(medicines.filter((_, i) => i !== index));
  };

  const handleAddTest = () => {
    if (currentTest.name) {
      setTests([...tests, currentTest]);
      setCurrentTest({ name: '', instructions: '' });
    } else {
      toast.warn('Please enter test name.');
    }
  };

  const handleRemoveTest = (index) => {
    setTests(tests.filter((_, i) => i !== index));
  };

  const handlePrint = (id) => {
    setPrintingRxId(id);
    setTimeout(() => {
      window.print();
      setPrintingRxId(null);
    }, 100);
  };

  const handleSavePrescription = async () => {
    if (!selectedPatient) return toast.error("Select a patient first");
    let finalMedicines = [...medicines];
    if (currentMed.name && currentMed.dosage && currentMed.duration) {
      finalMedicines.push(currentMed);
      setCurrentMed({ name: '', dosage: '', freq: '1-0-1', duration: '', timing: 'After Food' });
    }
    if (!diagnosis || (finalMedicines.length === 0 && tests.length === 0)) {
      toast.warn('Please add a diagnosis and at least one medicine or lab test.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        patient: selectedPatient._id,
        diagnosis,
        symptoms,
        medicines: finalMedicines,
        tests,
        notes,
      };
      const res = await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/prescriptions', payload, { headers: { Authorization: `Bearer ${token}` } });
      setPrescriptions(prev => [res.data, ...prev]);
      toast.success('Prescription saved successfully!');
      setDiagnosis('');
      setSymptoms('');
      setNotes('');
      setMedicines([]);
      setTests([]);
      setActiveTab('history');
    } catch (err) {
      toast.error('Failed to save prescription.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Prescriptions" breadcrumb="Doctor / Prescriptions" />
        <div className="page-body">
          <div className="row g-4">
            
            {/* Left Sidebar: Patient List */}
            <div className="col-lg-4 col-xl-3 no-print">
              <div className="card-panel h-100">
                <div className="p-3 border-bottom">
                  <h6 className="font-heading mb-3" style={{fontWeight: 700}}>Select Patient</h6>
                  <div className="header-search" style={{width: '100%', minWidth: '100%'}}>
                    <i className="bi bi-search"></i>
                    <input type="text" placeholder="Search patient..." style={{width:'100%',paddingLeft:'36px',border:'1.5px solid var(--border)',borderRadius:'8px',paddingTop:'8px',paddingBottom:'8px',fontSize:'.85rem',outline:'none'}} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                  </div>
                </div>
                <div className="p-2" style={{maxHeight: 'calc(100vh - 250px)', overflowY: 'auto'}}>
                  {patients.length > 0 ? filteredPatients.map(p => (
                    <div 
                      key={p._id} 
                      className="d-flex align-items-center p-2 mb-1" 
                      style={{borderRadius: '8px', cursor: 'pointer', background: selectedPatient?._id === p._id ? 'var(--primary-light)' : 'transparent', border: selectedPatient?._id === p._id ? '1px solid var(--primary)' : '1px solid transparent'}}
                      onClick={() => { setSelectedPatient(p); setActiveTab('new'); }}
                    >
                      <div className="doc-avatar me-2" style={{background: p.imgColor || 'var(--primary)', width: '40px', height: '40px', fontSize: '1rem', color: '#fff'}}>{(p.name || 'P').split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
                      <div>
                        <div style={{fontWeight: 600, fontSize: '0.9rem', color: selectedPatient?._id === p._id ? 'var(--primary)' : 'inherit'}}>{p.name}</div>
                        <div className="text-sub" style={{fontSize: '0.75rem'}}>{(p._id || '').slice(-6).toUpperCase()}</div>
                      </div>
                    </div>
                  )) : (
                    !loading && <div className="text-center text-muted p-3" style={{fontSize: '0.85rem'}}>No patients found in your department</div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Area: Prescription details */}
            <div className={`col-lg-8 col-xl-9 ${printingRxId ? 'w-100' : ''}`}>
                {selectedPatient ? (
                  <div className="card-panel h-100 d-flex flex-column" style={{minHeight: '600px'}}>
                    {/* Patient Header */}
                    <div className={`p-3 border-bottom bg-light ${printingRxId ? 'd-none' : ''}`} style={{borderTopLeftRadius: '12px', borderTopRightRadius: '12px'}}>
                      <div className="d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center">
                          <div className="doc-avatar me-3" style={{width: '50px', height: '50px', fontSize: '1.2rem', background: selectedPatient.imgColor || 'var(--primary)', color: '#fff'}}>{(selectedPatient.name || 'P').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}</div>
                          <div>
                            <h5 className="font-heading m-0" style={{fontWeight: 700}}>{selectedPatient.name}</h5>
                            <div className="d-flex gap-3 text-sub" style={{fontSize: '0.8rem'}}>
                              <span><i className="bi bi-person me-1"></i> {selectedPatient.gender || 'N/A'}, {selectedPatient.age || 'N/A'} yrs</span>
                              <span><i className="bi bi-droplet me-1"></i> Blood: {selectedPatient.bloodGroup || 'N/A'}</span>
                              <span><i className="bi bi-calendar-check me-1"></i> Last Visit: {prescriptions.find(r => r.patient?._id === selectedPatient._id) ? new Date(prescriptions.find(r => r.patient?._id === selectedPatient._id).createdAt).toLocaleDateString() : 'Today'}</span>
                            </div>
                          </div>
                        </div>
                          <button 
                            className="btn-sm-icon edit ms-1" 
                            style={{width: '24px', height: '24px', fontSize: '0.7rem'}} 
                            title="Edit Patient Info"
                            onClick={() => {
                              setEditData({ 
                                gender: selectedPatient.gender || 'N/A', 
                                age: selectedPatient.age || '', 
                                bloodGroup: selectedPatient.bloodGroup || 'N/A' 
                              });
                              setShowEditInfo(true);
                            }}
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                      </div>
                    </div>

                  {/* Tabs */}
                  <div className="d-flex border-bottom px-3 pt-2 no-print">
                    <button className="btn-outline-custom border-0 rounded-0" style={{borderBottom: activeTab === 'new' ? '3px solid var(--primary)' : '3px solid transparent', color: activeTab === 'new' ? 'var(--primary)' : 'var(--text-light)', fontWeight: activeTab === 'new' ? 600 : 400, boxShadow: 'none'}} onClick={() => setActiveTab('new')}>New Prescription</button>
                    <button className="btn-outline-custom border-0 rounded-0" style={{borderBottom: activeTab === 'history' ? '3px solid var(--primary)' : '3px solid transparent', color: activeTab === 'history' ? 'var(--primary)' : 'var(--text-light)', fontWeight: activeTab === 'history' ? 600 : 400, boxShadow: 'none'}} onClick={() => setActiveTab('history')}>Prescription History</button>
                  </div>

                  {/* Tab Content */}
                  <div className="p-4">
                    {activeTab === 'new' && !printingRxId && (
                      <div className="animation-fade-in">
                        <div className="row g-3 mb-4">
                          <div className="col-md-6">
                            <label className="form-label" style={{fontWeight: 600, fontSize: '0.85rem'}}>Final Diagnosis <span className="text-danger">*</span></label>
                            <input type="text" className="form-control-custom w-100" placeholder="E.g., Viral Fever, Hypertension..." value={diagnosis} onChange={e => setDiagnosis(e.target.value)} />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label" style={{fontWeight: 600, fontSize: '0.85rem'}}>Chief Complaints / Symptoms</label>
                            <textarea className="form-control-custom w-100" rows="2" placeholder="E.g., High fever, body ache, cough..." value={symptoms} onChange={e => setSymptoms(e.target.value)} style={{minHeight: '42px'}}></textarea>
                          </div>
                        </div>

                        <div className="card bg-light border-0 mb-4" style={{borderRadius: '12px'}}>
                          <div className="card-body p-3">
                            <h6 className="font-heading mb-3" style={{fontWeight: 600, fontSize: '0.9rem'}}>Add Medicines</h6>
                            <div className="row g-2 align-items-end">
                              <div className="col-md-4">
                                <label className="form-label text-muted" style={{fontSize: '0.75rem', marginBottom: '2px'}}>Drug Name</label>
                                <input type="text" className="form-control-custom w-100" placeholder="e.g. Paracetamol" value={currentMed.name} onChange={e => setCurrentMed({...currentMed, name: e.target.value})} />
                              </div>
                              <div className="col-md-2">
                                <label className="form-label text-muted" style={{fontSize: '0.75rem', marginBottom: '2px'}}>Dosage</label>
                                <input type="text" className="form-control-custom w-100" placeholder="e.g. 500mg" value={currentMed.dosage} onChange={e => setCurrentMed({...currentMed, dosage: e.target.value})} />
                              </div>
                              <div className="col-md-3">
                                <label className="form-label text-muted" style={{fontSize: '0.75rem', marginBottom: '2px'}}>Frequency</label>
                                <select className="form-control-custom w-100" value={currentMed.freq} onChange={e => setCurrentMed({...currentMed, freq: e.target.value})}>
                                  <option value="1-0-0">1-0-0 (Morning)</option>
                                  <option value="1-0-1">1-0-1 (Morn, Night)</option>
                                  <option value="1-1-1">1-1-1 (Morn, Aft, Night)</option>
                                  <option value="0-0-1">0-0-1 (Night)</option>
                                  <option value="SOS">SOS (As needed)</option>
                                </select>
                              </div>
                              <div className="col-md-2">
                                <label className="form-label text-muted" style={{fontSize: '0.75rem', marginBottom: '2px'}}>Timing</label>
                                <select className="form-control-custom w-100" value={currentMed.timing} onChange={e => setCurrentMed({...currentMed, timing: e.target.value})}>
                                  <option value="After Food">After Food</option>
                                  <option value="Before Food">Before Food</option>
                                </select>
                              </div>
                              <div className="col-md-2">
                                <label className="form-label text-muted" style={{fontSize: '0.75rem', marginBottom: '2px'}}>Duration</label>
                                <input type="text" className="form-control-custom w-100" placeholder="e.g. 5 days" value={currentMed.duration} onChange={e => setCurrentMed({...currentMed, duration: e.target.value})} />
                              </div>
                              <div className="col-md-1">
                                <button className="btn-primary-custom w-100 p-0 d-flex align-items-center justify-content-center" style={{height: '38px'}} onClick={handleAddMedicine}><i className="bi bi-plus-lg"></i></button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {medicines.length > 0 && (
                          <div className="mb-4">
                            <h6 className="font-heading mb-2" style={{fontWeight: 600, fontSize: '0.9rem'}}>Prescribed Medicines</h6>
                            <div className="table-responsive">
                              <table className="table table-bordered border-light" style={{fontSize: '0.85rem'}}>
                                <thead className="bg-light">
                                  <tr><th>Drug Name</th><th>Dosage</th><th>Frequency</th><th>Timing</th><th>Duration</th><th className="text-center">Action</th></tr>
                                </thead>
                                <tbody>
                                  {medicines.map((m, i) => (
                                    <tr key={i}>
                                      <td style={{fontWeight: 600}}>{m.name}</td>
                                      <td>{m.dosage}</td>
                                      <td><span className="badge bg-light text-dark border">{m.freq}</span></td>
                                      <td><span className={`pill-tag ${m.timing === 'Before Food' ? 'pill-orange' : 'pill-green'}`} style={{fontSize: '0.7rem', padding: '2px 8px'}}>{m.timing}</span></td>
                                      <td>{m.duration}</td>
                                      <td className="text-center"><button className="btn-sm-icon del mx-auto" onClick={() => handleRemoveMedicine(i)}><i className="bi bi-trash"></i></button></td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Tests Section */}
                        <div className="card bg-light border-0 mb-4" style={{borderRadius: '12px'}}>
                          <div className="card-body p-3">
                            <h6 className="font-heading mb-3" style={{fontWeight: 600, fontSize: '0.9rem'}}>Recommended Tests</h6>
                            <div className="row g-2 align-items-end">
                              <div className="col-md-5">
                                <label className="form-label text-muted" style={{fontSize: '0.75rem', marginBottom: '2px'}}>Test Name</label>
                                <input type="text" className="form-control-custom w-100" placeholder="e.g. Blood Test, X-Ray" value={currentTest.name} onChange={e => setCurrentTest({...currentTest, name: e.target.value})} />
                              </div>
                              <div className="col-md-6">
                                <label className="form-label text-muted" style={{fontSize: '0.75rem', marginBottom: '2px'}}>Instructions (optional)</label>
                                <input type="text" className="form-control-custom w-100" placeholder="e.g. Empty stomach" value={currentTest.instructions} onChange={e => setCurrentTest({...currentTest, instructions: e.target.value})} />
                              </div>
                              <div className="col-md-1">
                                <button className="btn-primary-custom w-100 p-0 d-flex align-items-center justify-content-center" style={{height: '38px'}} onClick={handleAddTest}><i className="bi bi-plus-lg"></i></button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {tests.length > 0 && (
                          <div className="mb-4">
                            <h6 className="font-heading mb-2" style={{fontWeight: 600, fontSize: '0.9rem'}}>Selected Tests</h6>
                            <div className="table-responsive">
                              <table className="table table-bordered border-light" style={{fontSize: '0.85rem'}}>
                                <thead className="bg-light">
                                  <tr><th>Test Name</th><th>Instructions</th><th className="text-center">Action</th></tr>
                                </thead>
                                <tbody>
                                  {tests.map((t, i) => (
                                    <tr key={i}>
                                      <td style={{fontWeight: 600}}>{t.name}</td>
                                      <td>{t.instructions || '—'}</td>
                                      <td className="text-center"><button className="btn-sm-icon del mx-auto" onClick={() => handleRemoveTest(i)}><i className="bi bi-trash"></i></button></td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        <div className="mb-4">
                          <label className="form-label" style={{fontWeight: 600, fontSize: '0.85rem'}}>Doctor's Notes</label>
                          <textarea className="form-control-custom w-100" rows="3" placeholder="Dietary restrictions, rest, next follow up..." value={notes} onChange={e => setNotes(e.target.value)}></textarea>
                        </div>

                        <div className="d-flex justify-content-end gap-2 pt-2 border-top no-print">
                          <button className="btn-outline-custom" onClick={() => { setDiagnosis(''); setSymptoms(''); setMedicines([]); setNotes(''); }}>Clear Form</button>
                          <button className="btn-primary-custom px-4" onClick={handleSavePrescription} disabled={saving}>
                            <i className="bi bi-floppy"></i> {saving ? 'Saving…' : 'Save & Submit'}
                          </button>
                        </div>
                      </div>
                    )}

                    {activeTab === 'history' && (
                      <div className="animation-fade-in">
                        {prescriptions.filter(rx => rx.patient?._id === selectedPatient?._id).length === 0 ? (
                          <div className="text-center text-muted p-5">
                            <div style={{fontSize: '3rem', color: 'var(--border)'}}><i className="bi bi-folder-x"></i></div>
                            <div className="mt-2">No prescription history found for this patient in your records.</div>
                          </div>
                        ) : (
                          prescriptions.filter(rx => rx.patient?._id === selectedPatient?._id).map(rx => (
                            <div key={rx._id || rx.id} className={`card border mb-3 shadow-sm ${printingRxId && printingRxId !== rx._id ? 'd-none' : ''}`} style={{borderRadius: '12px', borderColor: 'var(--border)'}}>
                              <div className="card-header bg-light border-bottom d-flex justify-content-between align-items-center p-3" style={{borderTopLeftRadius: '12px', borderTopRightRadius: '12px'}}>
                                <div>
                                  <span className="badge bg-white text-dark border me-2" style={{fontWeight: 700}}>{rx.id || 'RX-LIVE'}</span>
                                  <span style={{fontWeight: 600, fontSize: '0.9rem', color: 'var(--primary)'}}><i className="bi bi-calendar-event me-1"></i> {new Date(rx.createdAt).toLocaleDateString()}</span>
                                </div>
                                <button className="btn-sm-icon no-print" style={{background: 'var(--primary-light)', color: 'var(--primary)'}} title="Print Prescription" onClick={() => handlePrint(rx._id)}><i className="bi bi-printer"></i></button>
                              </div>
                              <div className="card-body p-3">
                                <div className="row mb-3">
                                  <div className="col-md-6">
                                    <div className="text-muted" style={{fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px'}}>Diagnosis</div>
                                    <div style={{fontWeight: 700, fontSize: '1.05rem'}}>{rx.diagnosis}</div>
                                  </div>
                                  <div className="col-md-6">
                                    <div className="text-muted" style={{fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px'}}>Symptoms</div>
                                    <div style={{fontWeight: 500, fontSize: '0.95rem', whiteSpace: 'pre-wrap'}}>{rx.symptoms || 'None recorded'}</div>
                                  </div>
                                </div>
                                <div className="table-responsive">
                                  <table className="table table-sm mb-3" style={{fontSize: '0.85rem'}}>
                                    <thead><tr className="text-muted border-bottom"><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Timing</th><th>Duration</th></tr></thead>
                                    <tbody>
                                       {rx.medicines.map((m, i) => (
                                        <tr key={i}>
                                          <td style={{fontWeight: 600}}><i className="bi bi-capsule me-1 text-primary"></i> {m.name}</td>
                                          <td>{m.dosage}</td>
                                          <td>{m.freq}</td>
                                          <td><span className={`pill-tag ${m.timing === 'Before Food' ? 'pill-orange' : 'pill-green'}`} style={{fontSize: '0.65rem'}}>{m.timing}</span></td>
                                          <td>{m.duration}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                                {rx.tests && rx.tests.length > 0 && (
                                  <div className="mb-3">
                                    <div className="text-muted mb-1" style={{fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px'}}>Recommended Tests</div>
                                    <div className="d-flex flex-wrap gap-2">
                                      {rx.tests.map((t, i) => (
                                        <div key={i} className="pill-tag pill-blue" style={{fontSize: '0.8rem'}}>
                                          <i className="bi bi-microscope me-1"></i> {t.name} {t.instructions ? `(${t.instructions})` : ''}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {rx.notes && (
                                  <div className="bg-light p-3 rounded mt-2" style={{fontSize: '0.85rem', borderLeft: '3px solid var(--primary)'}}>
                                    <span style={{fontWeight: 700, display: 'block', marginBottom: '4px'}}>Doctor's Notes:</span> {rx.notes}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="card-panel h-100 d-flex align-items-center justify-content-center">
                  <div className="text-center text-muted">
                    <div style={{fontSize: '4rem', color: 'var(--border)'}}><i className="bi bi-person-bounding-box"></i></div>
                    <div className="mt-3">Select a patient from the list to start consultation</div>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Edit Patient Info Modal */}
      {showEditInfo && (
        <div className="modal fade show" style={{display: 'block', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060}}>
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content border-0 shadow-lg" style={{borderRadius: '16px'}}>
              <div className="modal-header border-0 pb-0 pt-4 px-4">
                <h5 className="modal-title font-heading" style={{fontWeight: 700}}>Update Medical Info</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditInfo(false)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="mb-3">
                  <label className="form-label-custom">Gender</label>
                  <select className="form-control-custom" value={editData.gender} onChange={e => setEditData({...editData, gender: e.target.value})}>
                    <option>N/A</option><option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label-custom">Age (Years)</label>
                  <input type="number" className="form-control-custom" value={editData.age} onChange={e => setEditData({...editData, age: e.target.value})} />
                </div>
                <div className="mb-3">
                  <label className="form-label-custom">Blood Group</label>
                  <select className="form-control-custom" value={editData.bloodGroup} onChange={e => setEditData({...editData, bloodGroup: e.target.value})}>
                    <option>N/A</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option>
                  </select>
                </div>
                <div className="d-flex gap-2 mt-4">
                  <button className="btn-outline-custom flex-grow-1" onClick={() => setShowEditInfo(false)}>Cancel</button>
                  <button className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}} onClick={async () => {
                    try {
                      const res = await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/users/${selectedPatient._id}/medical-info`, editData, {
                        headers: { Authorization: `Bearer ${token}` }
                      });
                      // Update current selected patient and local list
                      const updated = { ...selectedPatient, ...editData };
                      setSelectedPatient(updated);
                      setPatients(prev => prev.map(p => p._id === selectedPatient._id ? { ...p, ...editData } : p));
                      setShowEditInfo(false);
                    } catch (err) {
                      toast.error('Failed to update medical info');
                    }
                  }}>Update</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorPrescriptions;
