import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import axios from 'axios';
import { toast } from 'react-toastify';
import { AuthContext } from '../../context/AuthContext';

const DoctorSchedule = () => {
  const [activeDays, setActiveDays] = useState([0, 1, 2, 3, 4]);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const [calDate, setCalDate] = useState(new Date(2026, 2, 1));
  const [selectedDay, setSelectedDay] = useState(15);
  
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [slotDuration, setSlotDuration] = useState('30 minutes');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  
  const [selectedPatientSlot, setSelectedPatientSlot] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const handleViewDetails = (slot) => {
    setSelectedPatientSlot(slot);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedPatientSlot(null);
  };

  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token } = React.useContext(AuthContext);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchAppointments = async (blockedStatus) => {
      setLoading(true);
      try {
        const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/appointments', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const todayStr = new Date(calDate.getFullYear(), calDate.getMonth(), selectedDay).toDateString();
        const dailyAppts = res.data.filter(a => new Date(a.date).toDateString() === todayStr);
        
        const mappedSlots = dailyAppts.map(a => ({
          id: a._id,
          time: a.time,
          patient: a.patient?.name || 'Unknown',
          type: a.reason || 'Consultation',
          mode: a.appointmentType || 'In-Person',
          status: a.status,
          initials: (a.patient?.name || 'P').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
          bg: null,
          isAvailable: false
        }));

        if (mappedSlots.length === 0 && !blockedStatus) {
           setSlots([
             { id: 'break', time: '12:00 PM', isBreak: true },
             { id: 'avail1', time: '02:00 PM', isAvailable: true },
             { id: 'avail2', time: '04:00 PM', isAvailable: true }
           ]);
        } else {
           setSlots(mappedSlots);
        }
      } catch (err) {
        console.error('Failed to fetch schedule', err);
      } finally {
        setLoading(false);
      }
    };

    const fetchDoctorInfo = async () => {
      try {
        const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/doctors/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        let currentlyBlocked = false;
        if (res.data.availability) {
          const { days: availDays, startTime: sT, endTime: eT, slotDuration: sD } = res.data.availability;
          if (availDays && availDays.length > 0) {
            const indices = availDays.map(d => days.indexOf(d)).filter(i => i !== -1);
            setActiveDays(indices);
          }
          
          const year = calDate.getFullYear();
          const month = String(calDate.getMonth() + 1).padStart(2, '0');
          const dayNum = String(selectedDay).padStart(2, '0');
          const dateKey = `${year}-${month}-${dayNum}`;
          
          const daily = res.data.dailySchedules?.[dateKey] || res.data.dailySchedules?.get?.(dateKey);
          
          if (daily) {
            currentlyBlocked = daily.isBlocked === true;
            setIsDayBlocked(currentlyBlocked);
            if (daily.startTime) setStartTime(daily.startTime);
            if (daily.endTime) setEndTime(daily.endTime);
            if (daily.slotDuration) setSlotDuration(daily.slotDuration);
          } else {
            currentlyBlocked = false;
            setIsDayBlocked(currentlyBlocked);
            if (sT) setStartTime(sT);
            if (eT) setEndTime(eT);
            if (sD) setSlotDuration(sD);
          }
        }
        return currentlyBlocked;
      } catch (err) {
        console.error('Failed to fetch doctor info', err);
        return false;
      }
    };

    const loadAll = async () => {
      const blocked = await fetchDoctorInfo();
      await fetchAppointments(blocked);
    };

    if (token) {
      loadAll();
    }
  }, [selectedDay, calDate, token]);

  const handleCancel = (id) => {
    if(window.confirm('Are you sure you want to cancel or delete this item?')) {
      setSlots(slots.filter(s => s.id !== id));
    }
  };

  const handleBlockSlot = () => {
    const timePrompt = prompt('Enter time to block (e.g., 05:00 PM):', '05:00 PM');
    if(timePrompt) {
      setSlots([...slots, { id: Date.now(), time: timePrompt, isBlocked: true }]);
    }
  };

  const [isDayBlocked, setIsDayBlocked] = useState(false);

  const handleBlockDate = async () => {
    if (!window.confirm(`Are you sure you want to block all appointments for ${new Date(calDate.getFullYear(), calDate.getMonth(), selectedDay).toDateString()}?`)) return;
    
    setIsSaving(true);
    const year = calDate.getFullYear();
    const month = String(calDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedDay).padStart(2, '0');
    const specificDate = `${year}-${month}-${day}`;

    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/doctors/availability', {
        specificDate,
        isAvailable: false
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setIsDayBlocked(true);
      setSaveMessage(`Date ${specificDate} is now BLOCKED.`);
      toast.success(`Date ${specificDate} blocked for all patients.`);
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      setSaveMessage('error: Failed to block date');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAvailability = async () => {
    setIsSaving(true);
    setSaveMessage('');
    
    // Format selected date for specific override
    const year = calDate.getFullYear();
    const month = String(calDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedDay).padStart(2, '0');
    const specificDate = `${year}-${month}-${day}`;

    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/doctors/availability', {
        days: activeDays.map(i => days[i]),
        startTime,
        endTime,
        slotDuration,
        specificDate, // Send this to save specifically for this day
        isAvailable: true // Ensure it's unblocked if saving new hours
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setIsDayBlocked(false);
      setSaveMessage(`Schedule for ${specificDate} Saved Successfully!`);
      toast.success("Schedule settings updated successfully!");
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      console.error('Save failed', err);
      setSaveMessage('error: Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleDay = (index) => {
    if (activeDays.includes(index)) {
      setActiveDays(activeDays.filter(i => i !== index));
    } else {
      setActiveDays([...activeDays, index]);
    }
  };

  const renderCalendar = () => {
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const dayNames = ['Su','Mo','Tu','We','Th','Fr','Sa'];
    
    const firstDay = new Date(calDate.getFullYear(), calDate.getMonth(), 1).getDay();
    const totalDays = new Date(calDate.getFullYear(), calDate.getMonth() + 1, 0).getDate();
    const prevDays = new Date(calDate.getFullYear(), calDate.getMonth(), 0).getDate();
    const today = new Date();
    const EVENT_DAYS = [3, 7, 10, 12, 15, 18, 20, 22, 25, 28];
    
    let cells = [];
    
    dayNames.forEach(d => {
      cells.push(<div key={d} className="cal-day-name">{d}</div>);
    });
    
    for(let i = 0; i < firstDay; i++) {
      cells.push(<div key={`prev-${i}`} className="cal-cell other-month">{prevDays - firstDay + 1 + i}</div>);
    }
    
    for(let d = 1; d <= totalDays; d++) {
      const isToday = d === today.getDate() && calDate.getMonth() === today.getMonth() && calDate.getFullYear() === today.getFullYear();
      const hasEvent = EVENT_DAYS.includes(d);
      const isSelected = d === selectedDay;
      
      let className = "cal-cell";
      if (isToday) className += " today";
      if (hasEvent) className += " has-event";
      if (isSelected) className += " selected";
      
      cells.push(
        <div 
          key={`day-${d}`} 
          className={className}
          onClick={() => setSelectedDay(d)}
        >
          {d}
        </div>
      );
    }
    
    const rem = 42 - firstDay - totalDays;
    for(let i = 1; i <= rem; i++) {
      cells.push(<div key={`next-${i}`} className="cal-cell other-month">{i}</div>);
    }
    
    return { cells, monthYear: `${months[calDate.getMonth()]} ${calDate.getFullYear()}` };
  };

  const changeMonth = (dir) => {
    setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + dir, 1));
  };

  const calendarData = renderCalendar();

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Schedule" breadcrumb="Doctor / Schedule" />
        
        <div className="page-body">
          <div className="row g-3">
            {/* Calendar */}
            <div className="col-xl-4">
              <div className="card-panel mb-3">
                <div className="cal-header d-flex justify-content-between align-items-center mb-3">
                  <button className="btn-sm-icon edit" style={{borderRadius: '8px'}} onClick={() => changeMonth(-1)}><i className="bi bi-chevron-left"></i></button>
                  <h5 className="font-heading m-0" style={{fontSize: '1rem', fontWeight: 700}}>{calendarData.monthYear}</h5>
                  <button className="btn-sm-icon edit" style={{borderRadius: '8px'}} onClick={() => changeMonth(1)}><i className="bi bi-chevron-right"></i></button>
                </div>
                <div className="cal-grid" id="calGrid">
                  {calendarData.cells}
                </div>
              </div>

              <div className="card-panel p-3">
                <h5 className="font-heading" style={{fontSize: '.9rem', fontWeight: 700, marginBottom: '14px'}}>Availability Settings</h5>
                <div className="mb-3">
                  <label className="form-label-custom">Consultation Days</label>
                  <div className="d-flex gap-2 flex-wrap">
                    {days.map((d, i) => (
                      <span 
                        key={d}
                        onClick={() => toggleDay(i)}
                        className={`pill-tag ${activeDays.includes(i) ? 'pill-blue' : ''}`}
                        style={{
                          cursor: 'pointer', 
                          background: activeDays.includes(i) ? '' : 'var(--border)',
                          color: activeDays.includes(i) ? 'var(--primary)' : 'var(--text-light)'
                        }}
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-6"><label className="form-label-custom">Start</label><input type="time" className="form-control-custom" value={startTime} onChange={(e) => setStartTime(e.target.value)} /></div>
                  <div className="col-6"><label className="form-label-custom">End</label><input type="time" className="form-control-custom" value={endTime} onChange={(e) => setEndTime(e.target.value)} /></div>
                </div>
                <div className="mb-3"><label className="form-label-custom">Slot Duration</label>
                  <select className="form-control-custom" value={slotDuration} onChange={(e) => setSlotDuration(e.target.value)}>
                    <option>15 minutes</option>
                    <option>30 minutes</option>
                    <option>45 minutes</option>
                    <option>60 minutes</option>
                  </select>
                </div>
                
                {saveMessage && <div className="alert alert-success py-2 mb-3 text-center" style={{fontSize: '0.85rem', padding: '0.5rem'}}>{saveMessage}</div>}
                
                {isDayBlocked && (
                  <div className="alert alert-danger py-2 mb-3 text-center" style={{fontSize: '0.85rem', padding: '0.5rem', fontWeight: 700}}>
                    <i className="bi bi-lock-fill"></i> DATE BLOCKED FOR PATIENTS
                  </div>
                )}

                <div className="d-flex gap-2">
                  <button className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}} onClick={handleSaveAvailability} disabled={isSaving}>
                    {isSaving ? <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Saving...</> : <><i className="bi bi-check-lg"></i> {isDayBlocked ? 'Unblock & Save' : 'Save Availability'}</>}
                  </button>
                  {!isDayBlocked && (
                    <button className="btn-outline-custom" style={{borderColor: '#dc3545', color: '#dc3545', justifyContent: 'center'}} onClick={handleBlockDate} title="Block this date for all patients">
                      <i className="bi bi-slash-circle"></i> Block Day
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Slots */}
            <div className="col-xl-8">
              <div className="card-panel">
                <div className="cal-header d-flex justify-content-between align-items-center mb-3">
                  <h5 className="font-heading m-0" style={{fontSize: '.95rem', fontWeight: 700}}>
                    Schedule — {new Date(calDate.getFullYear(), calDate.getMonth(), selectedDay).toLocaleDateString('en-US', { weekday: 'long' })}, {selectedDay} {calendarData.monthYear.split(' ')[0]} {calendarData.monthYear.split(' ')[1]}
                  </h5>
                  <button className="btn-primary-custom" style={{fontSize: '.78rem', padding: '6px 14px'}} onClick={handleBlockSlot}><i className="bi bi-slash-circle"></i> Block Slot</button>
                </div>
                <div style={{padding: '0 20px 20px'}}>
                  {loading && <div className="text-center py-4"><div className="spinner-border spinner-border-sm text-primary"></div> Loading schedule...</div>}
                  {!loading && slots.length === 0 && <div className="text-muted text-center py-4">No schedule data available.</div>}
                  {slots.map(slot => {
                    if(slot.isBreak) {
                      return <div key={slot.id} className="slot-item" style={{background: '#f8fafc', opacity: .65}}><div className="slot-time" style={{color: 'var(--text-light)'}}>{slot.time}</div><div style={{flex: 1, textAlign: 'center', fontSize: '.82rem', color: 'var(--text-light)', fontStyle: 'italic'}}>— Lunch Break —</div></div>;
                    }
                    if(slot.isBlocked) {
                      return <div key={slot.id} className="slot-item" style={{background: '#fee2e2'}}><div className="slot-time" style={{color: 'var(--text-light)'}}>{slot.time}</div><div style={{flex: 1, fontSize: '.82rem', color: 'var(--text-light)'}}>Blocked</div><button className="btn-sm-icon del ms-auto" onClick={() => handleCancel(slot.id)}><i className="bi bi-trash"></i></button></div>;
                    }
                    if(slot.isAvailable) {
                      return <div key={slot.id} className="slot-item" style={{border: '2px dashed var(--border)'}}><div className="slot-time" style={{color: 'var(--text-light)'}}>{slot.time}</div><div style={{flex: 1, fontSize: '.82rem', color: 'var(--text-light)'}}>Available</div><button className="btn-outline-custom ms-auto" style={{fontSize: '.75rem', padding: '5px 12px'}} onClick={() => {
                        const patientName = prompt('Enter Patient Name to book this slot:');
                        if (patientName) {
                          setSlots(slots.map(s => s.id === slot.id ? { ...s, isAvailable: false, patient: patientName, type: 'Consultation', status: 'Pending', initials: patientName.substring(0, 2).toUpperCase(), bg: null } : s));
                        }
                      }}><i className="bi bi-plus-lg"></i> Book</button></div>;
                    }
                    return (
                      <div key={slot.id} className="slot-item">
                        <div className="slot-time">{slot.time}</div>
                        <div className="doc-avatar" style={{flexShrink: 0, background: slot.bg || 'var(--primary-light)'}}>{slot.initials}</div>
                        <div>
                          <div style={{fontWeight: 600}}>{slot.patient}</div>
                          <div className="text-sub d-flex align-items-center gap-1">
                            <i className={slot.mode === 'Video Call' ? 'bi bi-camera-video text-primary' : 'bi bi-person-walking'}></i>
                            {slot.mode} · {slot.type}
                          </div>
                        </div>
                        <span className={`badge-status ms-auto ${slot.status === 'Confirmed' ? 'badge-confirmed' : 'badge-pending'}`}>{slot.status}</span>
                        <div className="d-flex gap-1 ms-2">
                          <button className="btn-sm-icon view-btn" onClick={() => handleViewDetails(slot)}><i className="bi bi-eye-fill"></i></button>
                          <button className="btn-sm-icon del" onClick={() => handleCancel(slot.id)}><i className="bi bi-x-lg"></i></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Patient Details Modal */}
      {showModal && selectedPatientSlot && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px', overflow: 'hidden' }}>
              <div className="modal-header border-0 bg-light pb-2 pt-4 px-4">
                <h5 className="modal-title font-heading" style={{ fontWeight: 700 }}>Appointment Details</h5>
                <button type="button" className="btn-close" onClick={closeModal}></button>
              </div>
              <div className="modal-body px-4 pb-4 pt-3">
                <div className="d-flex align-items-center mb-4">
                  <div className="doc-avatar me-3" style={{ background: selectedPatientSlot.bg || 'var(--primary-light)', width: '60px', height: '60px', fontSize: '1.2rem', color: selectedPatientSlot.bg ? '#fff' : 'var(--primary)' }}>
                    {selectedPatientSlot.initials}
                  </div>
                  <div>
                    <h5 className="mb-1" style={{ fontWeight: 700 }}>{selectedPatientSlot.patient}</h5>
                    <div className="text-muted" style={{ fontSize: '0.9rem' }}>Patient ID: #{Math.floor(Math.random() * 90000) + 10000}</div>
                  </div>
                </div>
                
                <div className="card bg-light border-0 mb-3" style={{ borderRadius: '12px' }}>
                  <div className="card-body p-3">
                    <div className="row g-2">
                      <div className="col-6">
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>Time</div>
                        <div style={{ fontWeight: 600 }}>{selectedPatientSlot.time}</div>
                      </div>
                      <div className="col-6">
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>Status</div>
                        <div><span className={`badge-status ${selectedPatientSlot.status === 'Confirmed' ? 'badge-confirmed' : 'badge-pending'}`}>{selectedPatientSlot.status}</span></div>
                      </div>
                      <div className="col-12 mt-2">
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>Consultation Type</div>
                        <div style={{ fontWeight: 600 }}>{selectedPatientSlot.type}</div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="mb-3">
                  <h6 style={{ fontWeight: 600, fontSize: '0.9rem' }}>Notes:</h6>
                  <p className="text-muted" style={{ fontSize: '0.85rem', lineHeight: '1.5' }}>Regular checkup. Patient reported occasional mild chest pain last week. Review ECG results and adjust medication if necessary.</p>
                </div>
                
                <div className="d-flex gap-2 mt-4">
                  <button className="btn-outline-custom flex-grow-1" style={{ justifyContent: 'center' }} onClick={closeModal}>Close</button>
                  <button className="btn-primary-custom flex-grow-1" style={{ justifyContent: 'center' }} onClick={() => {
                    closeModal();
                    navigate('/doctor/prescriptions');
                  }}>Start Consultation</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorSchedule;
