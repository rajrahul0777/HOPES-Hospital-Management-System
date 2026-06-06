import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import Header from '../../components/Header';

const DEPARTMENTS = [
  'Cardiology', 'Neurology', 'Pediatrics',
  'Orthopedics', 'Dermatology', 'General Medicine'
];

// Static defaults removed, replaced by dynamic fetch
const DEFAULT_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM', '04:00 PM'
];

// Get today's date string in YYYY-MM-DD (local timezone)
const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Convert "09:30 AM" / "02:00 PM" to total minutes since midnight
const slotToMinutes = (slotStr) => {
  if (!slotStr) return 0;
  const [time, ampm] = slotStr.trim().split(' ');
  let [h, m] = time.split(':').map(Number);
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h * 60 + m;
};

// Get current time in minutes since midnight
const nowInMinutes = () => {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
};

const PatientBookAppointment = () => {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [formData, setFormData] = useState({
    patient: '', department: '', doctor: '', date: '', time: '', reason: '', appointmentType: 'In-Person'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableSlots, setAvailableSlots] = useState(DEFAULT_SLOTS);
  const [selectedDoctorData, setSelectedDoctorData] = useState(null);

  useEffect(() => {
    axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/doctors', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => setDoctors(res.data))
      .catch(err => console.error('Failed to fetch doctors', err));

    if (user?.role === 'admin') {
      axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/users?role=patient', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => setPatients(res.data))
        .catch(err => console.error('Failed to fetch patients', err));
    }
  }, [token, user]);

  useEffect(() => {
    if (formData.doctor && formData.date) {
      fetchBookedSlots();
    }
  }, [formData.doctor, formData.date]);

  const fetchBookedSlots = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/appointments?doctor=${formData.doctor}&date=${formData.date}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const booked = res.data.map(a => a.time);
      if (selectedDoctorData?.availability) {
        generateSlots(selectedDoctorData.availability, booked);
      }
    } catch (err) {
      console.error('Failed to fetch booked slots', err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
      ...(name === 'department' ? { doctor: '', time: '', date: '' } : {}),
      ...(name === 'doctor' ? { time: '', date: '' } : {})
    }));

    if (name === 'doctor') {
      const doc = doctors.find(d => d._id === value);
      setSelectedDoctorData(doc);
    }
  };

  const generateSlots = (availability, booked = []) => {
    // Check for daily schedule override first
    const dateKey = formData.date; // already YYYY-MM-DD
    const daily = selectedDoctorData.dailySchedules?.[dateKey];

    // If doctor blocked the entire date
    if (daily && daily.isBlocked === true) {
      setAvailableSlots([]);
      setError(`Dr. ${selectedDoctorData.name} is not available on this date (${dateKey}). Please choose another date.`);
      return;
    }

    const { startTime, endTime, slotDuration, days: activeDays } = daily || availability;
    
    // Check if selected date falls on a working day (only if not a daily override)
    if (!daily && formData.date && activeDays && activeDays.length > 0) {
      // Use local date parsing (split YYYY-MM-DD) to avoid UTC offset issues
      const [y, mo, dd] = formData.date.split('-').map(Number);
      const localDate = new Date(y, mo - 1, dd);
      const dayName = localDate.toLocaleDateString('en-US', { weekday: 'short' });
      if (!activeDays.includes(dayName)) {
        setAvailableSlots([]);
        setError(`Dr. ${selectedDoctorData.name} is not available on ${dayName}s.`);
        return;
      } else {
        setError('');
      }
    }

    if (!startTime || !endTime) {
      // Filter default slots: remove booked + remove past slots if today
      const isToday = formData.date === getTodayStr();
      const currentMinutes = nowInMinutes();
      const filtered = DEFAULT_SLOTS.filter(s => {
        if (booked.includes(s)) return false;
        if (isToday && slotToMinutes(s) <= currentMinutes) return false;
        return true;
      });
      setAvailableSlots(filtered);
      return;
    }

    const slots = [];
    let current = new Date(`2000-01-01T${startTime}:00`);
    const end = new Date(`2000-01-01T${endTime}:00`);
    const durationMin = parseInt(slotDuration) || 30;

    // If today is selected, filter out slots that have already passed
    const isToday = formData.date === getTodayStr();
    const currentMinutes = nowInMinutes();

    while (current < end) {
      const timeStr = current.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
      const slotMins = slotToMinutes(timeStr);
      const isPast = isToday && slotMins <= currentMinutes;
      if (!booked.includes(timeStr) && !isPast) {
        slots.push(timeStr);
      }
      current = new Date(current.getTime() + durationMin * 60000);
    }
    setAvailableSlots(slots);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/appointments', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Appointment booked successfully!');
      if (user?.role === 'admin') {
        navigate('/admin/appointments');
      } else {
        navigate('/patient/appointments');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'An error occurred while booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Book Appointment" breadcrumb={user?.role === 'admin' ? "Admin / Book Appointment" : "Patient / Book Appointment"} />

        <div className="page-body">

          <div className="row g-4 fade-up">

              {/* ── Left: Info Panel ── */}
              <div className="col-lg-4">
                <div className="card-panel p-4 mb-3">
                  <div style={{
                    height: 4, borderRadius: 4, marginBottom: 20,
                    background: 'linear-gradient(90deg, var(--primary), var(--accent))'
                  }} />
                  <div className="doc-avatar" style={{ width: 48, height: 48, borderRadius: 14, fontSize: '1.3rem', marginBottom: 14 }}>
                    <i className="bi bi-hospital-fill"></i>
                  </div>
                  <h5 className="font-heading" style={{ fontWeight: 700, marginBottom: 6 }}>Schedule a Visit</h5>
                  <p style={{ color: 'var(--text-mid)', fontSize: '.85rem', lineHeight: 1.6 }}>
                    Book an appointment with one of our specialist doctors. Fill in the details and confirm.
                  </p>
                </div>

                <div className="card-panel p-4">
                  <div className="section-header mb-3">
                    <h5>How it works</h5>
                  </div>
                  {[
                    { icon: 'bi-stethoscope', label: 'Choose Department & Doctor' },
                    { icon: 'bi-calendar3', label: 'Pick Date & Time Slot' },
                    { icon: 'bi-check-circle-fill', label: 'Confirm & Get Notified' },
                  ].map((step, i) => (
                    <div key={i} className="activity-item" style={{ paddingTop: i === 0 ? 0 : 12 }}>
                      <div className="activity-dot" style={{ background: 'var(--primary-light)', color: 'var(--primary)', flexShrink: 0, width: 42, height: 42, borderRadius: 12 }}>
                        <i className={`bi ${step.icon}`}></i>
                      </div>
                      <div className="content d-flex align-items-center">
                        <div style={{
                          width: 24, height: 24,
                          background: 'var(--primary)', color: '#fff',
                          borderRadius: '50%', fontSize: '.75rem', fontWeight: 800,
                          display: 'flex', alignItems: 'center', justifyCenter: 'center', 
                          marginRight: 12, flexShrink: 0,
                          textAlign: 'center', justifyContent: 'center'
                        }}>{i + 1}</div>
                        <span className="title" style={{ fontSize: '.88rem', fontWeight: 600 }}>{step.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Right: Booking Form ── */}
              <div className="col-lg-8">
                <div className="card-panel">
                  <div className="d-flex align-items-center justify-content-between p-4 pb-0">
                    <div>
                      <h5 className="font-heading" style={{ fontWeight: 700, marginBottom: 2 }}>Appointment Details</h5>
                      <div style={{ fontSize: '.82rem', color: 'var(--text-mid)' }}>Fill in the information below to schedule your visit</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(-1)}
                      className="btn-outline-custom"
                      style={{ fontSize: '.78rem', padding: '6px 14px' }}
                    >
                      <i className="bi bi-arrow-left"></i> Back
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="p-4">

                    {error && (
                      <div className="mb-3" style={{
                        background: '#fee2e2', color: '#991b1b',
                        borderRadius: 9, padding: '12px 16px',
                        fontSize: '.84rem', border: '1px solid #fecaca',
                        display: 'flex', alignItems: 'center', gap: 10
                      }}>
                        <i className="bi bi-exclamation-triangle-fill"></i>
                        {error}
                      </div>
                    )}

                    <div className="row g-3">
                      {/* Patient (Admin Only) */}
                      {user?.role === 'admin' && (
                        <div className="col-12">
                          <label className="form-label-custom">
                            <i className="bi bi-person me-1"></i> Patient
                          </label>
                          <select
                            name="patient"
                            value={formData.patient}
                            onChange={handleChange}
                            required
                            className="form-control-custom"
                          >
                            <option value="" disabled>Select Patient</option>
                            {patients.map(p => (
                              <option key={p._id} value={p._id}>{p.name} ({p.email})</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Department */}
                      <div className="col-md-6">
                        <label className="form-label-custom">
                          <i className="bi bi-stethoscope me-1"></i> Department
                        </label>
                        <select
                          name="department"
                          value={formData.department}
                          onChange={handleChange}
                          required
                          className="form-control-custom"
                        >
                          <option value="" disabled>Select Department</option>
                          {DEPARTMENTS.map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                      </div>

                      {/* Doctor */}
                      <div className="col-md-6">
                        <label className="form-label-custom">
                          <i className="bi bi-person-badge me-1"></i> Doctor
                        </label>
                        <select
                          name="doctor"
                          value={formData.doctor}
                          onChange={handleChange}
                          required
                          className="form-control-custom"
                          disabled={!formData.department}
                        >
                          <option value="" disabled>{formData.department ? 'Select Doctor' : 'Select Department First'}</option>
                          {doctors
                            .filter(doc => doc.department === formData.department)
                            .map(doc => (
                              <option key={doc._id} value={doc._id}>Dr. {doc.name}</option>
                            ))
                          }
                        </select>
                      </div>

                      {/* Date */}
                      <div className="col-md-6">
                        <label className="form-label-custom">
                          <i className="bi bi-calendar3 me-1"></i> Date
                        </label>
                        <input
                          type="date"
                          name="date"
                          value={formData.date}
                          onChange={handleChange}
                          required
                          min={getTodayStr()}
                          className="form-control-custom"
                        />
                      </div>

                      {/* Time */}
                      <div className="col-md-6">
                        <label className="form-label-custom">
                          <i className="bi bi-clock me-1"></i> Time Slot
                        </label>
                        {formData.date && availableSlots.length === 0 && !error ? (
                          <div style={{
                            background: '#fff7ed', border: '1px solid #fed7aa',
                            borderRadius: 9, padding: '10px 14px',
                            fontSize: '.83rem', color: '#92400e',
                            display: 'flex', alignItems: 'center', gap: 8
                          }}>
                            <i className="bi bi-clock-history"></i>
                            {formData.date === getTodayStr()
                              ? 'All slots for today have passed. Please select tomorrow or a future date.'
                              : 'No slots available for this date. Try another date.'}
                          </div>
                        ) : (
                          <select
                            name="time"
                            value={formData.time}
                            onChange={handleChange}
                            required
                            className="form-control-custom"
                            disabled={!formData.date || availableSlots.length === 0}
                          >
                            <option value="" disabled>
                              {!formData.date ? 'Select Date First' : 'Select Time'}
                            </option>
                            {availableSlots.map(t => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Consultation Type */}
                      <div className="col-12">
                        <label className="form-label-custom">
                          <i className="bi bi-camera-video me-1"></i> Consultation Mode
                        </label>
                        <div className="d-flex gap-3 mt-1">
                          <div 
                            className={`card-panel flex-grow-1 p-3 text-center border-1`} 
                            style={{ 
                              cursor: 'pointer', 
                              borderColor: formData.appointmentType === 'In-Person' ? 'var(--primary)' : 'var(--border)',
                              background: formData.appointmentType === 'In-Person' ? 'var(--primary-light)' : 'transparent',
                              transition: 'all 0.2s'
                            }}
                            onClick={() => setFormData({...formData, appointmentType: 'In-Person'})}
                          >
                            <i className="bi bi-person-walking mb-2 d-block" style={{fontSize: '1.4rem'}}></i>
                            <div style={{fontWeight: 600, fontSize: '.85rem'}}>In-Person</div>
                          </div>
                          <div 
                            className={`card-panel flex-grow-1 p-3 text-center border-1`} 
                            style={{ 
                              cursor: 'pointer', 
                              borderColor: formData.appointmentType === 'Video Call' ? 'var(--primary)' : 'var(--border)',
                              background: formData.appointmentType === 'Video Call' ? 'var(--primary-light)' : 'transparent',
                              transition: 'all 0.2s'
                            }}
                            onClick={() => setFormData({...formData, appointmentType: 'Video Call'})}
                          >
                            <i className="bi bi-camera-video mb-2 d-block" style={{fontSize: '1.4rem'}}></i>
                            <div style={{fontWeight: 600, fontSize: '.85rem'}}>Video Call</div>
                          </div>
                        </div>
                      </div>

                      {/* Reason */}
                      <div className="col-12">
                        <label className="form-label-custom">
                          <i className="bi bi-card-text me-1"></i> Reason for Visit{' '}
                          <span style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 400, color: 'var(--text-light)' }}>(optional)</span>
                        </label>
                        <textarea
                          name="reason"
                          value={formData.reason}
                          onChange={handleChange}
                          rows="3"
                          placeholder="Briefly describe your symptoms or reason for the visit…"
                          className="form-control-custom"
                          style={{ resize: 'none' }}
                        />
                      </div>
                    </div>

                    {/* Summary preview */}
                    {(formData.department || formData.date || formData.time) && (
                      <div className="mt-3 p-3" style={{
                        background: 'var(--primary-light)', borderRadius: 9,
                        border: '1px solid rgba(26,115,232,0.15)'
                      }}>
                        <div style={{ fontSize: '.75rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 8 }}>
                          Booking Summary
                        </div>
                        <div className="d-flex flex-wrap gap-3">
                          {formData.department && (
                            <span className="pill-tag pill-blue">
                              <i className="bi bi-stethoscope me-1"></i>{formData.department}
                            </span>
                          )}
                          {formData.date && (
                            <span className="pill-tag pill-blue">
                              <i className="bi bi-calendar3 me-1"></i>{formData.date}
                            </span>
                          )}
                          {formData.time && (
                            <span className="pill-tag pill-blue">
                              <i className="bi bi-clock me-1"></i>{formData.time}
                            </span>
                          )}
                          <span className="pill-tag pill-blue">
                            <i className={formData.appointmentType === 'Video Call' ? 'bi bi-camera-video me-1' : 'bi bi-person-walking me-1'}></i>
                            {formData.appointmentType}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Submit */}
                    <div className="d-flex justify-content-end gap-2 mt-4 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
                      <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="btn-outline-custom"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary-custom"
                        style={{ opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
                      >
                        {loading ? (
                          <>
                            <span className="spinner-border spinner-border-sm" role="status" style={{ width: 14, height: 14, borderWidth: 2 }}></span>
                            Booking…
                          </>
                        ) : (
                          <>
                            <i className="bi bi-calendar-check-fill"></i>
                            Confirm Appointment
                          </>
                        )}
                      </button>
                    </div>

                  </form>
                </div>
              </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientBookAppointment;
