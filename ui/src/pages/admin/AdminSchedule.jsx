import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import Header from '../../components/Header';
import { AuthContext } from '../../context/AuthContext';

const AdminSchedule = () => {
  const { token } = useContext(AuthContext);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [doctorsList, setDoctorsList] = useState([]);

  const [activeDays, setActiveDays] = useState([0, 1, 2, 3, 4]);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const [calDate, setCalDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(new Date().getDate());

  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [slotDuration, setSlotDuration] = useState('30 minutes');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);

  // ─── Fetch doctors list ───────────────────────────────────────────────────
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/doctors', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setDoctorsList(res.data);
        if (res.data.length > 0) setSelectedDoctor(res.data[0]._id);
      } catch (err) {
        console.error('Failed to load doctors', err);
        toast.error('Failed to load doctors list');
      }
    };
    if (token) fetchDoctors();
  }, [token]);

  // ─── Generate time slots from HH:MM start/end + duration in minutes ──────
  const generateTimeSlots = (start, end, durationMinutes) => {
    const slots = [];
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    let current = sh * 60 + sm;
    const endMins = eh * 60 + em;

    while (current + durationMinutes <= endMins) {
      const h = Math.floor(current / 60);
      const m = current % 60;
      const ampm = h >= 12 ? 'PM' : 'AM';
      const displayH = h % 12 === 0 ? 12 : h % 12;
      slots.push(`${String(displayH).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`);
      current += durationMinutes;
    }
    return slots;
  };

  // ─── Fetch doctor info + appointments and build schedule ─────────────────
  useEffect(() => {
    if (!selectedDoctor || !token) return;

    const buildSchedule = async () => {
      setLoading(true);
      try {
        // Fetch doctor's availability settings
        const doctorRes = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/doctors`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const docData = doctorRes.data.find(d => d._id === selectedDoctor);

        // Load availability settings into form
        let docStartTime = startTime;
        let docEndTime = endTime;
        let docSlotDuration = slotDuration;
        let docActiveDays = activeDays;

        if (docData?.availability) {
          const av = docData.availability;
          if (av.startTime) { docStartTime = av.startTime; setStartTime(av.startTime); }
          if (av.endTime) { docEndTime = av.endTime; setEndTime(av.endTime); }
          if (av.slotDuration) { docSlotDuration = av.slotDuration; setSlotDuration(av.slotDuration); }
          if (av.days && av.days.length > 0) {
            const indices = av.days.map(d => days.indexOf(d)).filter(i => i !== -1);
            docActiveDays = indices;
            setActiveDays(indices);
          }
        }

        // Determine selected date
        const year = calDate.getFullYear();
        const month = calDate.getMonth();
        const selectedDate = new Date(year, month, selectedDay);

        // Check if this day is a working day
        // 0=Sun, 1=Mon...6=Sat, but our days array is Mon=0...Sun=6
        const jsDay = selectedDate.getDay(); // 0=Sun, 1=Mon...
        const ourDayIndex = jsDay === 0 ? 6 : jsDay - 1; // convert to Mon=0...Sun=6

        // Check if day is active
        const isDayOff = !docActiveDays.includes(ourDayIndex);

        // Parse slot duration
        const durationMinutes = parseInt(docSlotDuration) || 30;

        // Generate time slots from availability
        const timeSlots = generateTimeSlots(docStartTime, docEndTime, durationMinutes);

        // Fetch booked appointments for this doctor
        const appRes = await axios.get(
          `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/appointments?doctor=${selectedDoctor}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        // Filter appointments for selected date (robust UTC date matching)
        const selectedDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;

        const bookedAppointments = appRes.data.filter(a => {
          const apptDate = new Date(a.date);
          const apptDateStr = `${apptDate.getFullYear()}-${String(apptDate.getMonth() + 1).padStart(2, '0')}-${String(apptDate.getDate()).padStart(2, '0')}`;
          return apptDateStr === selectedDateStr;
        });

        // Build slot array: merge generated slots with booked appointments
        if (isDayOff) {
          // Day off: show a single "day off" indicator
          setSlots([{ id: 'dayoff', isDayOff: true }]);
        } else if (timeSlots.length === 0) {
          setSlots([]);
        } else {
          const mergedSlots = timeSlots.map(timeStr => {
            // Find a booked appointment at this time
            const booked = bookedAppointments.find(a => {
              // Normalize appointment time for comparison (both in HH:MM AM/PM format)
              return a.time && a.time.trim().toUpperCase() === timeStr.trim().toUpperCase();
            });

            if (booked) {
              return {
                id: booked._id,
                time: timeStr,
                patient: booked.patient?.name || 'Unknown',
                type: booked.reason || 'Consultation',
                mode: booked.appointmentType || 'In-Person',
                status: booked.status,
                initials: (booked.patient?.name || 'P').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
                bg: null,
                isAvailable: false,
                isBooked: true,
              };
            }

            return {
              id: `avail-${timeStr}`,
              time: timeStr,
              isAvailable: true,
            };
          });

          // Also add any booked appointments whose times don't match generated slots
          bookedAppointments.forEach(a => {
            const already = mergedSlots.find(s => s.id === a._id);
            if (!already) {
              mergedSlots.push({
                id: a._id,
                time: a.time,
                patient: a.patient?.name || 'Unknown',
                type: a.reason || 'Consultation',
                mode: a.appointmentType || 'In-Person',
                status: a.status,
                initials: (a.patient?.name || 'P').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
                bg: null,
                isAvailable: false,
                isBooked: true,
              });
            }
          });

          setSlots(mergedSlots);
        }
      } catch (err) {
        console.error('Failed to build schedule', err);
        toast.error('Failed to load schedule data');
      } finally {
        setLoading(false);
      }
    };

    buildSchedule();
  }, [selectedDay, calDate, selectedDoctor, token]);

  const handleCancel = (id) => {
    if (window.confirm('Are you sure you want to remove this slot?')) {
      setSlots(slots.filter(s => s.id !== id));
    }
  };

  const handleSaveAvailability = async () => {
    if (!selectedDoctor) return toast.warn('Please select a doctor first');
    setIsSaving(true);
    setSaveMessage('');
    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/doctors/availability', {
        doctorID: selectedDoctor,
        startTime,
        endTime,
        slotDuration,
        days: activeDays.map(i => days[i])
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const docName = doctorsList.find(d => d._id === selectedDoctor)?.name || 'Doctor';
      setSaveMessage(`Settings for Dr. ${docName} saved!`);
      toast.success(`Schedule updated for Dr. ${docName}`);
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      console.error('Failed to save availability', err);
      toast.error('Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleDay = (index) => {
    setActiveDays(prev =>
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const renderCalendar = () => {
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const dayNames = ['Su','Mo','Tu','We','Th','Fr','Sa'];

    const firstDay = new Date(calDate.getFullYear(), calDate.getMonth(), 1).getDay();
    const totalDays = new Date(calDate.getFullYear(), calDate.getMonth() + 1, 0).getDate();
    const prevDays = new Date(calDate.getFullYear(), calDate.getMonth(), 0).getDate();
    const today = new Date();

    let cells = [];
    dayNames.forEach(d => cells.push(<div key={d} className="cal-day-name">{d}</div>));

    for (let i = 0; i < firstDay; i++) {
      cells.push(<div key={`prev-${i}`} className="cal-cell other-month">{prevDays - firstDay + 1 + i}</div>);
    }

    for (let d = 1; d <= totalDays; d++) {
      const isToday = d === today.getDate() && calDate.getMonth() === today.getMonth() && calDate.getFullYear() === today.getFullYear();
      const isSelected = d === selectedDay;

      let className = 'cal-cell';
      if (isToday) className += ' today';
      if (isSelected) className += ' selected';

      cells.push(
        <div key={`day-${d}`} className={className} onClick={() => setSelectedDay(d)}>
          {d}
        </div>
      );
    }

    const rem = 42 - firstDay - totalDays;
    for (let i = 1; i <= rem; i++) {
      cells.push(<div key={`next-${i}`} className="cal-cell other-month">{i}</div>);
    }

    return { cells, monthYear: `${months[calDate.getMonth()]} ${calDate.getFullYear()}` };
  };

  const changeMonth = (dir) => {
    setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + dir, 1));
    setSelectedDay(1);
  };

  const calendarData = renderCalendar();
  const bookedCount = slots.filter(s => s.isBooked).length;
  const availableCount = slots.filter(s => s.isAvailable).length;

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Manage Schedules" breadcrumb="Admin / Schedules" />

        <div className="page-body">
          {/* Doctor Selector */}
          <div className="card-panel p-3 mb-4 d-flex flex-column flex-md-row align-items-center gap-3">
            <h5 className="font-heading m-0" style={{ fontWeight: 700 }}>Select Doctor</h5>
            <select
              className="form-control-custom"
              style={{ maxWidth: '300px' }}
              value={selectedDoctor}
              onChange={e => setSelectedDoctor(e.target.value)}
            >
              {doctorsList.map(doc => (
                <option key={doc._id} value={doc._id}>Dr. {doc.name}</option>
              ))}
            </select>

            {/* Quick stats */}
            {!loading && slots.length > 0 && !slots[0]?.isDayOff && (
              <div className="ms-auto d-flex gap-3 align-items-center">
                <div className="d-flex align-items-center gap-2">
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#06d6a0', display: 'inline-block' }}></span>
                  <span style={{ fontSize: '.82rem', fontWeight: 600, color: 'var(--text-mid)' }}>{availableCount} Available</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#1a73e8', display: 'inline-block' }}></span>
                  <span style={{ fontSize: '.82rem', fontWeight: 600, color: 'var(--text-mid)' }}>{bookedCount} Booked</span>
                </div>
              </div>
            )}
          </div>

          <div className="row g-3">
            {/* Calendar + Settings */}
            <div className="col-xl-4">
              <div className="card-panel mb-3">
                <div className="cal-header d-flex justify-content-between align-items-center mb-3">
                  <button className="btn-sm-icon edit" style={{ borderRadius: '8px' }} onClick={() => changeMonth(-1)}>
                    <i className="bi bi-chevron-left"></i>
                  </button>
                  <h5 className="font-heading m-0" style={{ fontSize: '1rem', fontWeight: 700 }}>{calendarData.monthYear}</h5>
                  <button className="btn-sm-icon edit" style={{ borderRadius: '8px' }} onClick={() => changeMonth(1)}>
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </div>
                <div className="cal-grid" id="calGrid">{calendarData.cells}</div>
              </div>

              <div className="card-panel p-3">
                <h5 className="font-heading" style={{ fontSize: '.9rem', fontWeight: 700, marginBottom: '14px' }}>
                  Availability Settings — {doctorsList.find(d => d._id === selectedDoctor)?.name || 'Select Doctor'}
                </h5>
                <div className="mb-3">
                  <label className="form-label-custom">Working Days</label>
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
                  <div className="col-6">
                    <label className="form-label-custom">Start Time</label>
                    <input type="time" className="form-control-custom" value={startTime} onChange={e => setStartTime(e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label-custom">End Time</label>
                    <input type="time" className="form-control-custom" value={endTime} onChange={e => setEndTime(e.target.value)} />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label-custom">Slot Duration</label>
                  <select className="form-control-custom" value={slotDuration} onChange={e => setSlotDuration(e.target.value)}>
                    <option>15 minutes</option>
                    <option>30 minutes</option>
                    <option>45 minutes</option>
                    <option>60 minutes</option>
                  </select>
                </div>

                {saveMessage && (
                  <div className="alert alert-success py-2 mb-3 text-center" style={{ fontSize: '0.85rem' }}>
                    {saveMessage}
                  </div>
                )}

                <button
                  className="btn-primary-custom w-100"
                  style={{ justifyContent: 'center' }}
                  onClick={handleSaveAvailability}
                  disabled={isSaving}
                >
                  {isSaving
                    ? <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Saving...</>
                    : <><i className="bi bi-check-lg"></i> Update Availability</>
                  }
                </button>
              </div>
            </div>

            {/* Slots Panel */}
            <div className="col-xl-8">
              <div className="card-panel h-100">
                <div className="cal-header d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <h5 className="font-heading m-0" style={{ fontSize: '.95rem', fontWeight: 700 }}>
                    Schedule — Dr. {doctorsList.find(d => d._id === selectedDoctor)?.name || '...'}&nbsp;
                    <span style={{ fontWeight: 400, color: 'var(--text-light)' }}>
                      ({selectedDay} {calendarData.monthYear})
                    </span>
                  </h5>
                </div>

                <div style={{ padding: '0 20px 20px' }}>
                  {loading && (
                    <div className="text-center py-5">
                      <div className="spinner-border spinner-border-sm text-primary me-2"></div>
                      <span className="text-muted">Loading schedule...</span>
                    </div>
                  )}

                  {!loading && slots.length === 0 && (
                    <div className="text-center py-5">
                      <i className="bi bi-calendar-x" style={{ fontSize: '2.5rem', color: 'var(--border)', display: 'block', marginBottom: 12 }}></i>
                      <div className="text-muted" style={{ fontWeight: 500 }}>No availability set for this doctor.</div>
                      <div className="text-muted" style={{ fontSize: '.82rem', marginTop: 4 }}>Configure working hours on the left panel and click "Update Availability".</div>
                    </div>
                  )}

                  {!loading && slots[0]?.isDayOff && (
                    <div className="text-center py-5">
                      <i className="bi bi-moon-stars" style={{ fontSize: '2.5rem', color: '#f39c12', display: 'block', marginBottom: 12 }}></i>
                      <div style={{ fontWeight: 600, color: 'var(--text-dark)' }}>Day Off</div>
                      <div className="text-muted" style={{ fontSize: '.82rem', marginTop: 4 }}>This day is not a working day for the selected doctor.</div>
                    </div>
                  )}

                  {!loading && !slots[0]?.isDayOff && slots.map(slot => {
                    if (slot.isAvailable) {
                      return (
                        <div key={slot.id} className="slot-item" style={{ border: '2px dashed var(--border)', opacity: 0.75 }}>
                          <div className="slot-time" style={{ color: 'var(--text-light)' }}>{slot.time}</div>
                          <div style={{ flex: 1, fontSize: '.82rem', color: 'var(--text-light)' }}>Available</div>
                          <span className="pill-tag" style={{ background: '#d1fae5', color: '#059669', fontSize: '.72rem' }}>Free</span>
                        </div>
                      );
                    }

                    return (
                      <div key={slot.id} className="slot-item" style={{ borderLeft: '3px solid var(--primary)' }}>
                        <div className="slot-time">{slot.time}</div>
                        <div className="doc-avatar" style={{ flexShrink: 0, background: 'var(--primary-light)', width: 36, height: 36, fontSize: '.8rem' }}>
                          {slot.initials}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '.88rem' }}>{slot.patient}</div>
                          <div className="text-sub d-flex align-items-center gap-1" style={{ fontSize: '.75rem' }}>
                            <i className={slot.mode === 'Video Call' ? 'bi bi-camera-video text-primary' : 'bi bi-person-walking'}></i>
                            {slot.mode} · {slot.type}
                          </div>
                        </div>
                        <span className={`badge-status ms-auto ${slot.status === 'Confirmed' ? 'badge-confirmed' : slot.status === 'Completed' ? 'badge-confirmed' : slot.status === 'Cancelled' ? 'badge-cancelled' : 'badge-pending'}`}>
                          {slot.status}
                        </span>
                        <div className="d-flex gap-1 ms-2">
                          <button className="btn-sm-icon del" title="Remove slot" onClick={() => handleCancel(slot.id)}>
                            <i className="bi bi-x-lg"></i>
                          </button>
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
    </div>
  );
};

export default AdminSchedule;
